import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { Commerce, Outcome } from '../agent/types';
import { env } from './env';

/** Genie reaches commerce only through the MCP server, like any other assistant. */
export function mcpCommerce(token: string): Commerce & { close(): Promise<void> } {
  let client: Promise<Client> | undefined;
  const connect = async () => {
    const created = new Client(
      { name: 'genie-web', version: '1.0.0' },
      { versionNegotiation: { mode: 'auto' } },
    );
    await created.connect(
      new StreamableHTTPClientTransport(new URL(env.mcpUrl()), {
        requestInit: { headers: { authorization: `Bearer ${token}` } },
      }),
    );
    return created;
  };
  return {
    async call(name, args = {}): Promise<Outcome> {
      try {
        client ??= connect();
        const result = await (await client).callTool({ name, arguments: args });
        if (!result.isError) return { ok: true, data: result.structuredContent };
        const text = (result.content as { text: string }[])[0]?.text ?? '';
        try {
          const { code, message, details } = JSON.parse(text);
          return { ok: false, code, message, details };
        } catch {
          return { ok: false, code: 'VALIDATION_FAILED', message: text.slice(0, 500) };
        }
      } catch (error) {
        client = undefined;
        console.error(
          JSON.stringify({ level: 'warn', tool: name, error: String(error).slice(0, 300) }),
        );
        return {
          ok: false,
          code: 'UPSTREAM_UNAVAILABLE',
          message: 'The ordering service did not answer. Try again shortly.',
        };
      }
    },
    async close() {
      await (await client?.catch(() => undefined))?.close();
    },
  };
}
