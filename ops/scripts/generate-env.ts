/** Writes .env with fresh secrets. Keeps every value that is already there. */
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const path = new URL('../../.env', import.meta.url);
const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
const has = (name: string) => new RegExp(`^${name}=`, 'm').test(current);

const secret = () => randomBytes(32).toString('base64url');
const pair = generateKeyPairSync('ed25519', {
  privateKeyEncoding: { type: 'pkcs8', format: 'der' },
  publicKeyEncoding: { type: 'spki', format: 'der' },
});
// The two halves of a key pair must be written together.
if (has('ASSERTION_PRIVATE_KEY') !== has('ASSERTION_PUBLIC_KEY'))
  throw new Error('.env has only one half of the assertion key pair. Remove it and run again.');

const wanted: Record<string, string> = {
  SITE_ADDRESS: ':80',
  HTTP_PORT: '8080',
  HTTPS_PORT: '8443',
  POSTGRES_PASSWORD: secret(),
  IDENTITY_DB_PASSWORD: secret(),
  CATALOG_DB_PASSWORD: secret(),
  ORDERING_DB_PASSWORD: secret(),
  GENIE_DB_PASSWORD: secret(),
  INTERNAL_SECRET: secret(),
  SESSION_SECRET: secret(),
  ASSERTION_PRIVATE_KEY: pair.privateKey.toString('base64'),
  ASSERTION_PUBLIC_KEY: pair.publicKey.toString('base64'),
  GEMINI_API_KEY: '',
  GROQ_API_KEY: '',
  OPENROUTER_API_KEY: '',
  CLOUDFLARE_ACCOUNT_ID: '',
  CLOUDFLARE_API_TOKEN: '',
};
const added = Object.entries(wanted).filter(([name]) => !has(name));
const lead = current && !current.endsWith('\n') ? '\n' : '';
writeFileSync(path, current + lead + added.map(([n, v]) => `${n}=${v}\n`).join(''), {
  mode: 0o600,
});
console.log(`.env: added ${added.length} settings, kept the rest.`);
