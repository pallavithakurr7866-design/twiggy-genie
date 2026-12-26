import { type Cart, type Preview, TOOLS, type ToolName } from '@twiggy/contracts';
import { type ToolSet, tool } from 'ai';
import { z } from 'zod';
import type { Outcome, SeenDish, TurnContext } from './types';

/** Tools that change something. Once one has run, a turn is never retried on another model. */
const MUTATING = new Set<ToolName>(['add_to_cart', 'cancel_order']);
const SEEN_LIMIT = 24;

export interface TurnRecord {
  toolCalls: number;
  mutated: boolean;
  /** What the tools answered this turn; replies are checked against it. */
  facts: unknown[];
  preview?: Preview;
  budget?: { args: Record<string, unknown>; total: number; limit: number };
}

/**
 * Some models send null for a field they are not using, and their provider rejects the call
 * unless the schema allows it. Allow null on every optional field, then drop it.
 */
export function lenient(schema: z.ZodObject): z.ZodObject {
  const shape = Object.entries(schema.shape as Record<string, z.ZodType>).map(([key, field]) => [
    key,
    field.safeParse(undefined).success ? field.nullish() : field,
  ]);
  return z.object(Object.fromEntries(shape));
}

export const withoutNulls = (args: object): Record<string, unknown> =>
  Object.fromEntries(Object.entries(args).filter(([, value]) => value !== null));

/** Every call goes through here, so the trace shows exactly what was done. */
export async function invoke(
  context: TurnContext,
  record: TurnRecord,
  name: ToolName,
  args: Record<string, unknown> = {},
): Promise<Outcome> {
  const started = Date.now();
  if (MUTATING.has(name) || name === 'place_order') record.mutated = true;
  const outcome = await context.commerce.call(name, args);
  record.toolCalls += 1;
  record.facts.push(outcome.ok ? outcome.data : [outcome.message, outcome.details]);
  context.emit({
    type: 'tool',
    entry: {
      tool: name,
      args,
      outcome: outcome.ok ? 'OK' : outcome.code,
      ms: Date.now() - started,
    },
  });
  return outcome;
}

interface Listed {
  dish_id: string;
  name: string;
  price: number;
  spice_level: number;
}

function remember(context: TurnContext, restaurant: string, dishes: Listed[]) {
  const fresh: SeenDish[] = dishes.map(({ dish_id, name, price, spice_level }) => ({
    dish_id,
    name,
    price,
    spice_level,
    restaurant,
  }));
  const ids = new Set(fresh.map((dish) => dish.dish_id));
  context.state.seen = [...fresh, ...context.state.seen.filter((d) => !ids.has(d.dish_id))].slice(
    0,
    SEEN_LIMIT,
  );
}

const allergensOf = (context: TurnContext) => [
  ...new Set([...context.profile.allergens, ...context.state.allergens]),
];

/** An allergy mentioned in chat is not in the saved profile, so the cart is checked here. */
async function addSafely(
  context: TurnContext,
  record: TurnRecord,
  args: Record<string, unknown>,
): Promise<Outcome> {
  const before = await context.commerce.call('view_cart');
  const outcome = await invoke(context, record, 'add_to_cart', args);
  if (!outcome.ok) {
    if (outcome.code === 'BUDGET_EXCEEDED') {
      const { total, limit } = outcome.details as { total: number; limit: number };
      record.budget = { args, total, limit };
    }
    return outcome;
  }
  const cart = outcome.data as Cart;
  const added = cart.items.find((line) => line.dish_id === args['dish_id']);
  const hit = added?.allergens.filter((a) => context.state.allergens.includes(a)) ?? [];
  if (added && hit.length > 0) {
    const previous = before.ok
      ? ((before.data as Cart).items.find((l) => l.dish_id === added.dish_id)?.quantity ?? 0)
      : 0;
    const undone = await invoke(context, record, 'add_to_cart', {
      dish_id: added.dish_id,
      quantity: previous,
      mode: 'set',
    });
    if (undone.ok) context.emit({ type: 'cart', cart: undone.data as Cart });
    return {
      ok: false,
      code: 'ALLERGEN_CONFLICT',
      message: `${added.name} contains ${hit.join(', ')}, which the user said to avoid. It was removed. Choose another dish.`,
    };
  }
  context.emit({ type: 'cart', cart });
  return outcome;
}

/** What the model may call. Placing orders and approving amounts are deliberately absent. */
export function agentTools(context: TurnContext, record: TurnRecord): ToolSet {
  const result = (outcome: Outcome) =>
    outcome.ok ? outcome.data : { error: outcome.code, message: outcome.message };
  const define = (
    name: ToolName,
    input: z.ZodObject,
    execute: (args: Record<string, unknown>) => Promise<unknown>,
  ) =>
    tool({
      description: TOOLS[name].description,
      inputSchema: lenient(input),
      execute: (args: unknown) => execute(withoutNulls(args as object)),
    });
  const plain = (name: ToolName) =>
    define(name, TOOLS[name].input as z.ZodObject, async (args) =>
      result(await invoke(context, record, name, args)),
    );

  return {
    search_restaurants: define(
      'search_restaurants',
      TOOLS.search_restaurants.input as z.ZodObject,
      async (args) => {
        const named = (args['exclude_allergens'] as string[] | undefined) ?? [];
        const outcome = await invoke(context, record, 'search_restaurants', {
          ...args,
          exclude_allergens: [...new Set([...named, ...context.state.allergens])],
        });
        if (outcome.ok)
          for (const place of (
            outcome.data as { restaurants: { name: string; dishes: Listed[] }[] }
          ).restaurants.slice(0, 6))
            remember(context, place.name, place.dishes.slice(0, 4));
        return result(outcome);
      },
    ),
    get_menu: define('get_menu', TOOLS.get_menu.input as z.ZodObject, async (args) => {
      const outcome = await invoke(context, record, 'get_menu', {
        ...args,
        exclude_allergens: allergensOf(context),
      });
      if (outcome.ok) {
        const menu = outcome.data as { restaurant: { name: string }; dishes: Listed[] };
        remember(context, menu.restaurant.name, menu.dishes.slice(0, 12));
      }
      return result(outcome);
    }),
    add_to_cart: define(
      'add_to_cart',
      (TOOLS.add_to_cart.input as z.ZodObject).omit({ allow_over_budget: true }),
      async (args) => {
        const outcome = await addSafely(context, record, args);
        if (outcome.ok) return outcome.data;
        return { error: outcome.code, message: outcome.message };
      },
    ),
    view_cart: plain('view_cart'),
    preview_order: define('preview_order', z.object({}), async () => {
      const outcome = await invoke(context, record, 'preview_order');
      if (outcome.ok) record.preview = outcome.data as Preview;
      return result(outcome);
    }),
    track_order: plain('track_order'),
    cancel_order: plain('cancel_order'),
  };
}
