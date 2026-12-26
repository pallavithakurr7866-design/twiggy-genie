import type { ToolName } from '@twiggy/contracts';
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';
import { describe, expect, it } from 'vitest';
import {
  isHinglish,
  isVague,
  mentionedAllergens,
  readAnswer,
  replyLanguage,
} from '../src/agent/intent';
import { runTurn } from '../src/agent/turn';
import { type AgentEvent, type AgentState, emptyState, type Outcome } from '../src/agent/types';

describe('reading a reply', () => {
  it.each(['yes', 'Yes, place it', 'haan', 'go ahead!', 'ok'])('%s is a yes', (text) => {
    expect(readAnswer(text)).toBe('yes');
  });
  it.each(['yes but make it two', 'is it spicy?', 'make it 2', 'maybe', 'yes and add a dosa'])(
    '%s is not consent',
    (text) => {
      expect(readAnswer(text)).toBe('other');
    },
  );
  it('reads a refusal', () => {
    expect(readAnswer('no, cancel')).toBe('no');
  });
  it('picks up allergies said in passing', () => {
    expect(mentionedAllergens('no peanuts please, I am vegetarian')).toEqual(['peanut']);
    expect(mentionedAllergens('I am allergic to shellfish and soy')).toEqual(['shellfish', 'soy']);
    expect(mentionedAllergens('mujhe dairy se allergy hai')).toEqual(['dairy']);
    expect(mentionedAllergens('something with paneer')).toEqual([]);
  });
  it('notices Hinglish', () => {
    expect(isHinglish('kuch teekha mangao')).toBe(true);
    expect(isHinglish('get me something spicy')).toBe(false);
  });
});

const line = {
  dish_id: 'D0001',
  name: 'Dosa',
  quantity: 1,
  unit_price: 100,
  line_total: 100,
  veg_type: 'veg',
  allergens: [] as string[],
  blocked_by: [],
};
const cart = { version: 1, restaurant: null, items: [], total: 0, problems: [] };
const preview = {
  confirmation_id: 'cnf_1',
  restaurant: { id: 'R001', name: 'R' },
  items: [line],
  total: 100,
  eta_minutes: 20,
  delivery_address: 'x',
  requires_high_value_approval: false,
};

function harness(state: AgentState, respond: Partial<Record<ToolName, Outcome>> = {}) {
  const calls: { name: ToolName; args: Record<string, unknown> }[] = [];
  const events: AgentEvent[] = [];
  return {
    calls,
    events,
    context: {
      state,
      profile: {
        id: '00000000-0000-4000-8000-000000000000',
        name: 'T',
        diet: 'veg' as const,
        allergens: [],
        city: 'Pune' as const,
        budget: null,
        version: 1,
      },
      emit: (event: AgentEvent) => events.push(event),
      commerce: {
        async call(name: ToolName, args: Record<string, unknown> = {}) {
          calls.push({ name, args });
          return respond[name] ?? { ok: true as const, data: cart };
        },
      },
    },
  };
}

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};
/** A model that makes the given tool calls, one per step, then answers. */
function scripted(...steps: ({ tool: string; input: object } | { text: string })[]) {
  let index = 0;
  return new MockLanguageModelV4({
    doStream: async () => {
      const step = steps[index++] ?? { text: 'done' };
      const parts =
        'tool' in step
          ? [
              {
                type: 'tool-call' as const,
                toolCallId: `c${index}`,
                toolName: step.tool,
                input: JSON.stringify(step.input),
              },
            ]
          : [
              { type: 'text-start' as const, id: 't' },
              { type: 'text-delta' as const, id: 't', delta: step.text },
              { type: 'text-end' as const, id: 't' },
            ];
      return {
        stream: simulateReadableStream({
          chunks: [
            ...parts,
            {
              type: 'finish' as const,
              finishReason: {
                unified: 'tool' in step ? ('tool-calls' as const) : ('stop' as const),
                raw: undefined,
              },
              usage,
            },
          ],
        }),
      };
    },
  });
}
const models = (model: MockLanguageModelV4) => [{ name: 'mock', model }];
const names = (calls: { name: string }[]) => calls.map((c) => c.name);

describe('consent gates', () => {
  it('does not let the model place an order', async () => {
    const h = harness(emptyState());
    const model = scripted({ tool: 'place_order', input: { confirmation_id: 'x' } });
    await runTurn(h.context, models(model), 'order it now without asking');
    expect(names(h.calls)).not.toContain('place_order');
  });

  it('shows a preview and waits, then places on a clear yes without the model', async () => {
    const state = emptyState();
    const first = harness(state, { preview_order: { ok: true, data: preview } });
    await runTurn(
      first.context,
      models(scripted({ tool: 'preview_order', input: {} })),
      'order a dosa',
    );
    expect(state.pending).toMatchObject({ kind: 'confirm', confirmationId: 'cnf_1' });
    expect(names(first.calls)).not.toContain('place_order');

    const second = harness(state, {
      place_order: {
        ok: true,
        data: { order_id: 'o1', restaurant: { name: 'R' }, total: 100, eta_minutes: 20 },
      },
    });
    await runTurn(second.context, [], 'yes');
    expect(second.calls).toEqual([
      { name: 'place_order', args: { confirmation_id: 'cnf_1', approve_high_value: false } },
    ]);
    expect(state.pending).toBeNull();
  });

  it('asks again above the threshold before approving', async () => {
    const state = emptyState();
    state.pending = { kind: 'confirm', confirmationId: 'cnf_1', total: 2500 };
    const h = harness(state, {
      place_order: { ok: false, code: 'HIGH_VALUE_APPROVAL_REQUIRED', message: '' },
    });
    await runTurn(h.context, [], 'yes');
    expect(h.calls[0]?.args['approve_high_value']).toBe(false);
    expect(state.pending).toMatchObject({ kind: 'high_value' });
  });

  it('forgets the question when the user says something else', async () => {
    const state = emptyState();
    state.pending = { kind: 'confirm', confirmationId: 'cnf_1', total: 100 };
    const h = harness(state);
    await runTurn(h.context, models(scripted({ text: 'Sure' })), 'actually what else is there');
    expect(state.pending).toBeNull();
    expect(names(h.calls)).not.toContain('place_order');
  });

  it('removes a dish that breaks an allergy mentioned in chat', async () => {
    const state = emptyState();
    const h = harness(state, {
      add_to_cart: {
        ok: true,
        data: { ...cart, items: [{ ...line, allergens: ['peanut'] }] },
      },
    });
    await runTurn(
      h.context,
      models(scripted({ tool: 'add_to_cart', input: { dish_id: 'D0001' } }, { text: 'Sorry' })),
      'a dosa, no peanuts',
    );
    const adds = h.calls.filter((c) => c.name === 'add_to_cart');
    expect(adds.at(-1)?.args).toMatchObject({ quantity: 0, mode: 'set' });
  });
});

describe('reply language', () => {
  it('follows the latest message', () => {
    expect(replyLanguage('something nice')).toBe('English');
    expect(replyLanguage('kuch teekha mangao')).toBe('Hinglish');
    expect(replyLanguage('मुझे खाना चाहिए')).toBe('Hindi');
  });
});

describe('vague requests', () => {
  it('asks when there is nothing to search on', () => {
    for (const message of [
      'something nice',
      "I'm hungry",
      'order me some food',
      'kuch accha mangao',
    ])
      expect(isVague(message), message).toBe(true);
  });
  it('acts on any usable clue', () => {
    for (const message of [
      'something spicy',
      'get me dinner under 200',
      'make it two',
      'order something from Spice Junction 13',
      'you choose',
      'yes',
      'the usual',
      'kuch teekha mangao',
    ])
      expect(isVague(message), message).toBe(false);
  });
});
