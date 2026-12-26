import { readFileSync } from 'node:fs';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

export const BASE = process.env['TWIGGY_URL'] ?? 'http://localhost:8080';

interface Restaurant {
  id: string;
  city: string;
  is_open: boolean;
}
interface Dish {
  id: string;
  restaurant_id: string;
  price: number;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  allergens: string[];
}
const read = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`../../../dataset/${name}`, import.meta.url), 'utf8')) as T;
export const restaurants = read<Restaurant[]>('restaurants.json');
export const dishes = read<Dish[]>('dishes.json');
export const restaurantOf = (dish: Dish) => restaurants.find((r) => r.id === dish.restaurant_id)!;

/** A dish from an open restaurant in the city that satisfies the test. */
export function findDish(city: string, test: (dish: Dish) => boolean = () => true): Dish {
  const found = dishes.find(
    (d) => restaurantOf(d).city === city && restaurantOf(d).is_open && test(d),
  );
  if (!found) throw new Error(`the dataset has no such dish in ${city}`);
  return found;
}

export async function evalToken(profile: Record<string, unknown> = {}): Promise<string> {
  const response = await fetch(`${BASE}/api/eval/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ diet: 'nonveg', allergens: [], city: 'Bengaluru', ...profile }),
  });
  const body = (await response.json()) as { token?: string };
  if (!body.token) throw new Error(`no token: ${response.status} ${JSON.stringify(body)}`);
  return body.token;
}

export interface Options {
  /** Speak the 2026-07-28 protocol and answer consent questions with this. */
  answerConsent?: 'accept' | 'decline';
}

export async function connect(token: string, options: Options = {}) {
  const elicits = options.answerConsent !== undefined;
  const asked: string[] = [];
  const client = new Client(
    { name: 'integration-test', version: '1.0.0' },
    elicits
      ? { capabilities: { elicitation: {} }, versionNegotiation: { mode: 'auto' } }
      : undefined,
  );
  if (elicits)
    client.setRequestHandler('elicitation/create', async (request) => {
      asked.push((request.params as { message: string }).message);
      return options.answerConsent === 'accept'
        ? { action: 'accept', content: { confirm: true } }
        : { action: 'decline' };
    });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), {
      requestInit: { headers: { authorization: `Bearer ${token}` } },
    }),
  );

  /** Calls a tool and returns either its data or the stable error code. */
  async function call<T = Record<string, any>>(name: string, args: Record<string, unknown> = {}) {
    const result = await client.callTool({ name, arguments: args });
    const text = (result.content as { text: string }[])[0]?.text ?? '';
    if (!result.isError)
      return { code: 'OK', data: result.structuredContent as T, text, message: '' };
    let error: { code?: string; message?: string } = {};
    try {
      error = JSON.parse(text);
    } catch {
      error = { code: 'PROTOCOL', message: text };
    }
    return { code: error.code ?? 'PROTOCOL', data: undefined as T, text, message: error.message };
  }
  return { client, call, asked };
}

export async function newUser(profile: Record<string, unknown> = {}, options: Options = {}) {
  return connect(await evalToken(profile), options);
}
