import { configuredModels } from '@/agent/providers';
import { runTurn } from '@/agent/turn';
import { type AgentEvent, emptyState } from '@/agent/types';
import { weatherIn } from '@/agent/weather';
import { ApiError, handled, profileFor, readJson, sessionToken } from '@/server/http';
import { mcpCommerce } from '@/server/mcp';
import { loadState, recordTurn, saveState } from '@/server/store';

export const maxDuration = 60;

/** One turn at a time per user, so two tabs cannot answer the same question. */
const busy = new Set<string>();
const recent = new Map<string, number[]>();

function limit(userId: string) {
  const now = Date.now();
  const times = (recent.get(userId) ?? []).filter((t) => now - t < 60_000);
  if (times.length >= 20)
    throw new ApiError(429, 'RATE_LIMITED', 'Slow down a little and try again in a minute.');
  recent.set(userId, [...times, now]);
}

export const GET = handled(async (request) => {
  const profile = await profileFor(request, await sessionToken(request));
  const state = await loadState(profile.id);
  return Response.json({
    messages: state.messages,
    pending: state.pending?.kind ?? null,
    configured: configuredModels().length > 0,
  });
});

export const DELETE = handled(async (request) => {
  const profile = await profileFor(request, await sessionToken(request));
  const { orderIds, favourites } = await loadState(profile.id);
  await saveState(profile.id, { ...emptyState(), orderIds, favourites });
  return new Response(null, { status: 204 });
});

export const POST = handled(async (request) => {
  const token = await sessionToken(request);
  const { message } = await readJson(request);
  if (typeof message !== 'string' || !message.trim() || message.length > 1000)
    throw new ApiError(400, 'VALIDATION_FAILED', 'Write a message of up to 1000 characters.');
  const profile = await profileFor(request, token);
  limit(profile.id);
  if (busy.has(profile.id))
    throw new ApiError(409, 'RATE_LIMITED', 'I am still answering your last message.');
  busy.add(profile.id);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const send = (event: AgentEvent) => {
        // The turn finishes even if the browser leaves, so the saved state stays true.
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          open = false;
        }
      };
      const commerce = mcpCommerce(token);
      try {
        const state = await loadState(profile.id);
        let usage: Extract<AgentEvent, { type: 'done' }>['usage'] | undefined;
        await runTurn(
          {
            commerce,
            profile,
            state,
            weather: await weatherIn(profile.city),
            emit: (event) => {
              if (event.type === 'done') usage = event.usage;
              send(event);
            },
          },
          configuredModels(),
          message.trim(),
        );
        await saveState(profile.id, state);
        if (usage) await recordTurn(profile.id, usage);
      } catch (error) {
        console.error(JSON.stringify({ level: 'error', error: String(error).slice(0, 500) }));
        send({ type: 'text', delta: 'Something went wrong. Please try again.' });
      } finally {
        busy.delete(profile.id);
        await commerce.close();
        if (open) controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' },
  });
});
