# Security

## Controls

| Area | Control | Where |
|---|---|---|
| Passwords | argon2id (19 MiB, 2 passes), per-password salt; unknown emails take the same time | `backend/accounts/src/accounts/rules` |
| Tokens | 256 random bits, stored as SHA-256, expire after 7 days, revocable | accounts |
| Assistant tokens | Separate scope; cannot change the account; orders wait for website approval | accounts, checkout |
| User identity | Ed25519 assertion, 60 seconds; only `accounts` holds the private key | `shared/service-kit/src/auth.ts` |
| Internal routes | HMAC service token, 60 second window, and not routed by Caddy | service-kit, `ops/Caddyfile` |
| Isolation | Every query is filtered by the user in the assertion | menu, checkout, accounts |
| Database | One login per service, owning only its schema | `ops/postgres/init.sh` |
| Input | Zod validation at every boundary; 64 KB body limit | contracts, service-kit |
| Rate limits | eval token 120/min per address; sign-up 10/min; login 10/min per address and email; MCP 240/min per token; chat 20/min per user | accounts, mcp-server, web |
| Cookies | `httpOnly`, `SameSite=Lax`, `Secure` over HTTPS | `web/src/server/http.ts` |
| CSRF | `SameSite=Lax` plus a required JSON content type on writes | web |
| Headers | `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, no server banner | Caddy |
| Secrets | Only in `.env`, generated per machine, never committed | `ops/scripts/generate-env.ts` |
| Logs | JSON with request ids; no passwords, tokens or keys | services |

## Food safety rules

All in `backend/menu/src/eligibility/rules/eligibility.ts`, applied on search, menu, add, preview
and place.

| Diet | Allowed |
|---|---|
| veg | `veg_type` = veg |
| jain | veg and `jain_friendly` |
| eggetarian | veg or egg |
| nonveg | anything |

Allergies use the dataset's tags. An egg dish counts as containing egg even if the tag is missing.
An allergy word we cannot map is refused, never ignored.

**Limit:** the tags are declared in the dataset and there is no ingredient list. A dish with a wrong
or missing tag cannot be detected. Do not treat this as medical advice.

## Prompt injection

- Restaurant descriptions are stored but returned by no endpoint or tool.
- Names are data; the agent and the MCP instructions say so.
- The protection does not rest on the prompt: the model cannot place an order, override a budget or
  change who the user is.

## Privacy

Model providers receive the chat, the profile's name, diet, allergies, city and budget, and tool
results. The weather service receives a city centre rounded to about 10 km. Chats older than 30
days are deleted when the web service starts.

## Known gaps

See [KNOWN_ISSUES.md](KNOWN_ISSUES.md). The main ones: no human proof for clients without
elicitation, no Content-Security-Policy or HSTS header, and no OAuth.
