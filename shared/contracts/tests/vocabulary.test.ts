import { describe, expect, it } from 'vitest';
import { normaliseAllergens, normaliseCity } from '../src/vocabulary.js';

describe('allergen words', () => {
  it('maps plurals and synonyms onto data tags', () => {
    expect(normaliseAllergens(['Peanuts', 'tree nuts', 'Milk'])).toEqual({
      known: ['dairy', 'peanut', 'tree_nut'],
      unknown: [],
    });
  });
  it('reads "nuts" strictly', () => {
    expect(normaliseAllergens(['nuts']).known).toEqual(['peanut', 'tree_nut']);
  });
  it('reports words the data cannot check', () => {
    expect(normaliseAllergens(['sesame', 'none'])).toEqual({ known: [], unknown: ['sesame'] });
  });
});

describe('city names', () => {
  it('accepts the spellings people use', () => {
    expect(normaliseCity('Bangalore')).toBe('Bengaluru');
    expect(normaliseCity(' new delhi ')).toBe('Delhi');
    expect(normaliseCity('Goa')).toBeUndefined();
  });
});
