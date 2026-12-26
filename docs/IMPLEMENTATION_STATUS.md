# Implementation status

| Item | State | Evidence |
|---|---|---|
| M1 Auth and profile | done | integration and browser tests |
| M2 Commerce API, simulator | done | unit and integration tests |
| M3 MCP server, 8 tools | done; Inspector and Claude Code tried | [CLIENT_TESTS.md](CLIENT_TESTS.md) |
| M4 Genie agent | done | evaluation, browser tests |
| M5 Guardrails in code | done | unit tests, attack suite, evaluation |
| M6 Evaluation | script done; rerun needed after the reply-language fix | [README](../README.md#evaluation) |
| G1 Streaming and tool trace | done | browser tests |
| G2 Preference memory | built | only the no-history case is evaluated |
| G3 Live tracking in chat | done | browser journey |
| Bonus: voice | built; depends on the browser | not tested |
| Bonus: Hinglish | done | unit tests, evaluation extras |
| Bonus: group orders | done | browser test |
| Bonus: time and weather suggestions | built | weather wording unit-tested; meal time untested |
| `POST /api/eval/token` | done | integration and smoke tests |
| Deployment to a cloud VM | scripts written, not run on a VM | [DEPLOYMENT.md](DEPLOYMENT.md) |
| Public repository and live URL | not done yet | |
