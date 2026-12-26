# 3. Opaque bearer tokens and short signed assertions

**Status:** accepted

**Context.** MCP clients send a bearer token. Services need to trust who the user is.

**Decision.** Random tokens stored as hashes, checked by accounts on every request. accounts then
signs a 60 second Ed25519 assertion that other services verify.

**Consequences.** Instant revocation and no user id in any request body. One lookup per request.
No OAuth, so clients that require it cannot connect.
