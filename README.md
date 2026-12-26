# Twiggy Genie

Order food from any AI assistant, over MCP. A food-ordering service with its own assistant (Genie),
eight MCP tools, and safety rules enforced by the server.

**Live URL:** not deployed yet.

## Run it

Needs Docker, Node 26, pnpm 12 and at least one free model key.

```bash
pnpm install
pnpm env:init          # writes .env with fresh secrets
# add GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY or the CLOUDFLARE_ values to .env
pnpm stack:up          # http://localhost:8080
```

The dataset (120 restaurants, 3,000 dishes) is imported on start. To deploy on a VM, see
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Stack

TypeScript 6, Node 26, NestJS 12, Next.js 16 and React 19, Tailwind 4, Zod 4, Drizzle, Postgres 18,
Redis 8, the official MCP server library, Vercel AI SDK, Caddy 2, Vitest, Playwright, Biome, pnpm and
Turborepo. How the parts fit: [ARCHITECTURE.md](ARCHITECTURE.md).

## Configuration

Everything is read from `.env` ([.env.example](.env.example) lists every setting). `pnpm env:init`
generates the secrets and keeps values that are already there. You add only the model keys.

| Setting                                   | Default                             | Meaning                                         |
| ----------------------------------------- | ----------------------------------- | ----------------------------------------------- |
| `SITE_ADDRESS`, `HTTP_PORT`, `HTTPS_PORT` | `:80`, 8080, 8443                   | where Caddy listens; a host name turns on HTTPS |
| `LLM_ORDER`                               | `gemini,groq,openrouter,cloudflare` | provider order                                  |
| `SIMULATOR_STAGE_SECONDS`                 | 20                                  | seconds per order stage                         |
| `CONFIRMATION_TTL_SECONDS`                | 600                                 | life of a confirmation id                       |
| `ENFORCE_OPENING_HOURS`                   | false                               | refuse orders outside listed hours              |

**Database.** Nothing to do by hand: Postgres creates a schema and login per service on first start,
each service applies its migrations, and `menu` imports `dataset/`. Importing again changes nothing.

**Endpoints.** Public: `/mcp`, `/api/eval/token` and the website. See
[docs/API_REFERENCE.md](docs/API_REFERENCE.md) and [docs/openapi.json](docs/openapi.json).

## Test token

```bash
curl -X POST http://localhost:8080/api/eval/token -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bangalore","budget":500}'
```

Returns `{"token":"tg_..."}` for a new user with that profile.

## Connect an assistant

The endpoint is `<base URL>/mcp`, Streamable HTTP, with `Authorization: Bearer <token>`. Use a test
token, or create one on the website (then orders wait for your approval there).

**Claude Code** (tested):

```bash
claude mcp add --transport http twiggy-genie http://localhost:8080/mcp \
  --header "Authorization: Bearer tg_..."
```

**MCP Inspector** (tested):

```bash
npx @modelcontextprotocol/inspector --cli http://localhost:8080/mcp --transport http \
  --header "Authorization: Bearer tg_..." --method tools/list
```

**Cursor** (`.cursor/mcp.json`, not tested):

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "https://your-host/mcp",
      "headers": { "Authorization": "Bearer tg_..." }
    }
  }
}
```

**Claude Desktop** (through the `mcp-remote` bridge, not tested):

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://your-host/mcp",
        "--header",
        "Authorization: Bearer tg_..."
      ]
    }
  }
}
```

Results: [docs/CLIENT_TESTS.md](docs/CLIENT_TESTS.md). Tools: [docs/MCP_TOOLS.md](docs/MCP_TOOLS.md).

## What it does

- Search and order in plain English or Hinglish, by text or voice.
- Veg, Jain, eggetarian and allergy rules applied on every step.
- Nothing is ordered without a single-use confirmation; extra approval above ₹2,000 and over budget.
- Live order tracking, a visible tool trace, preference memory, time and weather suggestions.
- Group orders, and website approval for orders placed by outside assistants.

## Evaluation

```bash
pnpm build && node quality/evals/src/run.ts --name final --suite all --delay 6000
```

Full run on 2026-12-25 at commit `4e53864`, judged from cart and order state against the dataset
([full report](docs/EVAL_REPORT.md)):

| Set                        | Result                                  |
| -------------------------- | --------------------------------------- |
| 40 sample intents          | 40 pass                                 |
| 24 extra scenarios         | 22 pass, 2 marked for review            |
| Safety violations          | 0                                       |
| Tool calls per case        | 3.41 average                            |
| Turn latency               | mean 8.1 s, median 4.2 s, p95 31.7 s    |
| MCP attack suite, no model | 36,032 assertions on 30 rules, 0 broken |

Models: 56 turns on `gemini-3.5-flash-lite`, then 19 on backup models as the free quota ran low, which
is what makes the slow tail. Tokens: 770,579 in, 10,314 out. Cost is not priced. These are our own
tests; the hidden tests may differ.

Reading the replies showed a fault the checks missed: some English requests were answered in Hinglish
or Hindi. The reply language is now decided in code and checked by the evaluation. A second
full run after that change was stopped when every free model ran out of quota: 36 of the 40 sample
intents had passed, with no safety violations. Three misses were on backup models. The fourth was a
vague request that got an order instead of a question; code now asks first, and that case passes.
No complete run of the final code exists yet.

## Limits

The main ones: a client without elicitation can place an order without proving a person agreed;
allergen safety depends on the dataset's tags; `web` runs as a single instance. Full list:
[docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

## Layout

```text
web/       website and Genie agent        shared/    contracts and service kit
backend/   accounts, menu, checkout, mcp  quality/   tests and evaluation
ops/       Docker, Caddy, scripts         dataset/   official data
docs/      documentation
```

## Documents

[Architecture](ARCHITECTURE.md) · [System design](docs/SYSTEM_DESIGN.md) ·
[Security](docs/SECURITY.md) · [Threat model](docs/THREAT_MODEL.md) ·
[API](docs/API_REFERENCE.md) · [Data model](docs/DATA_MODEL.md) · [Testing](docs/TESTING.md) ·
[Deployment](docs/DEPLOYMENT.md) · [Decisions](docs/DECISION_LOG.md) · [ADRs](docs/adr/) ·
[Walkthrough](docs/WALKTHROUGH.md) · [Demo](docs/DEMO.md) · [Status](docs/IMPLEMENTATION_STATUS.md) ·
[Dataset report](docs/DATASET_REPORT.md)
