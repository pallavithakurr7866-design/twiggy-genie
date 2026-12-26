# 6. Stateless Streamable HTTP for MCP

**Status:** accepted

**Decision.** One `/mcp` endpoint with the official server library, no sessions.

**Consequences.** Any instance can serve any request and restarts lose nothing. State the client
needs (cart, confirmation) lives in the database.
