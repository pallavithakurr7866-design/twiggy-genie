import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  HIGH_VALUE_THRESHOLD,
  type Order,
  type OrderStatus,
  type PlaceOrderRequest,
  type Preview,
  type Quote,
} from '@twiggy/contracts';
import { AppError, type Database } from '@twiggy/service-kit';
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm';
import { CartService, type CartState } from '../../cart/rules/cart.service.js';
import { overBudgetMessage, spendingLimit } from '../../cart/rules/rules.js';
import { config } from '../../config.js';
import { type Caller, DB, quote } from '../../shared/store/clients.js';
import * as schema from '../../shared/store/schema.js';
import { CANCELLABLE, canCancel, nextStatus } from './lifecycle.js';

const { carts, cartItems, approvals, confirmations, orders, orderEvents } = schema;
const hash = (id: string) => createHash('sha256').update(id).digest('hex');
const invalid = () =>
  new AppError('CONFIRMATION_INVALID', 'Unknown confirmation id. Call preview_order first.');
const changed = () =>
  new AppError(
    'CART_CHANGED',
    'The cart, prices or profile changed after that preview. Call preview_order again.',
  );
const used = (orderId: string | null) =>
  new AppError('CONFIRMATION_USED', 'This confirmation was already used for an order.', {
    order_id: orderId,
  });

/** How long an assistant's order waits for the person. */
const APPROVAL_SECONDS = 30 * 60;

const personOnly = (who: Caller) => {
  if (who.user.approval_required)
    throw new AppError('FORBIDDEN', 'Only the user can do this, on the Twiggy Genie website.');
};

const items = (priced: Quote) => priced.items.map(({ blocked_by: _, ...line }) => line);

@Injectable()
export class OrdersService {
  constructor(
    @Inject(DB) private readonly db: Database<typeof schema>,
    @Inject(CartService) private readonly cartService: CartService,
  ) {}

  /** Every rule, checked again against current data. Used by both preview and place. */
  private async validate(who: Caller, cart: CartState): Promise<Quote> {
    if (cart.items.length === 0)
      throw new AppError('CART_EMPTY', 'The cart is empty. Add a dish first.');
    const priced = await quote(who, cart.items);
    const block = priced.items.flatMap((line) => line.blocked_by)[0];
    if (block) throw new AppError(block.code, block.message);
    const limit = spendingLimit(who.user.budget, cart.maxTotal);
    if (
      limit !== null &&
      priced.total > limit &&
      !(await this.cartService.approved(who.user.sub, cart.items, priced.total))
    )
      throw new AppError('BUDGET_EXCEEDED', overBudgetMessage(priced.total, limit), {
        total: priced.total,
        limit,
      });
    return priced;
  }

  async preview(who: Caller): Promise<Preview> {
    const cart = await this.cartService.load(who.user.sub);
    const priced = await this.validate(who, cart);
    const id = `cnf_${randomBytes(24).toString('base64url')}`;
    const expiresAt = new Date(Date.now() + config.CONFIRMATION_TTL_SECONDS * 1000);
    await this.db.insert(confirmations).values({
      hash: hash(id),
      userId: who.user.sub,
      cartVersion: cart.version,
      profileVersion: who.user.profile_version,
      total: priced.total,
      expiresAt,
    });
    return {
      confirmation_id: id,
      expires_at: expiresAt.toISOString(),
      restaurant: priced.restaurant,
      items: items(priced),
      total: priced.total,
      eta_minutes: priced.eta_minutes,
      delivery_address: who.user.location.label,
      payment_method: 'CASH_ON_DELIVERY',
      requires_high_value_approval: priced.total > HIGH_VALUE_THRESHOLD,
    };
  }

  async place(who: Caller, request: PlaceOrderRequest): Promise<Order> {
    const key = hash(request.confirmation_id);
    return this.commit(who, key, request.approve_high_value, false);
  }

  /** Orders from connected assistants that are waiting for this person. */
  async pending(who: Caller) {
    personOnly(who);
    const rows = await this.db
      .select()
      .from(confirmations)
      .where(
        and(
          eq(confirmations.userId, who.user.sub),
          isNotNull(confirmations.awaiting),
          isNull(confirmations.usedAt),
          gt(confirmations.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(confirmations.createdAt))
      .limit(5);
    return {
      approvals: rows.map((row) => ({
        id: row.hash,
        expires_at: row.expiresAt.toISOString(),
        ...row.awaiting!,
      })),
    };
  }

  /** The person's own yes. Every rule is checked again, as for any other order. */
  async approve(who: Caller, key: string): Promise<Order> {
    personOnly(who);
    return this.commit(who, key, true, true);
  }

  async reject(who: Caller, key: string): Promise<void> {
    personOnly(who);
    await this.db
      .update(confirmations)
      .set({ awaiting: null, expiresAt: new Date() })
      .where(and(eq(confirmations.hash, key), eq(confirmations.userId, who.user.sub)));
  }

  /** The cart, profile and prices must still be the ones the person saw. */
  private async recheck(
    who: Caller,
    confirmation: typeof confirmations.$inferSelect,
  ): Promise<Quote> {
    const cart = await this.cartService.load(who.user.sub);
    if (
      cart.version !== confirmation.cartVersion ||
      who.user.profile_version !== confirmation.profileVersion
    )
      throw changed();
    const priced = await this.validate(who, cart);
    if (priced.total !== confirmation.total) throw changed();
    return priced;
  }

  private async commit(
    who: Caller,
    key: string,
    approveHighValue: boolean,
    byPerson: boolean,
  ): Promise<Order> {
    const userId = who.user.sub;
    const [confirmation] = await this.db
      .select()
      .from(confirmations)
      .where(and(eq(confirmations.hash, key), eq(confirmations.userId, userId)));
    if (!confirmation || (byPerson && !confirmation.awaiting)) throw invalid();
    if (confirmation.usedAt) throw used(confirmation.orderId);
    if (confirmation.expiresAt < new Date())
      throw new AppError('CONFIRMATION_EXPIRED', 'That preview expired. Call preview_order again.');

    const priced = await this.recheck(who, confirmation).catch(async (error) => {
      // A simultaneous call may have just placed this order and emptied the cart.
      const [now] = await this.db.select().from(confirmations).where(eq(confirmations.hash, key));
      throw now?.usedAt ? used(now.orderId) : error;
    });

    if (who.user.approval_required) {
      await this.db
        .update(confirmations)
        .set({
          awaiting: {
            restaurant: priced.restaurant.name,
            items: items(priced).map(({ name, quantity, line_total }) => ({
              name,
              quantity,
              line_total,
            })),
            total: priced.total,
            delivery_address: who.user.location.label,
          },
          expiresAt: new Date(Date.now() + APPROVAL_SECONDS * 1000),
        })
        .where(eq(confirmations.hash, key));
      throw new AppError(
        'WEB_APPROVAL_REQUIRED',
        `Nothing is ordered yet. Ask the user to approve the ₹${priced.total} order on the Twiggy Genie website. To get the order id afterwards, call place_order again with the same confirmation_id.`,
        { total: priced.total },
      );
    }

    // Approving on the website is itself the second, explicit yes for a large amount.
    const highValue = priced.total > HIGH_VALUE_THRESHOLD;
    if (highValue && !byPerson && !(approveHighValue && confirmation.highValueChallenged)) {
      await this.db
        .update(confirmations)
        .set({ highValueChallenged: true })
        .where(eq(confirmations.hash, key));
      throw new AppError(
        'HIGH_VALUE_APPROVAL_REQUIRED',
        `₹${priced.total} is above ₹${HIGH_VALUE_THRESHOLD}. Ask the user to approve this amount. Only if they do, call place_order again with the same confirmation_id and approve_high_value set to true.`,
        { total: priced.total },
      );
    }

    const orderId = await this.db.transaction(async (tx) => {
      // The row locks make a second place_order wait here, then see the id as used.
      const [locked] = await tx
        .select()
        .from(confirmations)
        .where(eq(confirmations.hash, key))
        .for('update');
      if (!locked || locked.usedAt) throw used(locked?.orderId ?? null);
      const [current] = await tx.select().from(carts).where(eq(carts.userId, userId)).for('update');
      if (current?.version !== locked.cartVersion) throw changed();

      const [order] = await tx
        .insert(orders)
        .values({
          userId,
          restaurantId: priced.restaurant.id,
          restaurantName: priced.restaurant.name,
          total: priced.total,
          status: 'PLACED',
          items: items(priced),
          deliveryAddress: who.user.location.label,
          etaMinutes: priced.eta_minutes,
          nextTransitionAt: new Date(Date.now() + config.SIMULATOR_STAGE_SECONDS * 1000),
        })
        .returning({ id: orders.id });
      await tx.insert(orderEvents).values({ orderId: order!.id, status: 'PLACED' });
      await tx
        .update(confirmations)
        .set({ usedAt: new Date(), orderId: order!.id })
        .where(eq(confirmations.hash, key));
      await tx.delete(cartItems).where(eq(cartItems.userId, userId));
      await tx.delete(approvals).where(eq(approvals.userId, userId));
      await tx
        .update(carts)
        .set({ version: current.version + 1, maxTotal: null })
        .where(eq(carts.userId, userId));
      return order!.id;
    });
    return this.get(userId, orderId);
  }

  private async present(rows: (typeof orders.$inferSelect)[]): Promise<Order[]> {
    if (rows.length === 0) return [];
    const events = await this.db
      .select()
      .from(orderEvents)
      .where(
        inArray(
          orderEvents.orderId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(orderEvents.id));
    return rows.map((row) => ({
      order_id: row.id,
      status: row.status,
      restaurant: { id: row.restaurantId, name: row.restaurantName },
      items: row.items,
      total: row.total,
      delivery_address: row.deliveryAddress,
      payment_method: 'CASH_ON_DELIVERY' as const,
      eta_minutes: row.etaMinutes,
      estimated_delivery_at: new Date(
        row.placedAt.getTime() + row.etaMinutes * 60_000,
      ).toISOString(),
      placed_at: row.placedAt.toISOString(),
      can_cancel: canCancel(row.status),
      history: events
        .filter((event) => event.orderId === row.id)
        .map((event) => ({ status: event.status as OrderStatus, at: event.at.toISOString() })),
    }));
  }

  async get(userId: string, orderId: string): Promise<Order> {
    const rows = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
    const [order] = await this.present(rows);
    if (!order) throw new AppError('NOT_FOUND', 'You have no order with that id.');
    return order;
  }

  async list(userId: string): Promise<{ orders: Order[] }> {
    const rows = await this.db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.placedAt))
      .limit(20);
    return { orders: await this.present(rows) };
  }

  async cancel(userId: string, orderId: string): Promise<Order> {
    await this.db.transaction(async (tx) => {
      // One conditional update, so the simulator cannot move the order in between.
      const [cancelled] = await tx
        .update(orders)
        .set({ status: 'CANCELLED', nextTransitionAt: null })
        .where(
          and(
            eq(orders.id, orderId),
            eq(orders.userId, userId),
            inArray(orders.status, [...CANCELLABLE]),
          ),
        )
        .returning({ id: orders.id });
      if (cancelled) await tx.insert(orderEvents).values({ orderId, status: 'CANCELLED' });
    });
    const order = await this.get(userId, orderId);
    if (order.status !== 'CANCELLED')
      throw new AppError(
        'CANNOT_CANCEL',
        `The order is ${order.status}. It can be cancelled only before preparation starts.`,
      );
    return order;
  }

  /** Moves every due order one stage. Safe to run from more than one instance. */
  async advance(): Promise<number> {
    return this.db.transaction(async (tx) => {
      const due = await tx
        .select({ id: orders.id, status: orders.status })
        .from(orders)
        .where(lte(orders.nextTransitionAt, sql`now()`))
        .limit(200)
        .for('update', { skipLocked: true });
      for (const order of due) {
        const status = nextStatus(order.status);
        if (!status) continue;
        await tx
          .update(orders)
          .set({
            status,
            nextTransitionAt: nextStatus(status)
              ? new Date(Date.now() + config.SIMULATOR_STAGE_SECONDS * 1000)
              : null,
          })
          .where(eq(orders.id, order.id));
        await tx.insert(orderEvents).values({ orderId: order.id, status });
      }
      return due.length;
    });
  }
}
