import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { requireServiceToken, serviceToken, signAssertion, verifyAssertion } from '../src/auth.js';

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const user = {
  sub: '3b0d1b6a-8d4a-4a4f-9a37-0b8f2b7b9c11',
  diet: 'veg' as const,
  allergens: ['peanut' as const],
  city: 'Pune' as const,
  budget: 500,
  profile_version: 1,
  location: { lat: 18.5, lng: 73.8, label: 'Pune city centre' },
};

describe('user assertions', () => {
  it('round-trips a signed profile', () => {
    expect(verifyAssertion(signAssertion(user, privateKey), publicKey)).toMatchObject(user);
  });
  it('rejects an edited profile', () => {
    const [payload, signature] = signAssertion(user, privateKey).split('.');
    const edited = Buffer.from(
      Buffer.from(payload!, 'base64url').toString().replace('"peanut"', ''),
    ).toString('base64url');
    expect(() => verifyAssertion(`${edited}.${signature}`, publicKey)).toThrow();
  });
});

describe('service tokens', () => {
  const secret = 'x'.repeat(40);
  it('accepts its own and refuses another secret', () => {
    expect(() => requireServiceToken(serviceToken(secret), secret)).not.toThrow();
    expect(() => requireServiceToken(serviceToken('y'.repeat(40)), secret)).toThrow();
    expect(() => requireServiceToken(undefined, secret)).toThrow();
  });
});
