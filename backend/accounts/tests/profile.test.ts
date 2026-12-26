import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/accounts/rules/credentials.js';
import { deliveryLocation, normaliseProfile } from '../src/accounts/rules/profile.js';

describe('profile input', () => {
  it('accepts the example from the brief', () => {
    expect(
      normaliseProfile({ diet: 'veg', allergens: ['peanuts'], city: 'Bangalore', budget: 300 }),
    ).toEqual({ diet: 'veg', allergens: ['peanut'], city: 'Bengaluru', budget: 300 });
  });
  it('refuses an allergen it cannot check instead of ignoring it', () => {
    expect(() =>
      normaliseProfile({ diet: 'veg', allergens: ['sesame'], city: 'Pune' }),
    ).toThrowError(/sesame/);
  });
  it('delivers to the city centre without an address', () => {
    expect(deliveryLocation('Pune', undefined).label).toBe('Pune city centre');
  });
});

describe('passwords', () => {
  it('verifies only the right password', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash).not.toContain('correct');
    expect(await verifyPassword('correct horse', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });
});
