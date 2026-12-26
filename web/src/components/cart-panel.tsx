'use client';

import type { Cart } from '@twiggy/contracts';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { api, RequestFailed } from './api';
import { EmptyTiffinArt } from './artwork';
import { AlertIcon, ClockIcon, MapPinIcon, MinusIcon, PlusIcon } from './icons';

export function CartPanel({ cart, onChange }: { cart: Cart | null; onChange: (c: Cart) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setQuantity = async (dishId: string, quantity: number, allow = false) => {
    setBusy(true);
    setError('');
    try {
      onChange(
        await api<Cart>('/api/cart', { dish_id: dishId, quantity, allow_over_budget: allow }),
      );
    } catch (failure) {
      const { code, message } = failure as RequestFailed;
      if (code === 'BUDGET_EXCEEDED') {
        const total = /₹(\d+)/.exec(message)?.[1];
        if (window.confirm(`This takes the total to ₹${total}, over your budget. Continue?`))
          return setQuantity(dishId, quantity, true);
      } else setError(message);
    } finally {
      setBusy(false);
    }
  };

  const count = cart ? cart.items.reduce((sum, item) => sum + item.quantity, 0) : 0;

  return (
    <section className="bg-stone p-4 sm:p-5" aria-label="Cart">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.02em] text-ink">Cart</h2>
        {count > 0 && (
          <span className="rounded-full border-2 border-ink bg-haldi px-3 py-0.5 text-xs font-bold text-ink tabular-nums">
            {count} {count === 1 ? 'dish' : 'dishes'}
          </span>
        )}
      </div>

      {!cart || cart.items.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border-2 border-dashed border-ink/25 bg-alabaster px-5 py-7 text-center">
          <EmptyTiffinArt className="h-16 w-20" />
          <p className="mt-3 font-display text-base font-bold text-ink">Your tiffin is empty</p>
          <p className="mt-1 text-sm text-ink-muted">Nothing yet. Ask Genie for something.</p>
          <p className="mt-4 border-t border-ink/15 pt-3 text-xs font-semibold text-ink-muted">
            Prices in ₹ · Cash on delivery · Approved by you
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3.5">
          {cart.restaurant?.name && (
            <div className="flex items-center gap-2 text-sm font-bold text-mirch-deep">
              <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-mirch" />
              <span className="truncate">{cart.restaurant.name}</span>
            </div>
          )}

          {/* Stacked Tiffin Dish Tiers */}
          <ul className="overflow-hidden rounded-2xl border-2 border-ink bg-alabaster divide-y-2 divide-ink/15">
            <AnimatePresence initial={false}>
              {cart.items.map((item) => (
                <motion.li
                  key={item.dish_id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="flex items-center justify-between gap-3 px-3.5 py-3"
                >
                  <div className="min-w-0 text-sm">
                    <p className="font-display text-[0.95rem] font-bold text-ink">{item.name}</p>
                    <p className="mt-0.5 text-sm font-semibold text-ink-muted tabular-nums">
                      ₹{item.line_total}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      className="btn-outline-ink h-11 w-11 p-0"
                      disabled={busy}
                      aria-label={`One less ${item.name}`}
                      onClick={() => setQuantity(item.dish_id, item.quantity - 1)}
                    >
                      <MinusIcon className="h-4 w-4" />
                    </button>
                    <motion.span
                      key={item.quantity}
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                      className="w-6 text-center font-display text-base font-extrabold text-ink tabular-nums"
                    >
                      {item.quantity}
                    </motion.span>
                    <button
                      type="button"
                      className="btn-outline-ink h-11 w-11 p-0"
                      disabled={busy}
                      aria-label={`One more ${item.name}`}
                      onClick={() => setQuantity(item.dish_id, item.quantity + 1)}
                    >
                      <PlusIcon className="h-4 w-4" />
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {/* Saturated Haldi Total Band */}
          <div className="flex items-baseline justify-between gap-2 rounded-2xl border-2 border-ink bg-haldi px-4 py-3">
            <span className="text-sm font-bold text-ink">Total · Cash on delivery</span>
            <motion.span
              key={cart.total}
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              className="font-display text-2xl font-extrabold text-ink tabular-nums"
            >
              ₹{cart.total}
            </motion.span>
          </div>

          <div className="space-y-1.5 rounded-2xl border border-ink/18 bg-alabaster px-3.5 py-3 text-xs font-medium text-ink-muted">
            <p className="flex items-start gap-2 leading-relaxed text-ink">
              <ClockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mirch-deep" />
              <span>
                About {cart.eta_minutes} min to {cart.delivery_address}. Cash on delivery.
              </span>
            </p>
            <p className="flex items-center gap-2">
              <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-ink" />
              <span>Tell Genie when you are ready to review &amp; place.</span>
            </p>
          </div>
        </div>
      )}

      {cart?.problems.map((problem) => (
        <p
          key={problem}
          className="mt-3 flex items-start gap-2 rounded-2xl border-2 border-mirch-deep bg-mirch-tint px-3.5 py-2.5 text-sm font-semibold text-mirch-deep"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{problem}</span>
        </p>
      ))}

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
