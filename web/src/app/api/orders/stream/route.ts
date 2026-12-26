import type { Order } from '@twiggy/contracts';
import { handled, sessionToken } from '@/server/http';
import { orderingFor } from '@/server/ordering';

export const dynamic = 'force-dynamic';

const CHECK_MS = 2_000;
/** The browser reconnects by itself after this, which also re-checks the session. */
const LIFETIME_MS = 5 * 60_000;

/**
 * Live order tracking as Server-Sent Events: the latest orders are sent when they first load and
 * again whenever one of them changes.
 */
export const GET = handled(async (request) => {
  const token = await sessionToken(request);
  await orderingFor(token); // refuse a bad session before opening the stream
  const encoder = new TextEncoder();
  let timer: NodeJS.Timeout | undefined;
  let open = true;
  const stop = () => {
    open = false;
    clearTimeout(timer);
  };
  const stream = new ReadableStream({
    start(controller) {
      const until = Date.now() + LIFETIME_MS;
      let last = '';
      const end = () => {
        if (!open) return;
        stop();
        controller.close();
      };
      const tick = async () => {
        try {
          const ordering = await orderingFor(token);
          const { orders } = await ordering<{ orders: Order[] }>('/orders');
          const next = JSON.stringify({ orders: orders.slice(0, 5) });
          if (!open) return;
          controller.enqueue(encoder.encode(next === last ? ': waiting\n\n' : `data: ${next}\n\n`));
          last = next;
        } catch {
          return end();
        }
        if (Date.now() > until) return end();
        timer = setTimeout(tick, CHECK_MS);
      };
      request.signal.addEventListener('abort', end);
      void tick();
    },
    cancel: stop,
  });
  return new Response(stream, {
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' },
  });
});
