import type { Cart, Order, Preview } from '@twiggy/contracts';
import { type LanguageModel, stepCountIs, streamText } from 'ai';
import { factsFrom, grounded } from './grounding';
import { isHinglish, isVague, mentionedAllergens, readAnswer, replyLanguage } from './intent';
import { instructions } from './prompt';
import {
  budgetReply,
  declinedReply,
  highValueReply,
  placedReply,
  previewReply,
  VAGUE_QUESTION,
} from './reply';
import { agentTools, invoke, type TurnRecord } from './tools';
import type { TurnContext, Usage } from './types';

export interface ModelChoice {
  name: string;
  model: LanguageModel;
}

const MAX_STEPS = 8;
const HISTORY = 16;

function say(context: TurnContext, text: string): string {
  context.emit({ type: 'text', delta: text });
  return text;
}

async function place(
  context: TurnContext,
  record: TurnRecord,
  confirmationId: string,
  total: number,
  approved: boolean,
  hinglish: boolean,
): Promise<string> {
  const outcome = await invoke(context, record, 'place_order', {
    confirmation_id: confirmationId,
    approve_high_value: approved,
  });
  if (outcome.ok) {
    const order = outcome.data as Order;
    context.state.pending = null;
    context.state.seen = [];
    context.state.orderIds = [order.order_id, ...context.state.orderIds].slice(0, 10);
    context.state.favourites = [
      ...new Set([...(order.items?.map((item) => item.name) ?? []), ...context.state.favourites]),
    ].slice(0, 8);
    context.emit({ type: 'order', order });
    return say(context, placedReply(order, hinglish));
  }
  if (outcome.code === 'HIGH_VALUE_APPROVAL_REQUIRED') {
    context.state.pending = { kind: 'high_value', confirmationId, total };
    return say(context, highValueReply(total, hinglish));
  }
  // Expired or changed: show the current order again rather than guess.
  context.state.pending = null;
  return preview(context, record, hinglish, outcome.message);
}

async function preview(
  context: TurnContext,
  record: TurnRecord,
  hinglish: boolean,
  problem?: string,
): Promise<string> {
  const outcome = await invoke(context, record, 'preview_order');
  if (!outcome.ok) return say(context, problem ?? outcome.message);
  return showPreview(context, outcome.data as Preview, hinglish);
}

function showPreview(context: TurnContext, shown: Preview, hinglish: boolean): string {
  context.state.pending = {
    kind: 'confirm',
    confirmationId: shown.confirmation_id,
    total: shown.total,
  };
  context.emit({ type: 'preview', preview: shown });
  return say(context, previewReply(shown, hinglish));
}

/** A clear answer to our own question is handled by code; the model is not consulted. */
async function answerPending(
  context: TurnContext,
  record: TurnRecord,
  message: string,
  hinglish: boolean,
): Promise<string | undefined> {
  const pending = context.state.pending;
  if (!pending) return undefined;
  const answer = readAnswer(message);
  if (answer === 'other') {
    context.state.pending = null;
    return undefined;
  }
  if (answer === 'no') {
    context.state.pending = null;
    return say(context, declinedReply(hinglish));
  }
  if (pending.kind === 'budget') {
    context.state.pending = null;
    const outcome = await invoke(context, record, 'add_to_cart', {
      ...pending.args,
      allow_over_budget: true,
    });
    if (!outcome.ok) return say(context, outcome.message);
    context.emit({ type: 'cart', cart: outcome.data as Cart });
    return preview(context, record, hinglish);
  }
  return place(
    context,
    record,
    pending.confirmationId,
    pending.total,
    pending.kind === 'high_value',
    hinglish,
  );
}

interface Generated {
  text: string;
  usage: Pick<Usage, 'model' | 'inputTokens' | 'outputTokens'>;
}

async function generate(
  context: TurnContext,
  record: TurnRecord,
  models: ModelChoice[],
  cart: Cart | null,
  hinglish: boolean,
): Promise<Generated> {
  const system = instructions(
    context.profile,
    context.state,
    cart,
    context.now ?? new Date(),
    context.weather,
    replyLanguage(context.state.messages.findLast((m) => m.role === 'user')?.content ?? ''),
  );
  const messages = context.state.messages
    .slice(-HISTORY)
    .map(({ role, content }) => ({ role, content }));

  for (const [index, choice] of models.entries()) {
    let text = '';
    try {
      const result = streamText({
        model: choice.model,
        instructions: system,
        messages,
        tools: agentTools(context, record),
        temperature: 0.2,
        maxRetries: 1,
        // A preview or a budget refusal is a question for the user, so the model stops there.
        stopWhen: [stepCountIs(MAX_STEPS), () => !!record.preview || !!record.budget],
        abortSignal: AbortSignal.timeout(45_000),
        onError: () => undefined,
      });
      let buffered = '';
      for await (const part of result.stream) {
        if (part.type === 'error') throw part.error;
        if (part.type === 'text-delta') buffered += part.text;
        // Text before a tool call is thinking aloud; only the final answer is shown.
        if (part.type === 'tool-call') buffered = '';
      }
      text = buffered.trim();
      const usage = await result.totalUsage;
      return {
        text,
        usage: {
          model: choice.name,
          inputTokens: usage.inputTokens ?? 0,
          outputTokens: usage.outputTokens ?? 0,
        },
      };
    } catch (error) {
      console.error(
        JSON.stringify({ level: 'warn', model: choice.name, error: String(error).slice(0, 300) }),
      );
      // Switching model after a change could repeat it.
      if (record.mutated || record.preview || index === models.length - 1) break;
    }
  }
  const sorry = hinglish
    ? 'Abhi jawab nahi de pa raha. Thodi der mein dobara try karein.'
    : 'I could not reach the assistant just now. Please try again in a moment.';
  return {
    text: record.preview ? '' : sorry,
    usage: { model: null, inputTokens: 0, outputTokens: 0 },
  };
}

export async function runTurn(
  context: TurnContext,
  models: ModelChoice[],
  message: string,
): Promise<void> {
  const started = Date.now();
  const { state } = context;
  const hinglish = isHinglish(message);
  const record: TurnRecord = { toolCalls: 0, mutated: false, facts: [] };
  const trace: NonNullable<(typeof state.messages)[number]['trace']> = [];
  const emit = context.emit;
  context = {
    ...context,
    emit: (event) => {
      if (event.type === 'tool') trace.push(event.entry);
      emit(event);
    },
  };

  state.allergens = [...new Set([...state.allergens, ...mentionedAllergens(message)])];
  const asked = Object.values(VAGUE_QUESTION).includes(state.messages.at(-1)?.content ?? '');
  state.messages.push({ role: 'user', content: message });
  let usage: Generated['usage'] = { model: null, inputTokens: 0, outputTokens: 0 };

  let reply = await answerPending(context, record, message, hinglish);
  // Asked once, in code. A second vague answer goes to the model, so this cannot loop.
  if (reply === undefined && !asked && isVague(message))
    reply = say(context, VAGUE_QUESTION[replyLanguage(message)]);
  if (reply === undefined) {
    const current = await context.commerce.call('view_cart');
    const cart = current.ok ? (current.data as Cart) : null;
    const generated = await generate(context, record, models, cart, hinglish);
    usage = generated.usage;
    if (record.preview) reply = showPreview(context, record.preview, hinglish);
    else if (record.budget) {
      state.pending = { kind: 'budget', args: record.budget.args, total: record.budget.total };
      reply = say(context, budgetReply(record.budget.total, record.budget.limit, hinglish));
    } else {
      const facts = factsFrom([
        record.facts,
        cart,
        state.seen,
        state.favourites,
        context.profile.budget,
        state.messages.map((m) => m.content),
      ]);
      const checked = grounded(generated.text, facts);
      if (checked.removed.length > 0)
        console.warn(JSON.stringify({ level: 'warn', removed: checked.removed.length }));
      reply = say(
        context,
        checked.text || (hinglish ? 'Thoda aur batayenge?' : 'Could you tell me a little more?'),
      );
    }
  }

  state.messages.push({ role: 'assistant', content: reply, trace });
  state.messages = state.messages.slice(-40);
  emit({
    type: 'done',
    pending: state.pending?.kind ?? null,
    usage: { ...usage, toolCalls: record.toolCalls, ms: Date.now() - started },
  });
}
