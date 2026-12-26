'use client';

import { ALLERGENS, CITIES, DIETS } from '@twiggy/contracts/vocabulary';
import { useId } from 'react';
import { CheckIcon, ChevronDownIcon, DietSymbol } from './icons';

export interface DietValues {
  diet: string;
  allergens: string[];
  city: string;
  budget: number | null;
}

const DIET_NAMES: Record<string, string> = {
  veg: 'Vegetarian',
  jain: 'Jain',
  eggetarian: 'Eggetarian',
  nonveg: 'Non-vegetarian',
};

export function DietFields({
  value,
  onChange,
}: {
  value: DietValues;
  onChange: (value: DietValues) => void;
}) {
  const id = useId();
  const dietId = `${id}-diet`;
  const cityId = `${id}-city`;
  const budgetId = `${id}-budget`;

  const set = (patch: Partial<DietValues>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={dietId}
            className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-ink"
          >
            <DietSymbol diet={value.diet} className="h-4 w-4 shrink-0" />
            <span>Diet</span>
          </label>
          <div className="relative">
            <select
              id={dietId}
              className="field-architect appearance-none pr-10 font-medium"
              value={value.diet}
              onChange={(e) => set({ diet: e.target.value })}
            >
              {DIETS.map((diet) => (
                <option key={diet} value={diet}>
                  {DIET_NAMES[diet]}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink" />
          </div>
        </div>

        <div>
          <label htmlFor={cityId} className="mb-1.5 block text-sm font-semibold text-ink">
            City
          </label>
          <div className="relative">
            <select
              id={cityId}
              className="field-architect appearance-none pr-10 font-medium"
              value={value.city}
              onChange={(e) => set({ city: e.target.value })}
            >
              {CITIES.map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink" />
          </div>
        </div>
      </div>

      <fieldset>
        <legend className="mb-2.5 text-sm font-semibold text-ink">Allergies</legend>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((allergen) => {
            const active = value.allergens.includes(allergen);
            return (
              <label
                key={allergen}
                className={`group relative inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3.5 py-2 text-sm font-medium transition select-none has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                  active
                    ? 'border-ink bg-ink text-alabaster'
                    : 'border-ink/22 bg-alabaster text-ink hover:border-ink hover:bg-stone'
                }`}
              >
                <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                  <input
                    type="checkbox"
                    className="peer h-4 w-4 cursor-pointer appearance-none rounded-[5px] border-2 border-ink/45 bg-alabaster transition checked:border-haldi checked:bg-haldi focus-visible:outline-none"
                    checked={active}
                    onChange={(e) =>
                      set({
                        allergens: e.target.checked
                          ? [...value.allergens, allergen]
                          : value.allergens.filter((a) => a !== allergen),
                      })
                    }
                  />
                  <CheckIcon className="pointer-events-none absolute h-3 w-3 text-ink opacity-0 transition peer-checked:opacity-100" />
                </span>
                <span className="capitalize">{allergen.replace('_', ' ')}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor={budgetId} className="mb-1.5 block text-sm font-semibold text-ink">
          Budget per order in ₹ (optional)
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-display text-lg font-bold text-ink"
          >
            ₹
          </span>
          <input
            id={budgetId}
            className="field-architect pl-9 font-medium tabular-nums"
            type="number"
            min={1}
            inputMode="numeric"
            placeholder="e.g. 400"
            value={value.budget ?? ''}
            onChange={(e) => set({ budget: e.target.value ? Number(e.target.value) : null })}
          />
        </div>
      </div>
    </div>
  );
}
