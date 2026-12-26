#!/usr/bin/env bash
# First install and every update on an Ubuntu VM. Usage: bash ops/scripts/deploy.sh <host-name>
set -euo pipefail
cd "$(dirname "$0")/../.."
host="${1:?usage: deploy.sh <host-name, e.g. 203-0-113-10.sslip.io>}"

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
fi
docker_cmd="docker"
docker info >/dev/null 2>&1 || docker_cmd="sudo docker"

# Node only writes the secrets, so run it in a container rather than install it.
if [ ! -f .env ]; then
  touch .env
  $docker_cmd run --rm --user "$(id -u):$(id -g)" -v "$PWD:/repo" -w /repo node:26-slim node ops/scripts/generate-env.ts
fi
set_value() { grep -q "^$1=" .env && sed -i "s|^$1=.*|$1=$2|" .env || echo "$1=$2" >> .env; }
set_value SITE_ADDRESS "$host"
set_value HTTP_PORT 80
set_value HTTPS_PORT 443

if ! grep -qE "^(GEMINI_API_KEY|GROQ_API_KEY|OPENROUTER_API_KEY|CLOUDFLARE_API_TOKEN)=.+" .env; then
  echo "Add at least one model key to .env, then run this again." >&2
  exit 1
fi

$docker_cmd compose --env-file .env -f ops/compose.yml up -d --build --remove-orphans --wait
echo "Running at https://$host"
