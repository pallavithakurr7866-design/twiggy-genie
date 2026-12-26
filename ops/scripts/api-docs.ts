/**
 * Writes docs/openapi.json and docs/MCP_TOOLS.md from the Zod contracts the services validate
 * with, so the documents cannot drift from them. pnpm build && node ops/scripts/api-docs.ts
 */
import { writeFileSync } from 'node:fs';
import {
  addressRequestSchema,
  addToCartRequestSchema,
  cartSchema,
  ERROR_STATUS,
  evalTokenRequestSchema,
  loginRequestSchema,
  menuRequestSchema,
  menuResponseSchema,
  orderListSchema,
  orderSchema,
  placeOrderRequestSchema,
  previewResponseSchema,
  profileSchema,
  profileUpdateSchema,
  quoteRequestSchema,
  quoteResponseSchema,
  searchRequestSchema,
  searchResponseSchema,
  signupRequestSchema,
  TOOL_NAMES,
  TOOLS,
} from '../../shared/contracts/dist/index.js';
import { z } from '../../shared/contracts/node_modules/zod/index.js';

const root = new URL('../../', import.meta.url);
type Schema = z.ZodType;
const json = (schema: Schema, io: 'input' | 'output') => {
  const { $schema, ...rest } = z.toJSONSchema(schema, { io, unrepresentable: 'any' });
  return rest;
};

interface Route {
  service: string;
  method: 'get' | 'post' | 'put' | 'delete';
  path: string;
  auth: 'none' | 'bearer' | 'assertion' | 'service';
  summary: string;
  body?: Schema;
  response?: Schema;
  status?: number;
  public?: boolean;
}
const r = (
  service: string,
  method: Route['method'],
  path: string,
  auth: Route['auth'],
  summary: string,
  extra: Partial<Route> = {},
): Route => ({ service, method, path, auth, summary, ...extra });
const token = z.object({ token: z.string() });

const routes: Route[] = [
  r(
    'accounts',
    'post',
    '/api/eval/token',
    'none',
    'Fresh user for automated tests. 120 per minute per address.',
    { body: evalTokenRequestSchema, response: token, public: true },
  ),
  r('accounts', 'post', '/auth/signup', 'none', 'Create an account. 10 per minute per address.', {
    body: signupRequestSchema,
    status: 201,
  }),
  r('accounts', 'post', '/auth/login', 'none', 'Sign in. 10 per minute per address and email.', {
    body: loginRequestSchema,
  }),
  r('accounts', 'post', '/auth/logout', 'bearer', 'Revoke the token.', { status: 204 }),
  r('accounts', 'get', '/profile', 'bearer', 'The signed-in profile.', { response: profileSchema }),
  r('accounts', 'put', '/profile', 'bearer', 'Change the profile. Refused for assistant tokens.', {
    body: profileUpdateSchema,
    response: profileSchema,
  }),
  r('accounts', 'get', '/addresses', 'bearer', 'Delivery addresses.'),
  r('accounts', 'post', '/addresses', 'bearer', 'Add an address. Refused for assistant tokens.', {
    body: addressRequestSchema,
    status: 201,
  }),
  r('accounts', 'post', '/addresses/{id}/default', 'bearer', 'Make an address the default.'),
  r('accounts', 'delete', '/addresses/{id}', 'bearer', 'Remove an address.'),
  r(
    'accounts',
    'post',
    '/tokens/assistant',
    'bearer',
    'New assistant token; revokes the old one.',
    { response: token, status: 201 },
  ),
  r('accounts', 'delete', '/tokens/assistant', 'bearer', 'Disconnect the assistant.', {
    status: 204,
  }),
  r('accounts', 'post', '/internal/introspect', 'service', 'Token to signed user assertion.'),
  r('accounts', 'post', '/internal/eaters', 'service', 'Diet and allergies of group members.'),
  r('menu', 'post', '/search', 'assertion', 'Search restaurants and dishes.', {
    body: searchRequestSchema,
    response: searchResponseSchema,
  }),
  r('menu', 'post', '/restaurants/{id}/menu', 'assertion', 'One menu.', {
    body: menuRequestSchema,
    response: menuResponseSchema,
  }),
  r('menu', 'post', '/quote', 'assertion', 'Price a set of lines and say what blocks them.', {
    body: quoteRequestSchema,
    response: quoteResponseSchema,
  }),
  r('checkout', 'get', '/cart', 'assertion', 'The cart.', { response: cartSchema }),
  r('checkout', 'post', '/cart/items', 'assertion', 'Add, set or remove a dish.', {
    body: addToCartRequestSchema,
    response: cartSchema,
  }),
  r('checkout', 'delete', '/cart', 'assertion', 'Empty the cart.', { response: cartSchema }),
  r(
    'checkout',
    'post',
    '/orders/preview',
    'assertion',
    'Check the cart and issue a confirmation id.',
    { response: previewResponseSchema },
  ),
  r('checkout', 'post', '/orders', 'assertion', 'Place a previewed order.', {
    body: placeOrderRequestSchema,
    response: orderSchema,
    status: 201,
  }),
  r('checkout', 'get', '/orders', 'assertion', 'The last 20 orders.', {
    response: orderListSchema,
  }),
  r('checkout', 'get', '/orders/{id}', 'assertion', 'One order with its history.', {
    response: orderSchema,
  }),
  r('checkout', 'post', '/orders/{id}/cancel', 'assertion', 'Cancel before preparation.', {
    response: orderSchema,
  }),
  r(
    'checkout',
    'get',
    '/orders/approvals',
    'assertion',
    'Assistant orders waiting for the person.',
  ),
  r('checkout', 'post', '/orders/approvals/{id}/approve', 'assertion', "The person's yes.", {
    response: orderSchema,
  }),
  r('checkout', 'post', '/orders/approvals/{id}/reject', 'assertion', "The person's no.", {
    status: 204,
  }),
  r('checkout', 'post', '/groups', 'assertion', 'Start a group order.', { status: 201 }),
  r('checkout', 'get', '/groups/{code}', 'assertion', 'View a group order.'),
  r('checkout', 'post', '/groups/{code}/items', 'assertion', 'Set your quantity of a dish.'),
  r('checkout', 'post', '/groups/{code}/preview', 'assertion', 'Host reviews the group order.'),
  r('checkout', 'post', '/groups/{code}/place', 'assertion', 'Host places it.', {
    response: orderSchema,
  }),
];

const SECURITY = {
  bearer: 'userToken',
  assertion: 'userAssertion',
  service: 'serviceToken',
} as const;
const paths: Record<string, Record<string, unknown>> = {};
for (const route of routes) {
  const names = [...route.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  paths[route.path] ??= {};
  paths[route.path]![route.method] = {
    tags: [route.service],
    summary: route.summary,
    ...(route.public ? { description: 'Public through the reverse proxy.' } : {}),
    security: route.auth === 'none' ? [] : [{ [SECURITY[route.auth]]: [] }],
    ...(names.length
      ? {
          parameters: names.map((name) => ({
            name,
            in: 'path',
            required: true,
            schema: { type: 'string' },
          })),
        }
      : {}),
    ...(route.body
      ? { requestBody: { content: { 'application/json': { schema: json(route.body, 'input') } } } }
      : {}),
    responses: {
      [route.status ?? 200]: {
        description: 'Success',
        ...(route.response
          ? { content: { 'application/json': { schema: json(route.response, 'output') } } }
          : {}),
      },
      default: { $ref: '#/components/responses/Error' },
    },
  };
}
const spec = {
  openapi: '3.1.0',
  info: {
    title: 'Twiggy Genie HTTP services',
    version: '1.0.0',
    description:
      'Internal services are reachable only inside the Compose network. Public routes are /mcp, /api/eval/token and the website.',
  },
  paths,
  components: {
    securitySchemes: {
      userToken: { type: 'http', scheme: 'bearer' },
      userAssertion: { type: 'apiKey', in: 'header', name: 'x-user-assertion' },
      serviceToken: { type: 'apiKey', in: 'header', name: 'x-service-token' },
    },
    responses: {
      Error: {
        description: `Stable error code: ${Object.entries(ERROR_STATUS)
          .map(([c, s]) => `${c} (${s})`)
          .join(', ')}`,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string', enum: Object.keys(ERROR_STATUS) },
                message: { type: 'string' },
                details: { type: 'object' },
                request_id: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
};
writeFileSync(new URL('docs/openapi.json', root), `${JSON.stringify(spec, null, 2)}\n`);

const fields = (schema: Schema, io: 'input' | 'output') => {
  const s = json(schema, io) as {
    properties?: Record<
      string,
      { type?: unknown; enum?: unknown[]; description?: string; default?: unknown }
    >;
    required?: string[];
  };
  const rows = Object.entries(s.properties ?? {}).map(([name, p]) => {
    const type = p.enum ? p.enum.join(' / ') : String(p.type ?? 'object');
    const needed = io === 'input' ? ((s.required ?? []).includes(name) ? 'yes' : 'no') : undefined;
    const note = [
      p.description,
      p.default !== undefined ? `Default ${JSON.stringify(p.default)}` : '',
    ]
      .filter(Boolean)
      .join('. ');
    return io === 'input'
      ? `| \`${name}\` | ${type} | ${needed} | ${note} |`
      : `| \`${name}\` | ${type} | ${note} |`;
  });
  if (!rows.length) return 'None.';
  return io === 'input'
    ? `| Field | Type | Required | Notes |\n|---|---|---|---|\n${rows.join('\n')}`
    : `| Field | Type | Notes |\n|---|---|---|\n${rows.join('\n')}`;
};
const tools = TOOL_NAMES.map((name) => {
  const tool = TOOLS[name];
  return `## \`${name}\`\n\n${tool.description}\n\n${tool.readOnly ? 'Read only.' : 'Changes data.'}\n\n**Input**\n\n${fields(tool.input, 'input')}\n\n**Output** (\`structuredContent\`)\n\n${fields(tool.output, 'output')}`;
}).join('\n\n');
writeFileSync(
  new URL('docs/MCP_TOOLS.md', root),
  `# MCP tools

Written by \`node ops/scripts/api-docs.ts\` from \`shared/contracts/src\`.

- **Endpoint:** \`POST /mcp\`, Streamable HTTP, stateless.
- **Auth:** \`Authorization: Bearer <token>\`. The user comes only from the token; no tool takes a user id.
- **Rate limit:** 240 requests per minute per token.
- **Errors:** \`isError: true\` with a JSON text body \`{ "code", "message", "details" }\`. The message says what to do next.
- **Consent:** a client that declares elicitation is asked to confirm inside \`place_order\`. A token made on the website with "Connect an assistant" instead waits for approval on the website (\`WEB_APPROVAL_REQUIRED\`).

${tools}
`,
);
console.log(`openapi: ${Object.keys(paths).length} paths; mcp: ${TOOL_NAMES.length} tools`);
