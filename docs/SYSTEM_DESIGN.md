# System design

[ARCHITECTURE.md](../ARCHITECTURE.md) shows the parts. This explains the choices; each has a record
in [adr/](adr/).

## Goals, in order

1. Never order something unsafe or unasked.
2. Work from any MCP client.
3. Be explainable and reproducible.
4. Run cheaply on one machine.

## Why five services

The confirmation, cart and order must change in one transaction, so they live together in
`checkout`. Identity and catalogue data change independently and are read-only to everyone else.
The MCP server is a translation layer with its own scaling and security needs. The web app is the
only part that talks to a model.

## Failure handling

| Failure | Result |
|---|---|
| A model provider errors or is out of quota | The next provider, unless something was already changed; otherwise a plain apology |
| `menu` is down | Cart and order calls fail with `UPSTREAM_UNAVAILABLE`; nothing is half written |
| Two changes to one cart at once | The second gets `CART_CHANGED` |
| `place_order` repeated | `CONFIRMATION_USED` with the order id |
| Prices or profile change after a preview | `CART_CHANGED`; preview again |
| Weather service slow or down | No weather hint; 1.5 second timeout |

## What was left out

A message broker, a service mesh, distributed tracing and a search engine. Nothing here needs
them at this size, and each is another thing that can fail on one VM.
