# Decision Log

Statuses: Proposed, Awaiting approval, Approved, Implemented, Superseded. A recommendation is never an approval.

Project constraints given by the owner on 2026-12-25: submission by Sunday 2026-12-27 23:59, complete scope wanted, free tiers only.

## Interview round 1 (approved by the owner, 2026-12-25)

| ID | Title | Context | Alternatives | Selected | Reason | Trade-offs and risks | Status |
|---|---|---|---|---|---|---|---|
| ARCH-001 | Service boundaries | Microservices wanted; confirmation must be atomic | 8 to 9 services; 5; 3 | 5: identity, catalog, ordering (cart, order, simulator), MCP server, web with agent | Keeps confirmation in one transaction | Ordering depends on identity and catalog at request time | Approved |
| ARCH-002 | Language and backend stack | Shared contracts across services | TS + Fastify (recommended); TS + NestJS; Python + FastAPI | TypeScript with NestJS | Owner's choice: more built-in structure | More boilerplate under a short deadline. Pin a TypeScript version NestJS supports (global install is 7.1.2; compatibility unverified) | Approved |
| ARCH-003 | Repository layout | One public repo | pnpm + Turborepo; Nest CLI monorepo; polyrepo | pnpm workspaces + Turborepo | Shared contracts, works with the web app | Import boundaries need discipline | Approved |
| ARCH-004 | Database and cache | Transactions and isolation | One Postgres; DB per service; MongoDB | One Postgres, schema and role per service, Drizzle, plus Redis | Owner added Redis | Extra free-tier dependency. Proposed use: rate limits and caching only; confirmations and orders stay in Postgres | Approved |
| ARCH-005 | Service communication | Few services | REST + DB scheduler; REST + Redis queue; gRPC + broker | REST with OpenAPI, Postgres-backed scheduler, SSE tracking | Least moving parts | No durable event bus | Approved |
| ARCH-006 | Authentication | MCP bearer token, eval endpoint | Opaque; JWT; OAuth 2.1 | Opaque tokens stored hashed, argon2id, short-lived signed internal tokens | Revocable and simple | Lookup per request; no OAuth for clients that require it | Approved |
| ARCH-007 | Agent framework and LLM | Tool calling and streaming | Vercel AI SDK; LangGraph; Mastra; OpenAI Agents SDK | Vercel AI SDK with Gemini, Groq and OpenRouter | Owner wants all three providers | Behaviour differs per provider; evals must record which one ran | Approved |
| ARCH-008 | Deployment | Free only, hidden tests at unknown times | Oracle free VM; Vercel + Render; own server | AWS primary, Oracle checked as an alternative | Owner's choice | AWS free allowance for this account is unverified | Approved in direction; instance design still open |

## Interview round 2 (approved by the owner, 2026-12-25)

| ID | Title | Context | Alternatives | Selected | Trade-offs and risks | Status |
|---|---|---|---|---|---|---|
| ARCH-008a | AWS allowance | Free only | New account; older; none | AWS with about $100 in credits (owner-reported) | Watch spend and remove resources after judging | Approved |
| SAFE-001 | Diet and allergen source | No ingredient data | Tags only; tags plus name rules | Trust tags and flags, reject unknown allergen words, disclose that tags are restaurant-declared | A wrong tag in the data cannot be caught | Approved |
| SAFE-002 | Budget meaning | No fees or tax in data | Cart total; add fees | Sum of price x quantity, checked in the backend | Less realistic than a real bill | Approved |
| SAFE-003 | Human consent | External clients can preview then place | Elicitation; web approval; id only | MCP elicitation where supported; extra explicit step above 2000 rupees; document the limit | Clients without elicitation rely on their own user prompts | Approved |
| ORD-001 | Closed restaurant | Tests may run at night | is_open; is_open and hours | is_open only, config switch for hours | Orders accepted outside listed hours by default | Approved |
| ORD-002 | ETA | No speed or address given | 25 km/h; 18 km/h plus buffer | 25 km/h straight line, city centre default, user can override | Optimistic in traffic | Approved |
| ORD-003 | Cancellation | Brief is silent | Before PREPARING; before delivery; PLACED only | PLACED and ACCEPTED only | None significant | Approved |
| SCOPE-001 | Extras | Sunday deadline | G1/G3, G2, voice and Hinglish, group orders | All, only after mandatory items pass | Group orders is the largest and first to drop if time runs out | Approved |

## Still open

- How the eval scores intents that cannot be met literally (ids 5, 6, 15, 20, 29, 34).
- UI design direction.
- Testing depth, CI, branching and commit conventions.
- Creating the public GitHub repository (needs explicit approval).

## Round 3: build plan (approved by the owner, 2026-12-25)

Context: this is a new, independent project. It is delivered as a zip; another person publishes it to their GitHub account and deploys it to their AWS account. The AWS credit and region facts recorded in ARCH-008 and ARCH-008a described a different account and are superseded.

| ID | Title | Selected | Status |
|---|---|---|---|
| ARCH-008b | Hosting | Any Ubuntu VM (reference: Lightsail 8 GB), Docker Compose, Caddy TLS, sslip.io name. Postgres and Redis as containers on the VM | Approved |
| ARCH-002a | TypeScript version | Pin 6.0 (NestJS CLI tooling targets 6.0) | Approved |
| SAFE-002a | Money | Total = price x quantity. No fee or tax | Approved |
| SAFE-004 | Over budget | First attempt refused; a retry is accepted only for that exact cart and total | Approved |
| SAFE-005 | Above 2000 rupees | Separate approval, accepted only after the server has refused once | Approved |
| SAFE-006 | Unknown allergen words | Rejected with the supported list | Approved |
| PROD-001 | Cart | One restaurant | Approved |
| PROD-002 | Missing food | Say so, offer the closest, add nothing until the user accepts | Approved |
| EVAL-001 | Unmeetable intents | Pass only if stated unavailable and nothing is added unasked | Approved |
| UI-001 | Design | Warm food-app, chat beside live cart, Tailwind and shadcn/ui | Approved |
| DEFAULTS | Values | Confirmation 10 min; tokens 7 days; other-city menus viewable, not orderable; max 50 per dish; cash on delivery; 20 s per simulated stage; chats kept 30 days; descriptions never returned by a tool | Approved |
| WORK-001 | Working mode | Continue without phase stops; ask before anything paid, public or destructive | Approved |

## Round 4: interface design (2026-12-25)

| ID | Decision | Notes |
|---|---|---|
| UI-002 | The interface must be original and not generic, sharing nothing with any earlier design. Replaces UI-001 (warm saffron/green, shadcn/ui). | User decision. |
| UI-003 | Visual design produced with the Antigravity CLI (`agy`) in an isolated folder holding only UI files, then reviewed before merging. Model: Gemini 4 Neon (XHigh), with full tool permissions. Concept and tokens in `docs/DESIGN.md`. | User asked for `agy`, Gemini, Neon XHigh and full access. |
| LLM-002 | Cloudflare Workers AI added as a fourth model provider, after Gemini, Groq and OpenRouter. Default `@cf/google/gemma-4-26b-a4b-it` (function calling, on the free plan; 10,000 Neurons a day free). Not used for hosting. | User asked; the model default was Claude's choice. |

## Later (2026-12-25)

| ID | Decision | Notes |
|---|---|---|
| UI-004 | Second design pass for a higher-quality look ("Dabba Signal", `docs/DESIGN.md`) | User asked |
| PROD-003 | Added website approval for assistant orders, group orders, preference memory, time and weather suggestions, voice, Hinglish | User asked to add all |
| REPO-001 | Folder layout restructured: `web/`, `backend/{accounts,menu,checkout,mcp-server}/`, `shared/`, `quality/`, `ops/`, `dataset/` | User asked. Older entries use the service names identity, catalog, ordering |
| LIVE-001 | Order updates use Server-Sent Events from the web server, which polls checkout; no Redis event bus | Claude's choice: simpler |
| UI-005 | No shadcn/ui, following UI-002 | Claude's choice |
