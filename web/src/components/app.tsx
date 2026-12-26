'use client';

import type { Cart, Order, Profile } from '@twiggy/contracts';
import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, RequestFailed } from './api';
import { ApprovalsPanel } from './approvals-panel';
import { CityMonogram } from './artwork';
import { AuthForm } from './auth-form';
import { CartPanel } from './cart-panel';
import { Chat } from './chat';
import { DabbaMark, DietSymbol, SignOutIcon, SlidersIcon } from './icons';
import { orderNews } from './order-news';
import { OrdersPanel } from './orders-panel';
import { ProfileDialog } from './profile-dialog';

export interface Address {
  id: string;
  label: string;
  line: string;
  is_default: boolean;
}

export function App() {
  const [me, setMe] = useState<{ profile: Profile; addresses: Address[] } | null>();
  const [cart, setCart] = useState<Cart | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<'chat' | 'cart'>('chat');
  const [editing, setEditing] = useState(false);

  const loadMe = useCallback(async () => {
    try {
      setMe(await api('/api/me'));
    } catch (error) {
      if (error instanceof RequestFailed) setMe(null);
    }
  }, []);
  const loadCart = useCallback(async () => {
    setCart(await api<Cart>('/api/cart').catch(() => null));
  }, []);
  const loadOrders = useCallback(async () => {
    const data = await api<{ orders: Order[] }>('/api/orders').catch(() => null);
    if (data) setOrders(data.orders);
  }, []);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);
  const signedIn = !!me;
  useEffect(() => {
    if (!signedIn) return;
    void loadCart();
    void loadOrders();
  }, [signedIn, loadCart, loadOrders]);

  // Order updates are pushed by the server; each change is also announced in the chat.
  const [news, setNews] = useState<string[]>([]);
  const seen = useRef(new Map<string, Order['status']>());
  useEffect(() => {
    if (!signedIn) return;
    const stream = new EventSource('/api/orders/stream');
    stream.onmessage = (event) => {
      const { orders: latest } = JSON.parse(event.data) as { orders: Order[] };
      setOrders(latest);
      const fresh = orderNews(seen.current, latest);
      if (fresh.length > 0) setNews((all) => [...all, ...fresh]);
    };
    return () => stream.close();
  }, [signedIn]);

  if (me === undefined) {
    return (
      <div className="grid min-h-dvh place-items-center bg-haldi p-8 text-ink">
        <div className="flex flex-col items-center gap-4 text-center">
          <DabbaMark className="animate-signal h-14 w-14" />
          <p className="font-display text-xl font-extrabold tracking-[-0.02em]">
            Setting your table…
          </p>
        </div>
      </div>
    );
  }
  if (me === null) return <AuthForm onDone={loadMe} />;

  const signOut = async () => {
    await api('/api/auth/logout', {});
    setMe(null);
    setCart(null);
    setOrders([]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-alabaster text-ink">
        {/* Saturated Haldi Architectural Masthead */}
        <header className="shrink-0 border-b-2 border-ink bg-haldi px-3 py-2 sm:px-5 sm:py-2.5 lg:px-7">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
            <div className="flex shrink-0 items-center gap-2">
              <DabbaMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
              <h1 className="whitespace-nowrap font-display text-base font-extrabold tracking-[-0.03em] text-ink sm:text-2xl">
                Twiggy Genie
              </h1>
            </div>

            {/* Active Guardrail Signal Bar */}
            <div className="order-last flex min-h-9 w-full items-center gap-2 rounded-xl border-2 border-ink bg-alabaster px-2.5 py-1 text-xs font-bold text-ink sm:order-none sm:ml-auto sm:min-h-10 sm:w-auto sm:gap-2.5 sm:px-3 sm:py-1.5 sm:text-sm">
              <DietSymbol diet={me.profile.diet} className="h-4 w-4 shrink-0" />
              <span className="capitalize">{me.profile.diet}</span>
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-mirch" />
              <CityMonogram city={me.profile.city} className="h-4 w-4 shrink-0 text-ink" />
              <span className="truncate">{me.profile.city}</span>
              {me.profile.budget ? (
                <>
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-mirch" />
                  <span className="shrink-0 tabular-nums">₹{me.profile.budget} cap</span>
                </>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                className="btn-outline-ink px-2.5 text-xs sm:px-4 sm:text-sm"
                onClick={() => setEditing(true)}
              >
                <SlidersIcon className="h-4 w-4 shrink-0" />
                <span>Profile</span>
              </button>
              <button
                type="button"
                className="btn-ghost-ink border-ink/25 bg-haldi-pale/50 px-2.5 text-xs sm:px-3.5 sm:text-sm"
                onClick={signOut}
              >
                <SignOutIcon className="h-4 w-4 shrink-0" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Architectural Two-Mode Switcher */}
        <nav
          className="grid shrink-0 grid-cols-2 border-b-2 border-ink bg-stone md:hidden"
          aria-label="View"
        >
          {(['chat', 'cart'] as const).map((name, idx) => (
            <button
              type="button"
              key={name}
              className={`min-h-11 cursor-pointer px-2.5 text-xs font-bold transition sm:text-sm ${
                idx === 1 ? 'border-l-2 border-ink' : ''
              } ${tab === name ? 'bg-ink text-haldi' : 'bg-stone text-ink hover:bg-stone-deep'}`}
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
            >
              {name === 'chat'
                ? 'Chat'
                : `Cart and orders${cart?.total ? ` · ₹${cart.total}` : ''}`}
            </button>
          ))}
        </nav>

        {/* Main Edge-to-Edge Studio Split */}
        <main className="mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_24rem] lg:grid-cols-[minmax(0,1fr)_26.5rem]">
          <div
            className={`min-h-0 min-w-0 w-full overflow-hidden ${tab === 'chat' ? '' : 'hidden'} md:block`}
          >
            <Chat
              news={news}
              onCart={setCart}
              onOrder={() => void loadOrders()}
              onIdle={loadCart}
            />
          </div>
          <aside
            className={`min-h-0 min-w-0 w-full overflow-y-auto bg-stone md:border-l-2 md:border-ink ${
              tab === 'cart' ? '' : 'hidden'
            } md:block`}
          >
            <ApprovalsPanel
              onPlaced={async () => {
                await loadOrders();
                await loadCart();
              }}
            />
            <CartPanel cart={cart} onChange={setCart} />
            <div className="border-t-2 border-ink/15 bg-stone px-4 py-3 sm:px-5">
              <button
                type="button"
                className="btn-outline-ink w-full"
                onClick={async () => {
                  const group = await api<{ code: string }>('/api/groups', { action: 'create' });
                  window.location.assign(`/group/${group.code}`);
                }}
              >
                Start a group order
              </button>
            </div>
            <OrdersPanel orders={orders} onChange={loadOrders} />
          </aside>
        </main>

        {editing && (
          <ProfileDialog
            profile={me.profile}
            addresses={me.addresses}
            onClose={() => setEditing(false)}
            onSaved={async () => {
              await loadMe();
              await loadCart();
            }}
          />
        )}
      </div>
    </MotionConfig>
  );
}
