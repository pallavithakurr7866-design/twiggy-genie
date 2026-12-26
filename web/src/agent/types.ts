import type { Allergen, Cart, Order, Preview, Profile, ToolName } from '@twiggy/contracts';

export type Outcome =
  | { ok: true; data: unknown }
  | { ok: false; code: string; message: string; details?: Record<string, unknown> };

/** The commerce tools, as the agent reaches them. In the app this is the MCP server. */
export interface Commerce {
  call(name: ToolName, args?: Record<string, unknown>): Promise<Outcome>;
}

export interface TraceEntry {
  tool: ToolName;
  args: Record<string, unknown>;
  outcome: string;
  ms: number;
}

/** Something the user has been asked and not yet answered. Only code acts on the answer. */
export type Pending =
  | { kind: 'confirm'; confirmationId: string; total: number }
  | { kind: 'high_value'; confirmationId: string; total: number }
  | { kind: 'budget'; args: Record<string, unknown>; total: number };

export interface SeenDish {
  dish_id: string;
  name: string;
  price: number;
  spice_level: number;
  restaurant: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  trace?: TraceEntry[];
}

export interface AgentState {
  messages: ChatMessage[];
  pending: Pending | null;
  /** Allergies mentioned in this chat, on top of the saved profile. */
  allergens: Allergen[];
  /** Dishes recently shown, so "the second one" can be resolved without another search. */
  seen: SeenDish[];
  orderIds: string[];
  /** Dish names from past orders, most recent first. */
  favourites: string[];
}

export const emptyState = (): AgentState => ({
  messages: [],
  pending: null,
  allergens: [],
  seen: [],
  orderIds: [],
  favourites: [],
});

export interface Usage {
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  toolCalls: number;
  ms: number;
}

export type AgentEvent =
  | { type: 'tool'; entry: TraceEntry }
  | { type: 'text'; delta: string }
  | { type: 'cart'; cart: Cart }
  | { type: 'preview'; preview: Preview }
  | { type: 'order'; order: Order }
  | { type: 'done'; pending: Pending['kind'] | null; usage: Usage };

export interface TurnContext {
  commerce: Commerce;
  profile: Profile;
  state: AgentState;
  emit: (event: AgentEvent) => void;
  now?: Date;
  /** "hot", "raining" and so on, when it is known. */
  weather?: string;
}
