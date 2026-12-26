# API reference

The full machine-readable description is [openapi.json](openapi.json), generated from the schemas
the services validate with. MCP tools are in [MCP_TOOLS.md](MCP_TOOLS.md).

## Public

| Method and path | Auth | Use |
|---|---|---|
| `POST /mcp` | bearer token | MCP Streamable HTTP |
| `POST /api/eval/token` | none | fresh user for tests |
| everything else | website session | the web app |

```bash
curl -X POST "$BASE_URL/api/eval/token" -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bangalore","budget":500}'
# {"token":"tg_..."}
```

`diet`: `veg`, `jain`, `eggetarian` or `nonveg`. `allergens`: dairy, egg, gluten, peanut,
shellfish, soy, tree_nut (common spellings accepted). `city`: Bengaluru (or Bangalore), Mumbai,
Delhi, Hyderabad, Chennai, Pune. `budget`: whole rupees, optional.

## Website endpoints (same origin)

| Path | Methods | Use |
|---|---|---|
| `/api/auth/{signup,login,logout}` | POST | session |
| `/api/me` | GET, PUT | profile |
| `/api/addresses` | see `web/src/app/api/addresses/route.ts` | addresses |
| `/api/chat` | GET, POST (SSE reply), DELETE | Genie |
| `/api/cart` | cart panel | |
| `/api/orders` | GET list, POST cancel | |
| `/api/orders/stream` | GET (SSE) | live order updates |
| `/api/approvals` | GET, POST | approve an assistant's order |
| `/api/assistant` | POST, DELETE | connect or disconnect an assistant |
| `/api/groups` | GET, POST | group orders |

## Errors

`{ "code": "...", "message": "...", "details": {}, "request_id": "..." }`. Codes and statuses are in
`shared/contracts/src/errors.ts`.
