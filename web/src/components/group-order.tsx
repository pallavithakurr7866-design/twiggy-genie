'use client';

import type { DishView } from '@twiggy/contracts';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { api, RequestFailed } from './api';

interface Group {
  code: string;
  city: string;
  host: boolean;
  restaurant: { id: string; name: string } | null;
  items: {
    dish_id: string;
    name: string;
    quantity: number;
    line_total: number;
    member: string;
    mine: boolean;
    problems: string[];
  }[];
  total: number;
  eta_minutes: number | null;
  placed: boolean;
}
interface Place {
  restaurant_id: string;
  name: string;
  dishes: DishView[];
}
interface Loaded {
  group: Group;
  menu?: { restaurant: { name: string }; dishes: DishView[] } | null;
  search?: { restaurants: Place[] } | null;
}
interface Review {
  confirmation_id: string;
  total: number;
  delivery_address: string;
  over_budget: boolean;
  requires_high_value_approval: boolean;
}

export function GroupOrder({ code }: { code: string }) {
  const [data, setData] = useState<Loaded>();
  const [query, setQuery] = useState('');
  const [asked, setAsked] = useState('');
  const [review, setReview] = useState<Review>();
  const [again, setAgain] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  const load = useCallback(async () => {
    try {
      const q = asked ? `&q=${encodeURIComponent(asked)}` : '';
      setData(await api<Loaded>(`/api/groups?code=${code}${q}`));
    } catch (failure) {
      if (failure instanceof RequestFailed && failure.status === 401) setSignedOut(true);
      else setError((failure as Error).message);
    }
  }, [code, asked]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  const act = async (body: Record<string, unknown>) => {
    setError('');
    try {
      return await api<unknown>('/api/groups', { code, ...body });
    } catch (failure) {
      if (failure instanceof RequestFailed && failure.code === 'HIGH_VALUE_APPROVAL_REQUIRED')
        setAgain(true);
      setError((failure as Error).message);
      return undefined;
    } finally {
      await load();
    }
  };

  const set = async (dishId: string, quantity: number) => {
    setReview(undefined);
    setAgain(false);
    await act({ action: 'set', dish_id: dishId, quantity });
  };

  if (signedOut)
    return (
      <main className="grid min-h-dvh place-items-center bg-haldi p-6 text-center text-ink">
        <p className="max-w-sm font-display text-2xl font-extrabold">
          <a className="underline" href="/">
            Sign in
          </a>
          , then open this invitation link again.
        </p>
      </main>
    );

  const group = data?.group;
  const mine = (dishId: string) =>
    group?.items.find((item) => item.mine && item.dish_id === dishId)?.quantity ?? 0;
  const places: Place[] = data?.menu
    ? [{ restaurant_id: '', name: data.menu.restaurant.name, dishes: data.menu.dishes }]
    : (data?.search?.restaurants.slice(0, 6) ?? []);

  return (
    <main className="min-h-dvh bg-alabaster text-ink">
      <header className="border-b-2 border-ink bg-haldi px-4 py-4">
        <div className="mx-auto max-w-3xl">
          <a href="/" className="text-sm font-bold underline">
            Twiggy Genie
          </a>
          <h1 className="font-display text-3xl font-extrabold">Group order</h1>
          <p className="text-sm font-semibold">
            Everyone adds their own dishes, checked against their own diet and allergies. The person
            who started it pays.
          </p>
          <button
            type="button"
            className="btn-outline-ink mt-3"
            onClick={() =>
              navigator.clipboard.writeText(window.location.href).then(() => setCopied(true))
            }
          >
            {copied ? 'Link copied' : 'Copy invitation link'}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-6 p-4">
        {error && (
          <p
            role="alert"
            className="rounded-2xl border-2 border-mirch-deep bg-mirch-tint p-3 text-sm font-bold text-mirch-deep"
          >
            {error}
          </p>
        )}

        <section aria-label="Group cart" className="rounded-2xl border-2 border-ink bg-stone p-4">
          <h2 className="font-display text-xl font-extrabold">
            {group?.restaurant?.name ?? 'Nobody has added a dish yet'}
          </h2>
          <ul className="mt-2 divide-y-2 divide-ink/15">
            {group?.items.map((item) => (
              <li key={`${item.member}-${item.dish_id}`} className="py-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-bold">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="tabular-nums">₹{item.line_total}</span>
                </div>
                <p className="text-xs text-ink-muted">for {item.mine ? 'you' : item.member}</p>
                {item.problems.map((problem) => (
                  <p key={problem} className="text-xs font-bold text-mirch-deep">
                    {problem}
                  </p>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-2 flex justify-between border-t-2 border-ink pt-2 font-display text-lg font-extrabold">
            <span>Total</span>
            <span className="tabular-nums">₹{group?.total ?? 0}</span>
          </p>

          {group?.placed && <p className="mt-2 font-bold">This order has been placed.</p>}

          {group?.host && !group.placed && group.items.length > 0 && !review && (
            <button
              type="button"
              className="btn-ink mt-3 w-full"
              onClick={async () => setReview((await act({ action: 'preview' })) as Review)}
            >
              Review order
            </button>
          )}

          {review && !group?.placed && (
            <div className="mt-3 rounded-2xl border-2 border-ink bg-haldi p-3">
              <p className="font-bold">
                ₹{review.total}, cash on delivery, to {review.delivery_address}.
              </p>
              {review.over_budget && <p className="text-sm">This is above your usual budget.</p>}
              {again && <p className="text-sm font-bold">Above ₹2,000: approve once more.</p>}
              <button
                type="button"
                className="btn-ink mt-2 w-full"
                onClick={() =>
                  act({
                    action: 'place',
                    confirmation_id: review.confirmation_id,
                    approve_high_value: again,
                  })
                }
              >
                {again ? `Approve ₹${review.total}` : 'Place group order'}
              </button>
            </div>
          )}
        </section>

        {!group?.placed && (
          <section aria-label="Menu" className="space-y-4">
            {!data?.menu && (
              <form
                className="flex gap-2"
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  setAsked(query.trim());
                }}
              >
                <input
                  className="field-architect min-w-0 flex-1"
                  aria-label="Search dishes"
                  placeholder="Dish, cuisine or restaurant"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button type="submit" className="btn-ink">
                  Search
                </button>
              </form>
            )}
            {places.map((place) => (
              <div key={place.restaurant_id || place.name}>
                <h3 className="font-display text-lg font-extrabold">{place.name}</h3>
                <ul className="mt-1 divide-y divide-ink/15">
                  {place.dishes.map((dish) => (
                    <li key={dish.dish_id} className="flex items-center gap-2 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        <b>{dish.name}</b> <span className="tabular-nums">₹{dish.price}</span>
                      </span>
                      {mine(dish.dish_id) > 0 && (
                        <button
                          type="button"
                          className="btn-outline-ink h-11 w-11 p-0"
                          aria-label={`One less ${dish.name}`}
                          onClick={() => set(dish.dish_id, mine(dish.dish_id) - 1)}
                        >
                          −
                        </button>
                      )}
                      <span className="w-5 text-center tabular-nums">{mine(dish.dish_id)}</span>
                      <button
                        type="button"
                        className="btn-ink h-11 w-11 p-0"
                        aria-label={`One more ${dish.name}`}
                        onClick={() => set(dish.dish_id, mine(dish.dish_id) + 1)}
                      >
                        +
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
