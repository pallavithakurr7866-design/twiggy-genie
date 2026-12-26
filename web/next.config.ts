import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const root = fileURLToPath(new URL('../', import.meta.url));

/** Set when only the pages are hosted here (Vercel): every request for data goes to this server. */
const backend = process.env['BACKEND_URL']?.replace(/\/+$/, '');
if (process.env['VERCEL'] && !backend) throw new Error('Set BACKEND_URL to deploy on Vercel.');

const config: NextConfig = {
  output: backend ? undefined : 'standalone',
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false,
  serverExternalPackages: ['pg'],
  // Before the app's own routes, so no database, secret or model key is needed next to the pages.
  rewrites: async () => ({
    beforeFiles: backend
      ? ['/api/:path*', '/mcp', '/health/:path*'].map((source) => ({
          source,
          destination: `${backend}${source}`,
        }))
      : [],
    afterFiles: [],
    fallback: [],
  }),
};

export default config;
