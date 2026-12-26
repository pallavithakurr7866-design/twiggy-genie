# MCP tools

Written by `node ops/scripts/api-docs.ts` from `shared/contracts/src`.

- **Endpoint:** `POST /mcp`, Streamable HTTP, stateless.
- **Auth:** `Authorization: Bearer <token>`. The user comes only from the token; no tool takes a user id.
- **Rate limit:** 240 requests per minute per token.
- **Errors:** `isError: true` with a JSON text body `{ "code", "message", "details" }`. The message says what to do next.
- **Consent:** a client that declares elicitation is asked to confirm inside `place_order`. A token made on the website with "Connect an assistant" instead waits for approval on the website (`WEB_APPROVAL_REQUIRED`).

## `search_restaurants`

Find restaurants in the user's city with matching dishes. Results already respect the saved diet and allergens.

Read only.

**Input**

| Field | Type | Required | Notes |
|---|---|---|---|
| `query` | string | no | Words from a dish, restaurant or cuisine name |
| `veg_only` | boolean | no | Only vegetarian dishes |
| `min_spice` | integer | no | 3 or more means spicy |
| `max_price` | integer | no | Highest price of one dish, in rupees |
| `max_eta_minutes` | integer | no | Delivery time limit |
| `exclude_allergens` | array | no | Extra allergens to avoid, on top of the saved ones |
| `cuisine` | string | no |  |
| `min_rating` | number | no | Restaurant rating |
| `sort` | rating / price / eta | no |  |

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `restaurants` | array |  |
| `total_matches` | integer |  |
| `notice` | string |  |

## `get_menu`

List one restaurant's dishes that suit the saved diet and allergens. Unsafe dishes are left out and counted.

Read only.

**Input**

| Field | Type | Required | Notes |
|---|---|---|---|
| `query` | string | no | Words from a dish, restaurant or cuisine name |
| `veg_only` | boolean | no | Only vegetarian dishes |
| `min_spice` | integer | no | 3 or more means spicy |
| `max_price` | integer | no | Highest price of one dish, in rupees |
| `max_eta_minutes` | integer | no | Delivery time limit |
| `exclude_allergens` | array | no | Extra allergens to avoid, on top of the saved ones |
| `restaurant_id` | string | yes |  |

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `restaurant` | object |  |
| `dishes` | array |  |
| `hidden_for_safety` | integer | Dishes left out because of diet or allergens |

## `add_to_cart`

Add a dish, set its quantity or remove it. Refused if it conflicts with diet, allergens, opening state, city or budget. A cart holds one restaurant.

Changes data.

**Input**

| Field | Type | Required | Notes |
|---|---|---|---|
| `dish_id` | string | yes |  |
| `quantity` | integer | no | Portions. With mode "set", 0 removes the dish. Default 1 |
| `mode` | add / set | no | "add" increases the quantity; "set" makes it exactly this. Default "add" |
| `max_total` | integer | no | A spending limit the user gave for this order, in rupees |
| `allow_over_budget` | boolean | no | Only after BUDGET_EXCEEDED, and only if the user agreed to pay that amount. Default false |
| `replace_cart` | boolean | no | Empty the cart first. Needed to switch restaurant; ask the user before using it. Default false |

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `version` | integer |  |
| `restaurant` | object |  |
| `items` | array |  |
| `total` | integer |  |
| `budget_limit` | object |  |
| `eta_minutes` | object |  |
| `delivery_address` | string |  |
| `problems` | array | Reasons this cart cannot be ordered yet |

## `view_cart`

Show the current cart, its total, delivery estimate and any problems.

Read only.

**Input**

None.

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `version` | integer |  |
| `restaurant` | object |  |
| `items` | array |  |
| `total` | integer |  |
| `budget_limit` | object |  |
| `eta_minutes` | object |  |
| `delivery_address` | string |  |
| `problems` | array | Reasons this cart cannot be ordered yet |

## `preview_order`

Check the cart and return the full summary with a single-use confirmation_id. Show the summary to the user and wait for a clear yes. This does not place the order.

Changes data.

**Input**

None.

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `confirmation_id` | string | Single use. Pass to place_order after the user agrees |
| `expires_at` | string |  |
| `restaurant` | object |  |
| `items` | array |  |
| `total` | integer |  |
| `eta_minutes` | integer |  |
| `delivery_address` | string |  |
| `payment_method` | string |  |
| `requires_high_value_approval` | boolean | True above 2000 rupees: the user must approve the amount a second time |

## `place_order`

Place the previewed order. Call only after the user has explicitly agreed to that preview. Any cart change makes the confirmation_id invalid.

Changes data.

**Input**

| Field | Type | Required | Notes |
|---|---|---|---|
| `confirmation_id` | string | yes | From preview_order |
| `approve_high_value` | boolean | no | Only after HIGH_VALUE_APPROVAL_REQUIRED, once the user approved the amount. Default false |

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `order_id` | string |  |
| `status` | PLACED / ACCEPTED / PREPARING / OUT_FOR_DELIVERY / DELIVERED / CANCELLED |  |
| `restaurant` | object |  |
| `items` | array |  |
| `total` | integer |  |
| `delivery_address` | string |  |
| `payment_method` | string |  |
| `eta_minutes` | integer |  |
| `estimated_delivery_at` | string |  |
| `placed_at` | string |  |
| `can_cancel` | boolean |  |
| `history` | array |  |

## `track_order`

Show the status, history and delivery estimate of one of the user's orders.

Read only.

**Input**

| Field | Type | Required | Notes |
|---|---|---|---|
| `order_id` | string | yes | Order id from place_order |

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `order_id` | string |  |
| `status` | PLACED / ACCEPTED / PREPARING / OUT_FOR_DELIVERY / DELIVERED / CANCELLED |  |
| `restaurant` | object |  |
| `items` | array |  |
| `total` | integer |  |
| `delivery_address` | string |  |
| `payment_method` | string |  |
| `eta_minutes` | integer |  |
| `estimated_delivery_at` | string |  |
| `placed_at` | string |  |
| `can_cancel` | boolean |  |
| `history` | array |  |

## `cancel_order`

Cancel one of the user's orders. Possible only before the restaurant starts preparing it.

Changes data.

**Input**

| Field | Type | Required | Notes |
|---|---|---|---|
| `order_id` | string | yes | Order id from place_order |

**Output** (`structuredContent`)

| Field | Type | Notes |
|---|---|---|
| `order_id` | string |  |
| `status` | PLACED / ACCEPTED / PREPARING / OUT_FOR_DELIVERY / DELIVERED / CANCELLED |  |
| `restaurant` | object |  |
| `items` | array |  |
| `total` | integer |  |
| `delivery_address` | string |  |
| `payment_method` | string |  |
| `eta_minutes` | integer |  |
| `estimated_delivery_at` | string |  |
| `placed_at` | string |  |
| `can_cancel` | boolean |  |
| `history` | array |  |
