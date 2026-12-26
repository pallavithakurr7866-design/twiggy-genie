# Architecture

## System

```mermaid
flowchart LR
  A[MCP clients<br/>Claude, Cursor, Inspector] -->|/mcp| C[Caddy]
  B[Browser] --> C
  T[Automated tests] -->|/api/eval/token| C
  C -->|/mcp| M[mcp-server]
  C -->|/api/eval/token| I[accounts]
  C -->|everything else| W[web<br/>UI + Genie agent]
  W -->|MCP, user's token| M
  W -->|person-only actions| O[checkout]
  M --> I
  M --> K[menu]
  M --> O
  O --> K
  O --> I
  I & K & O & W --> P[(Postgres<br/>one schema and role each)]
  I & M --> R[(Redis<br/>rate limits)]
  W --> L[LLM providers]
```

Only the three routes on the Caddy edge are public. Every other endpoint exists only inside the
Compose network.

## Services

| Service    | Folder               | Owns                                                  | Does                                                          |
| ---------- | -------------------- | ----------------------------------------------------- | ------------------------------------------------------------- |
| accounts   | `backend/accounts`   | users, profiles, addresses, tokens                    | sign-up, login, eval tokens, signs who the user is            |
| menu       | `backend/menu`       | restaurants, dishes, import runs                      | dataset import, search, menus, ETA, **the eligibility rules** |
| checkout   | `backend/checkout`   | carts, approvals, confirmations, orders, group orders | cart, preview, place, cancel, order simulator                 |
| mcp-server | `backend/mcp-server` | nothing                                               | the 8 MCP tools; no business rules of its own                 |
| web        | `web`                | chats, turn usage                                     | website, Genie agent, chat streaming, live order updates      |

`shared/contracts` holds the Zod schemas, tool definitions, error codes and the city and allergen
vocabulary. `shared/service-kit` holds configuration, logging, validation, errors, service
authentication, rate limiting and health checks. Inside a service, each feature has `routes`
(HTTP), `rules` (decisions) and `store` (database).

Schema, role and some environment names keep the domain words `identity`, `catalog` and
`ordering`; they are the `accounts`, `menu` and `checkout` services.

## Data model

One Postgres database; each service has its own schema and login and reads no other schema.

| Schema   | Tables                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| identity | `users`, `profiles`, `addresses`, `tokens`                                                                   |
| catalog  | `restaurants`, `dishes`, `import_runs`                                                                       |
| ordering | `carts`, `cart_items`, `approvals`, `confirmations`, `orders`, `order_events`, `group_orders`, `group_items` |
| genie    | `chats`, `turns`                                                                                             |

Diagram and key columns: [docs/DATA_MODEL.md](docs/DATA_MODEL.md).

## Identity and trust

1. A caller sends an opaque bearer token. Only its SHA-256 hash is stored.
2. `mcp-server` (or `web`) asks `accounts` to introspect it, proving who is asking with an HMAC
   service token.
3. `accounts` returns a user assertion signed with Ed25519, valid for 60 seconds: id, diet,
   allergies, city, budget, profile version, delivery location, and whether orders need approval on
   the website.
4. `menu` and `checkout` verify it with the public key. No tool or endpoint accepts a user id or a
   profile as an argument, so a model cannot widen either one.

## Ordering and confirmation

```mermaid
sequenceDiagram
  participant A as Assistant
  participant M as mcp-server
  participant O as checkout
  participant K as menu
  A->>M: add_to_cart(dish)
  M->>O: POST /cart/items
  O->>K: quote (diet, allergens, open, city, price)
  A->>M: preview_order
  M->>O: POST /orders/preview
  O->>K: quote again
  O-->>A: summary + confirmation_id (hash stored)
  Note over A: shows the summary, the person says yes
  A->>M: place_order(confirmation_id)
  M->>O: POST /orders
  O->>K: quote again
  O->>O: one transaction: lock, check, create, mark used, empty cart
  O-->>A: order
```

A confirmation is bound to the user, the cart version, the profile version and the total; it lasts
10 minutes and works once. Two simultaneous uses wait on the same row lock, and the second sees it
used.

Extra steps, all decided by the server:

| Case                                | What happens                                                                        |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| Client supports elicitation         | `place_order` asks the person directly                                              |
| Total above ₹2,000                  | First call is refused; `approve_high_value` counts only after that refusal          |
| Over budget                         | First add is refused; `allow_over_budget` counts only for that exact cart and total |
| Assistant token made on the website | The order waits up to 30 minutes for approval on the website                        |

## Order lifecycle

`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`, one stage every 20 seconds
(`SIMULATOR_STAGE_SECONDS`). Cancellation is possible from `PLACED` and `ACCEPTED`. The simulator
takes due rows with `FOR UPDATE SKIP LOCKED`, so several instances do not advance an order twice.

## Delivery ETA

`ceil(longest prep_minutes in the cart + distance_km / 25 × 60)`, distance by the haversine formula
from the restaurant to the default address, or the city centre when there is none.

## Genie agent

`web/src/agent`. The model can search, read menus, change the cart, preview, track and cancel. It
is **not** given `place_order`, `allow_over_budget` or `approve_high_value`.

| Step                                            | Decided by                                              |
| ----------------------------------------------- | ------------------------------------------------------- |
| A clear yes or no to an open question           | code (`intent.ts`); no model call                       |
| What to search, what to add, when to ask        | model, within the prompt rules                          |
| Order summary and consent wording               | code, from tool data (`reply.ts`)                       |
| Allergies mentioned in chat                     | code; added to every search and checked on every add    |
| Prices and restaurant names in the model's text | code removes sentences it cannot trace (`grounding.ts`) |

At most 8 tool steps and 45 seconds per model attempt. Providers are tried in order (Gemini, Groq,
OpenRouter, Cloudflare); there is no switch after a step has changed something. The model and
token counts of every turn are stored.

## Person-only actions

Approving an assistant's order, group orders, and the list of your orders are website features, not
MCP tools. `web` calls `checkout` for them with the signed identity of the signed-in person, and
`checkout` refuses them for an assistant token.

## Live updates

The browser holds one Server-Sent Events stream (`/api/orders/stream`). The server checks the
user's orders every 2 seconds and sends them when they change; Genie announces each new stage in
the chat.

## Deployment

One Ubuntu VM, Docker Compose: Caddy (TLS), five services, Postgres 18, Redis 8. Vercel also serves the
website and forwards its API and MCP requests to the VM. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Trade-offs

| Choice                                | Gain                                             | Cost                                                    |
| ------------------------------------- | ------------------------------------------------ | ------------------------------------------------------- |
| Five services, cart and orders in one | a confirmation and its order share a transaction | checkout needs accounts and menu at request time        |
| One Postgres, one schema per service  | isolation without several databases              | one point of failure                                    |
| REST and polling, no event bus        | few moving parts                                 | no durable events; tracking checks every 2 seconds      |
| Opaque tokens, no OAuth               | simple, can be revoked                           | a lookup per request; OAuth-only clients cannot connect |
| Trusting the dataset's allergen tags  | clear, testable rules                            | a wrong tag cannot be caught                            |
| Several free model providers          | keeps working when one runs out                  | behaviour varies by model                               |

Reasons and alternatives: [docs/DECISION_LOG.md](docs/DECISION_LOG.md) and [docs/adr/](docs/adr/).

## Scaling and limits

- The NestJS services keep no state; rate limits are in Redis.
- `web` keeps the chat rate limit and the one-turn-per-user lock in memory, so it is a single
  instance. Move both to Redis before running two.
- Search filters one city's dishes (about 500) in memory. A far larger catalogue needs the filters
  in SQL.
- One VM and one database are single points of failure.
