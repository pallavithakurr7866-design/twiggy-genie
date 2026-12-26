# 1. Five services

**Status:** accepted

**Context.** The brief invites microservices. Confirming an order must change the confirmation,
cart and order together.

**Decision.** accounts, menu, checkout (cart, orders, simulator), mcp-server, web.

**Consequences.** The critical step is one local transaction, with no distributed coordination.
checkout needs accounts and menu to be up.
