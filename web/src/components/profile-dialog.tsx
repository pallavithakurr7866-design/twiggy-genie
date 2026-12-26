'use client';

import type { Profile } from '@twiggy/contracts';
import { motion } from 'motion/react';
import { type FormEvent, useState } from 'react';
import { api } from './api';
import type { Address } from './app';
import { AssistantConnect } from './assistant-connect';
import { DietFields, type DietValues } from './diet-fields';
import { AlertIcon, MapPinIcon, ShieldCheckIcon } from './icons';

export function ProfileDialog({
  profile,
  addresses,
  onClose,
  onSaved,
}: {
  profile: Profile;
  addresses: Address[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [diet, setDiet] = useState<DietValues>({
    diet: profile.diet,
    allergens: profile.allergens,
    city: profile.city,
    budget: profile.budget,
  });
  const [label, setLabel] = useState('Home');
  const [line, setLine] = useState('');
  const [error, setError] = useState('');

  const run = async (work: () => Promise<unknown>) => {
    setError('');
    try {
      await work();
      await onSaved();
    } catch (failure) {
      setError((failure as Error).message);
    }
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await api('/api/me', { name: profile.name, ...diet }, 'PUT');
      onClose();
    });
  };

  // The map position comes from the device, only when the user presses the button.
  const addHere = () =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        void run(async () => {
          await api('/api/addresses', {
            action: 'add',
            label,
            line,
            lat: coords.latitude,
            lng: coords.longitude,
          });
          setLine('');
        }),
      () => setError('Allow location to save an address with its position.'),
    );

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-ink/75 p-3 sm:p-5">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Profile"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[1.75rem] border-2 border-ink bg-alabaster text-ink"
      >
        {/* Saturated Haldi Dialog Header Band */}
        <div className="border-b-2 border-ink bg-haldi px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheckIcon className="h-5 w-5 shrink-0 text-mirch-deep" />
            <h2 className="font-display text-xl font-extrabold tracking-[-0.02em] text-ink sm:text-2xl">
              Your profile
            </h2>
          </div>
          <p className="mt-0.5 text-sm font-medium text-ink/90">
            {profile.name ? `${profile.name} · ` : ''}
            Guardrails saved here apply to every search and cart.
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <form className="space-y-4" onSubmit={save}>
            <DietFields value={diet} onChange={setDiet} />

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button type="submit" className="btn-ink flex-1">
                Save
              </button>
              <button type="button" className="btn-outline-ink" onClick={onClose}>
                Close
              </button>
            </div>
          </form>

          <div className="mt-5 border-t-2 border-ink/18 pt-4">
            <div className="flex items-center gap-2">
              <MapPinIcon className="h-4 w-4 text-mirch-deep" />
              <h3 className="font-display text-lg font-extrabold text-ink">Addresses</h3>
            </div>
            <p className="mt-1 text-xs font-medium text-ink-muted">
              Without one, delivery is to the city centre.
            </p>

            {addresses.length > 0 && (
              <ul className="my-3.5 space-y-2 text-sm">
                {addresses.map((address) => (
                  <li
                    key={address.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-ink/18 bg-stone px-3.5 py-2.5"
                  >
                    <span className="min-w-0 flex-1 text-ink">
                      <b className="font-bold text-ink">{address.label}</b>{' '}
                      <span className="text-ink-muted">{address.line}</span>
                      {address.is_default && (
                        <em className="ml-2 not-italic rounded-full bg-haldi px-2 py-0.5 text-xs font-bold text-ink">
                          default
                        </em>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      {!address.is_default && (
                        <button
                          type="button"
                          className="btn-ghost-ink px-3 text-ink"
                          onClick={() =>
                            run(() => api('/api/addresses', { action: 'default', id: address.id }))
                          }
                        >
                          Use
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-ghost-ink px-3 text-mirch-deep hover:bg-mirch-tint"
                        onClick={() =>
                          run(() => api('/api/addresses', { action: 'remove', id: address.id }))
                        }
                      >
                        Remove
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3.5 space-y-2.5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  className="field-architect sm:max-w-28"
                  aria-label="Address label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
                <input
                  className="field-architect min-w-0 flex-1"
                  aria-label="Address"
                  placeholder="Flat, street, area"
                  value={line}
                  onChange={(e) => setLine(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn-outline-ink w-full sm:w-auto"
                disabled={!line.trim()}
                onClick={addHere}
              >
                <MapPinIcon className="h-4 w-4 text-mirch-deep" />
                <span>Save with my location</span>
              </button>
            </div>
          </div>

          <AssistantConnect />

          {error && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-2xl border-2 border-mirch-deep bg-mirch-tint px-3.5 py-2.5 text-sm font-semibold text-mirch-deep"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
