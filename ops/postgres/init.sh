#!/bin/sh
# Runs once, on an empty data volume: one login per service, each owning only its own schema.
set -eu
for service in identity catalog ordering genie; do
  password=$(printenv "$(echo "$service" | tr '[:lower:]' '[:upper:]')_DB_PASSWORD")
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v role="$service" -v password="$password" -v database="$POSTGRES_DB" <<'SQL'
CREATE ROLE :"role" LOGIN PASSWORD :'password';
GRANT CREATE, CONNECT ON DATABASE :"database" TO :"role";
SQL
done
