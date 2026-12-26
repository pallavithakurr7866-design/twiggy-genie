# Implementation status

| Item | State | Evidence |
|---|---|---|
| M1 Auth and profile | done | integration and browser tests |
| M2 Commerce API, simulator | done | unit and integration tests |
| M3 MCP server, 8 tools | done; Inspector and Claude Code tried | [CLIENT_TESTS.md](CLIENT_TESTS.md) |
| M4 Genie agent | done | evaluation, browser tests |
| M5 Guardrails in code | done | unit tests, attack suite, evaluation |
| M6 Evaluation | done (`final`: 39/40 intents, 24/24 extras, 0 safety violations, 36,032 MCP assertions held) | [README](../README.md#evaluation) |
| G1 Streaming and tool trace | done | browser tests |
| G2 Preference memory | built | only the no-history case is evaluated |
| G3 Live tracking in chat | done | browser journey |
| Bonus: voice | built; depends on the browser | not tested |
| Bonus: Hinglish | done | unit tests, evaluation extras |
| Bonus: group orders | done | browser test |
| Bonus: time and weather suggestions | built | weather wording unit-tested; meal time untested |
| `POST /api/eval/token` | done | integration and smoke tests |
| Deployment to a cloud VM | done (AWS EC2 `m7i-flex.large`, Ubuntu 24.04; `smoke.sh` all `ok`) | [DEPLOYMENT.md](DEPLOYMENT.md) |
| Website on Vercel | done; pages only, data comes from the VM (smoke and browser tests pass) | [DEPLOYMENT.md](DEPLOYMENT.md#website-on-vercel-optional) |
| Public repository and live URL | done (`https://github.com/pallavithakurr7866-design/twiggy-genie`, `https://13-238-211-99.sslip.io`) | |
