#!/usr/bin/env bash
# Checks a running deployment. Usage: bash ops/scripts/smoke.sh <base-url>
set -uo pipefail
base="${1:?usage: smoke.sh <base-url>}"
failed=0
check() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected $3, got $2"; failed=1; fi; }
status() { curl -s -o /dev/null -m 30 -w '%{http_code}' "$@"; }

check "website" "$(status "$base/")" 200
body=$(curl -s -m 30 -X POST "$base/api/eval/token" -H 'content-type: application/json' \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bangalore","budget":500}')
token=$(printf '%s' "$body" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
check "eval token" "$([ -n "$token" ] && echo yes || echo no)" yes
check "mcp refuses no token" "$(status -X POST "$base/mcp" -H 'content-type: application/json' -d '{}')" 401
list=$(curl -s -m 30 -X POST "$base/mcp" -H "authorization: Bearer $token" \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')
for tool in search_restaurants get_menu add_to_cart view_cart preview_order place_order track_order cancel_order; do
  check "tool $tool" "$(printf '%s' "$list" | grep -q "\"$tool\"" && echo yes || echo no)" yes
done
check "internal routes are private" "$(status -X POST "$base/internal/introspect")" 404
exit $failed
