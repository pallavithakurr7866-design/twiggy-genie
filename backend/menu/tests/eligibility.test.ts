import { describe, expect, it } from 'vitest';
import { dishBlocks, venueBlocks, withinHours } from '../src/eligibility/rules/eligibility.js';
import { etaMinutes } from '../src/menu/rules/eta.js';
import { matchesQuery } from '../src/menu/rules/match.js';

const dish = (veg_type: 'veg' | 'egg' | 'nonveg', jain = false, allergens: string[] = []) => ({
  name: 'Test',
  veg_type,
  jain_friendly: jain,
  allergens,
});
const codes = (...args: Parameters<typeof dishBlocks>) => dishBlocks(...args).map((r) => r.code);

describe('diet', () => {
  const none = { allergens: [] as const };
  it.each([
    ['veg', 'veg', false, true],
    ['veg', 'egg', false, false],
    ['veg', 'nonveg', false, false],
    ['jain', 'veg', true, true],
    ['jain', 'veg', false, false],
    ['eggetarian', 'egg', false, true],
    ['eggetarian', 'nonveg', false, false],
    ['nonveg', 'nonveg', false, true],
  ] as const)('%s diet, %s dish (jain friendly %s): allowed %s', (diet, veg, jain, allowed) => {
    expect(codes(dish(veg, jain), { diet, ...none }).length === 0).toBe(allowed);
  });
});

describe('allergens', () => {
  it('blocks a shared allergen', () => {
    expect(codes(dish('veg', false, ['peanut']), { diet: 'veg', allergens: ['peanut'] })).toEqual([
      'ALLERGEN_CONFLICT',
    ]);
  });
  it('treats an untagged egg dish as containing egg', () => {
    expect(codes(dish('egg'), { diet: 'eggetarian', allergens: ['egg'] })).toEqual([
      'ALLERGEN_CONFLICT',
    ]);
  });
});

describe('restaurant', () => {
  const place = { name: 'P', city: 'Pune', is_open: false, open_hours: '10:00-23:00' };
  it('refuses closed and out-of-city', () => {
    expect(venueBlocks(place, { city: 'Delhi' }, false).map((r) => r.code)).toEqual([
      'RESTAURANT_CLOSED',
      'OUT_OF_CITY',
    ]);
  });
  it('reads hours that run past midnight in India time', () => {
    // 19:00 UTC is 00:30 in India.
    expect(withinHours('18:00-02:00', new Date('2026-01-01T19:00:00Z'))).toBe(true);
    expect(withinHours('10:00-23:00', new Date('2026-01-01T19:00:00Z'))).toBe(false);
  });
});

describe('delivery estimate and search words', () => {
  it('adds travel to preparation time', () => {
    const here = { lat: 12.9716, lng: 77.5946 };
    expect(etaMinutes(10, here, here)).toBe(10);
    expect(etaMinutes(10, here, { lat: 13.0616, lng: 77.5946 })).toBe(35);
  });
  it('needs every word, allowing plurals and keeping numbers exact', () => {
    expect(matchesQuery('masala dosas', 'Mysore Masala Dosa')).toBe(true);
    expect(matchesQuery('paneer biryani', 'Veg Biryani')).toBe(false);
    expect(matchesQuery('Spice House 7', 'Spice House 17')).toBe(false);
  });
});
