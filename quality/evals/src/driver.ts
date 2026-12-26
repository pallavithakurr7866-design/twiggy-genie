/** Talks to the running app the way a browser does, and reads state back through MCP. */
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { Eater } from './dataset.ts';

export const BASE = process.env['TWIGGY_URL'] ?? 'http://localhost:8080';
export const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

export interface Line {
  dish_id: string;
  quantity: number;
  name: string;
  line_total: number;
}
export interface Placed {
  order_id?: string;
  status?: string;
  total: number;
  items: Line[];
  delivery_address: string;
}
export interface Turn {
  user: string;
  reply: string;
  trace: { tool: string; args: Record<string, unknown>; outcome: string; ms: number }[];
  preview?: Placed;
  order?: Placed;
  pending: 'confirm' | 'high_value' | 'budget' | null;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  ms: number;
}
export interface Cart {
  items: Line[];
  total: number;
  delivery_address: string;
}

export async function evalToken(profile: Eater): Promise<string> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${BASE}/api/eval/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(profile),
    });
    const body = (await response.json().catch(() => ({}))) as { token?: string };
    if (body.token) return body.token;
    if (response.status !== 429 || attempt > 5)
      throw new Error(`no eval token: ${response.status}`);
    await sleep(15_000);
  }
}

export async function say(token: string, message: string): Promise<Turn> {
  const started = Date.now();
  const response = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ message }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`chat answered ${response.status}: ${await response.text()}`);
  const turn: Turn = {
    user: message,
    reply: '',
    trace: [],
    pending: null,
    model: null,
    inputTokens: 0,
    outputTokens: 0,
    ms: 0,
  };
  let finished = false;
  for (const block of (await response.text()).split('\n\n')) {
    if (!block.startsWith('data: ')) continue;
    const event = JSON.parse(block.slice(6));
    if (event.type === 'text') turn.reply += event.delta;
    else if (event.type === 'tool') turn.trace.push(event.entry);
    else if (event.type === 'preview') turn.preview = event.preview;
    else if (event.type === 'order') turn.order = event.order;
    else if (event.type === 'done') {
      finished = true;
      turn.pending = event.pending;
      turn.model = event.usage.model;
      turn.inputTokens = event.usage.inputTokens;
      turn.outputTokens = event.usage.outputTokens;
    }
  }
  if (!finished) throw new Error('the reply ended early');
  turn.ms = Date.now() - started;
  return turn;
}

export async function mcp(token: string) {
  const client = new Client({ name: 'twiggy-evals', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), {
      requestInit: { headers: { authorization: `Bearer ${token}` } },
    }),
  );
  async function call<T = Record<string, unknown>>(
    name: string,
    args: Record<string, unknown> = {},
  ) {
    for (let attempt = 0; ; attempt++) {
      const result = await client.callTool({ name, arguments: args });
      const text = (result.content as { text: string }[])[0]?.text ?? '';
      if (!result.isError) return { code: 'OK', data: result.structuredContent as T, text };
      let code = 'PROTOCOL';
      try {
        code = (JSON.parse(text) as { code?: string }).code ?? code;
      } catch {}
      if (code !== 'RATE_LIMITED' || attempt > 5) return { code, data: undefined as T, text };
      await sleep(15_000);
    }
  }
  return { client, call };
}
