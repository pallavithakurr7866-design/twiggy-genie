'use client';

import type { Order } from '@twiggy/contracts';
import { motion } from 'motion/react';
import { useState } from 'react';
import { api } from './api';
import { DeliveryScooterArt } from './artwork';
import { AlertIcon } from './icons';

const STEPS = [
  ['PLACED', 'Placed'],
  ['ACCEPTED', 'Accepted'],
  ['PREPARING', 'Preparing'],
  ['OUT_FOR_DELIVERY', 'On the way'],
  ['DELIVERED', 'Delivered'],
] as const;

export function OrdersPanel({
  orders,
  onChange,
}: {
  orders: Order[];
  onChange: () => Promise<void>;
}) {
  const [error, setError] = useState('');
  if (orders.length === 0) return null;

  const cancel = async (orderId: string) => {
    setError('');
    try {
      await api('/api/orders', { order_id: orderId });
    } catch (failure) {
      setError((failure as Error).message);
    }
    await onChange();
  };

  const hasLive = orders.some(
    (order) => order.status !== 'DELIVERED' && order.status !== 'CANCELLED',
  );

  return (
    <section className="border-t-2 border-ink bg-stone p-4 sm:p-5" aria-label="Orders">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.02em] text-ink">Orders</h2>
        {hasLive && (
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-ink px-3 py-0.5 text-xs font-bold text-haldi">
            <span aria-hidden="true" className="animate-signal h-2 w-2 rounded-full bg-mirch" />
            Live
          </span>
        )}
      </div>

      <ul className="mt-4 space-y-3.5">
        {orders.map((order) => {
          const at = Math.max(
            0,
            STEPS.findIndex(([status]) => status === order.status),
          );
          const isLive = order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
          // Each of the 5 grid columns has its exact centre at 10%, 30%, 50%, 70%, 90%.
          const stationCenterPct = 10 + at * 20;

          return (
            <motion.li
              key={order.order_id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border-2 border-ink bg-alabaster p-4 text-sm"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display text-base font-extrabold text-ink">
                  {order.restaurant.name}
                </p>
                <span className="shrink-0 font-display text-lg font-extrabold text-ink tabular-nums">
                  ₹{order.total}
                </span>
              </div>

              <p className="mt-1 text-xs leading-relaxed font-medium text-ink-muted">
                {order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}
              </p>

              {order.status === 'CANCELLED' ? (
                <p className="mt-3 inline-flex items-center rounded-full border-2 border-mirch-deep bg-mirch-tint px-3 py-0.5 text-xs font-bold text-mirch-deep">
                  Cancelled
                </p>
              ) : (
                <div className="mt-4">
                  {/* Kinetic 5-Station City Delivery Route Track */}
                  <div className="relative pt-7">
                    {/* Gliding Illustrated Tiffin Delivery Scooter */}
                    <motion.div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 -ml-4"
                      initial={false}
                      animate={{ left: `${stationCenterPct}%` }}
                      transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                    >
                      <DeliveryScooterArt className="h-6 w-8" />
                    </motion.div>

                    {/* Base Rail + Animated Progress Fill */}
                    <div className="relative h-2.5 overflow-hidden rounded-full border border-ink/25 bg-stone">
                      <motion.div
                        className={`h-full rounded-full ${isLive ? 'bg-mirch' : 'bg-ink'}`}
                        initial={false}
                        animate={{ width: `${stationCenterPct}%` }}
                        transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                      />
                    </div>

                    {/* Five Discrete Station Nodes with micro stage labels */}
                    <ol className="mt-2 grid grid-cols-5 gap-1" aria-label="Progress">
                      {STEPS.map(([status, label], index) => {
                        const reached = index <= at;
                        const active = index === at && isLive;
                        return (
                          <li key={status} className="flex flex-col items-center gap-1 text-center">
                            <span
                              className={`h-2.5 w-2.5 rounded-full border-2 border-ink transition-colors ${
                                active
                                  ? 'animate-signal bg-haldi'
                                  : reached
                                    ? 'bg-ink'
                                    : 'bg-alabaster'
                              }`}
                            />
                            <span
                              className={`text-[10px] leading-tight font-semibold ${
                                active
                                  ? 'font-extrabold text-mirch-deep'
                                  : reached
                                    ? 'text-ink'
                                    : 'text-ink-muted'
                              }`}
                            >
                              {label === 'On the way' ? 'En route' : label}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-2 border-t border-ink/15 pt-2">
                    <p
                      aria-live="polite"
                      className={`font-display text-sm font-extrabold ${
                        isLive ? 'text-mirch-deep' : 'text-ink'
                      }`}
                    >
                      {STEPS[at]?.[1]}
                    </p>
                    <span className="text-xs font-semibold text-ink-muted tabular-nums">
                      Step {at + 1} of {STEPS.length}
                    </span>
                  </div>
                </div>
              )}

              {order.can_cancel && (
                <button
                  type="button"
                  className="btn-mirch-outline mt-3.5 w-full sm:w-auto"
                  onClick={() => cancel(order.order_id)}
                >
                  Cancel order
                </button>
              )}
            </motion.li>
          );
        })}
      </ul>

      {error && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-2xl border-2 border-mirch-deep bg-mirch-tint px-3.5 py-2.5 text-sm font-semibold text-mirch-deep"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </section>
  );
}
