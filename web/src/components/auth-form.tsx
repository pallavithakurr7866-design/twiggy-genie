'use client';

import { CITIES } from '@twiggy/contracts/vocabulary';
import { type FormEvent, useId, useState } from 'react';
import { api } from './api';
import { CityMonogram } from './artwork';
import { DietFields, type DietValues } from './diet-fields';
import { AlertIcon, SendIcon, ShieldCheckIcon } from './icons';
import { LandingStory } from './landing-story';

export function AuthForm({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [account, setAccount] = useState({ name: '', email: '', password: '' });
  const [diet, setDiet] = useState<DietValues>({
    diet: 'veg',
    allergens: [],
    city: 'Bengaluru',
    budget: null,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const formId = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { email, password, name } = account;
      await api(
        `/api/auth/${mode}`,
        mode === 'login' ? { email, password } : { email, password, name, ...diet },
      );
      onDone();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const text = (
    key: keyof typeof account,
    label: string,
    type: string,
    placeholder: string,
    autoComplete: string,
    min?: number,
  ) => {
    const inputId = `${formId}-${key}`;
    return (
      <div>
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}
        </label>
        <input
          id={inputId}
          className="field-architect"
          type={type}
          required
          minLength={min}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={account[key]}
          onChange={(e) => setAccount({ ...account, [key]: e.target.value })}
        />
      </div>
    );
  };

  return (
    <LandingStory onJumpToAuth={(targetMode) => setMode(targetMode)}>
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Full-Bleed Haldi Manifesto Wing */}
        <div className="flex flex-col justify-between gap-8 border-b-2 border-ink bg-haldi px-5 py-12 sm:px-10 sm:py-16 lg:col-span-5 lg:border-r-2 lg:border-b-0 lg:px-12 lg:py-20">
          <div className="mx-auto w-full max-w-md space-y-5 lg:mx-0">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-ink">
              <ShieldCheckIcon className="h-4 w-4 text-mirch-deep" />
              <span>{mode === 'signup' ? 'Ready to eat' : 'Returning diner'}</span>
            </span>
            <h2 className="font-display text-[clamp(2.35rem,4.6vw,3.9rem)] leading-[0.94] font-extrabold tracking-[-0.04em] text-ink">
              {mode === 'signup' ? 'Set your table once.' : 'Welcome back to Genie.'}
            </h2>
            <p className="text-base leading-relaxed font-medium text-ink/90 sm:text-lg">
              {mode === 'signup'
                ? 'Save your diet, allergies, city, and optional rupee budget here. You can change them any time in your profile.'
                : 'Sign in with your email and password to pick up your chat, cart, and live orders.'}
            </p>

            <ol className="space-y-2.5 border-t-2 border-ink/25 pt-5 text-sm font-bold text-ink">
              <li className="flex items-baseline gap-3">
                <span className="font-display text-mirch-deep tabular-nums">01</span>
                <span>Save your diet, allergies, and rupee limit</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="font-display text-mirch-deep tabular-nums">02</span>
                <span>Ask in English, Hinglish, or हिंदी</span>
              </li>
              <li className="flex items-baseline gap-3">
                <span className="font-display text-mirch-deep tabular-nums">03</span>
                <span>Approve before anything is placed</span>
              </li>
            </ol>
          </div>

          <div className="mx-auto w-full max-w-md space-y-4 border-t-2 border-ink/25 pt-6 lg:mx-0">
            <p className="text-xs font-bold text-ink">Available across six cities</p>
            <ul className="grid grid-cols-2 gap-3 text-sm font-bold text-ink">
              {CITIES.map((city) => (
                <li key={city} className="flex items-center gap-2.5">
                  <CityMonogram city={city} className="h-5 w-5 shrink-0 text-ink" />
                  <span>{city}</span>
                </li>
              ))}
            </ul>
            <p className="pt-2 text-xs font-bold text-ink/80">
              English, Hinglish, or हिंदी · Prices in ₹ · Cash on delivery
            </p>
          </div>
        </div>

        {/* Right Full-Bleed Alabaster Form Studio */}
        <div className="bg-alabaster px-5 py-12 sm:px-10 sm:py-16 lg:col-span-7 lg:px-14 lg:py-20">
          <form className="mx-auto max-w-xl space-y-5 lg:mx-0" onSubmit={submit}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {mode === 'signup' && (
                <div className="sm:col-span-2">
                  {text('name', 'Name', 'text', 'Meera Rao', 'name')}
                </div>
              )}
              <div className={mode === 'signup' ? '' : 'sm:col-span-2'}>
                {text('email', 'Email', 'email', 'meera@example.com', 'email')}
              </div>
              <div className={mode === 'signup' ? '' : 'sm:col-span-2'}>
                {text(
                  'password',
                  'Password (8 or more characters)',
                  'password',
                  'At least 8 characters',
                  mode === 'signup' ? 'new-password' : 'current-password',
                  8,
                )}
              </div>
            </div>

            {mode === 'signup' && (
              <div className="border-t-2 border-ink/15 pt-5">
                <p className="mb-3.5 text-xs font-bold text-mirch-deep">
                  Your guardrails — enforced on every suggestion
                </p>
                <DietFields value={diet} onChange={setDiet} />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border-2 border-mirch-deep bg-mirch-tint px-4 py-3 text-sm font-semibold text-mirch-deep"
              >
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <button type="submit" className="btn-ink flex-1 py-3.5 text-base" disabled={busy}>
                <span>{mode === 'signup' ? 'Create account' : 'Sign in'}</span>
                <SendIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="btn-ghost-ink underline decoration-ink/45 decoration-2 underline-offset-4 hover:decoration-ink sm:shrink-0"
                onClick={() => {
                  setError('');
                  setMode(mode === 'signup' ? 'login' : 'signup');
                }}
              >
                {mode === 'signup' ? 'I already have an account' : 'Create a new account'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </LandingStory>
  );
}
