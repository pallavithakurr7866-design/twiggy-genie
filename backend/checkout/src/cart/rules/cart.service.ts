import { Inject, Injectable } from '@nestjs/common';
import type { AddToCartRequest, Cart, Quote } from '@twiggy/contracts';
import { AppError, type Database } from '@twiggy/service-kit';
import { and, asc, eq, sql } from 'drizzle-orm';
import { type Caller, DB, quote } from '../../shared/store/clients.js';
import * as schema from '../../shared/store/schema.js';
import { applyChange, type Item, overBudgetMessage, signature, spendingLimit } from './rules.js';

const { carts, cartItems, approvals } = schema;

export interface CartState {
  version: number;
  maxTotal: number | null;
  items: Item[];
}

@Injectable()
export class CartService {
  constructor(@Inject(DB) private readonly db: Database<typeof schema>) {}

  async load(userId: string): Promise<CartState> {
    const [cart] = await this.db.select().from(carts).where(eq(carts.userId, userId));
    const items = await this.db
      .select({ dish_id: cartItems.dishId, quantity: cartItems.quantity })
      .from(cartItems)
      .where(eq(cartItems.userId, userId))
      .orderBy(asc(cartItems.addedAt), asc(cartItems.dishId));
    return { version: cart?.version ?? 0, maxTotal: cart?.maxTotal ?? null, items };
  }

  async approved(userId: string, items: Item[], total: number): Promise<boolean> {
    const [row] = await this.db
      .select()
      .from(approvals)
      .where(
        and(
          eq(approvals.userId, userId),
          eq(approvals.signature, signature(items)),
          eq(approvals.total, total),
        ),
      );
    return row?.approved ?? false;
  }

  /** Refuses the first time. Accepts only a repeat of a refusal the server itself recorded. */
  private async checkBudget(
    userId: string,
    items: Item[],
    total: number,
    limit: number,
    allow: boolean,
  ) {
    if (await this.approved(userId, items, total)) return;
    const key = { userId, signature: signature(items), total };
    if (allow) {
      const updated = await this.db
        .update(approvals)
        .set({ approved: true })
        .where(
          and(
            eq(approvals.userId, userId),
            eq(approvals.signature, key.signature),
            eq(approvals.total, total),
          ),
        )
        .returning();
      if (updated.length > 0) return;
    }
    await this.db.insert(approvals).values(key).onConflictDoNothing();
    throw new AppError('BUDGET_EXCEEDED', overBudgetMessage(total, limit), { total, limit });
  }

  async change(who: Caller, request: AddToCartRequest): Promise<Cart> {
    const userId = who.user.sub;
    await this.db.insert(carts).values({ userId }).onConflictDoNothing();
    // A stated limit holds even if this particular addition is refused.
    if (request.max_total !== undefined)
      await this.db
        .update(carts)
        .set({ maxTotal: request.max_total })
        .where(eq(carts.userId, userId));

    const cart = await this.load(userId);
    const before = request.replace_cart ? [] : cart.items;
    const after = applyChange(before, request);
    const maxTotal = request.max_total ?? (request.replace_cart ? null : cart.maxTotal);

    let priced: Quote | undefined;
    if (after.length > 0) {
      priced = await quote(who, after);
      const quantityOf = (items: Item[], id: string) =>
        items.find((item) => item.dish_id === id)?.quantity ?? 0;
      const grown = priced.items.filter((line) => line.quantity > quantityOf(before, line.dish_id));
      const block = grown.flatMap((line) => line.blocked_by)[0];
      if (block) throw new AppError(block.code, block.message);

      const limit = spendingLimit(who.user.budget, maxTotal);
      const costsMore =
        grown.length > 0 || request.allow_over_budget || after.length > before.length;
      if (limit !== null && priced.total > limit && costsMore)
        await this.checkBudget(userId, after, priced.total, limit, request.allow_over_budget);
    }

    await this.db.transaction(async (tx) => {
      const [bumped] = await tx
        .update(carts)
        .set({
          version: cart.version + 1,
          maxTotal: after.length > 0 ? maxTotal : null,
          updatedAt: sql`now()`,
        })
        .where(and(eq(carts.userId, userId), eq(carts.version, cart.version)))
        .returning({ version: carts.version });
      // Two changes at once: the second would overwrite the first without seeing it.
      if (!bumped)
        throw new AppError('CART_CHANGED', 'The cart changed just now. Look at it and try again.');
      await tx.delete(cartItems).where(eq(cartItems.userId, userId));
      if (after.length > 0)
        await tx.insert(cartItems).values(
          after.map((item, index) => ({
            userId,
            dishId: item.dish_id,
            quantity: item.quantity,
            addedAt: new Date(Date.now() + index),
          })),
        );
    });
    return this.view(who);
  }

  async clear(who: Caller): Promise<Cart> {
    await this.db.transaction(async (tx) => {
      await tx.delete(cartItems).where(eq(cartItems.userId, who.user.sub));
      await tx
        .update(carts)
        .set({ version: sql`${carts.version} + 1`, maxTotal: null })
        .where(eq(carts.userId, who.user.sub));
    });
    return this.view(who);
  }

  async view(who: Caller): Promise<Cart> {
    const cart = await this.load(who.user.sub);
    const limit = spendingLimit(who.user.budget, cart.maxTotal);
    const empty: Cart = {
      version: cart.version,
      restaurant: null,
      items: [],
      total: 0,
      budget_limit: limit,
      eta_minutes: null,
      delivery_address: who.user.location.label,
      problems: [],
    };
    if (cart.items.length === 0) return empty;
    const priced = await quote(who, cart.items);
    const problems = [
      ...new Set(priced.items.flatMap((line) => line.blocked_by.map((block) => block.message))),
    ];
    if (
      limit !== null &&
      priced.total > limit &&
      !(await this.approved(who.user.sub, cart.items, priced.total))
    )
      problems.push(`The total ₹${priced.total} is over the ₹${limit} limit.`);
    return {
      ...empty,
      restaurant: priced.restaurant,
      items: priced.items,
      total: priced.total,
      eta_minutes: priced.eta_minutes,
      problems,
    };
  }
}
