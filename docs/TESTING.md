# Testing

| Command | What it runs | Needs |
|---|---|---|
| `pnpm lint` | Biome | |
| `pnpm build && pnpm typecheck` | TypeScript | |
| `pnpm test` | unit tests: diet, allergens, budget, ETA, lifecycle, consent reading, grounding, eval judge | |
| `pnpm test:integration` | the running stack over MCP and HTTP | `pnpm stack:up` |
| `pnpm test:e2e` | browser journeys, desktop and mobile | stack, Chrome, a model key |
| `pnpm eval` | evaluation, see below | stack, a model key |

Tests use `TWIGGY_URL` (default `http://localhost:8080`). CI (`.github/workflows/ci.yml`) runs lint,
build, type check, unit and integration tests.

## Evaluation

`quality/evals` creates a fresh user per case through `/api/eval/token`, talks to Genie, then judges
the resulting cart and orders against the raw dataset rather than the API's own claims. A case passes
only if every check passes; "review" and "did not run" are not passes.

```bash
node quality/evals/src/run.ts --name final --suite all --delay 6000
# --only I01,X05   --resume   --suite mcp
```

It writes `report.md`, `report.html` and `summary.json` to `quality/evals/reports/<name>/`.
`--suite mcp` attacks the MCP server directly with no model.
