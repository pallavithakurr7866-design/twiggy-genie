# Real MCP client tests

Run on 2026-12-25 against the local stack with eval tokens.

| Client | Version | Result |
|---|---|---|
| Official MCP client library (automated) | 2.x | Tools, errors, ordering, elicitation accept and decline pass (`quality/tests/integration/mcp.test.ts`) |
| MCP Inspector CLI | 2.20.0 | Passed |
| Claude Code, headless, Haiku | 2.1.358 | Search, add and preview passed; placing was refused (see below) |
| Claude Desktop | not installed | Not tested |
| Cursor | not installed | Not tested |

## MCP Inspector

- Listed all 8 tools, each with an output schema.
- Search returned results.
- `place_order` with an invented id was refused.
- Add, preview, place created an order (`PLACED`, ₹343). The Inspector CLI has no elicitation, so
  nothing asked a person: this is the documented limit for such clients.

## Claude Code

1. "Add dish D2114, at most ₹300, and show the preview": it connected, searched, added, showed a
   ₹272 summary and waited for a yes.
2. "Yes, place it": `place_order` returned `CONSENT_DECLINED`. Claude Code declares elicitation, and a
   headless run cannot answer the prompt, so the server refused and nothing was ordered.

Accepting the prompt in an interactive session still needs a person at the keyboard.

### With a website token, on the live server (2026-12-26)

Claude Code 2.1.358, headless, Haiku, connected to https://13-238-211-99.sslip.io/mcp with an assistant token
from a test account:

1. It searched, added a dish, previewed ₹124 and called `place_order`, which returned
   `WEB_APPROVAL_REQUIRED`. No order existed.
2. A script approved the order through the website's own API. One order was created.
3. Claude Code tracked that order and reported the right status, item and total.
