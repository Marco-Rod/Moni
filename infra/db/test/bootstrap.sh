#!/usr/bin/env bash
# Prepara el clúster PostgreSQL de pruebas. Es idempotente: se puede repetir sin perder datos.
set -euo pipefail
cd "$(dirname "$0")"

: "${PGHOST:?}" "${TEST_BOOTSTRAP_PASSWORD:?}" "${TEST_ADMIN_PASSWORD:?}" "${TEST_USER_PASSWORD:?}"
if [[ ! "${TEST_ENV_ID:-}" =~ ^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$ ]]; then
  echo "TEST_ENV_ID debe ser un UUID." >&2
  exit 1
fi

# search_path fijo: el propietario de una base podría configurarlo para que este superusuario
# ejecutara funciones ajenas.
export PGUSER=moni_test_bootstrap PGPASSWORD="$TEST_BOOTSTRAP_PASSWORD" PGOPTIONS="-c client_min_messages=warning -c search_path=pg_catalog"
run() { psql -X -q -v ON_ERROR_STOP=1 -d "$1" -f "$2" >/dev/null; }

run postgres marker.sql # Primero: se detiene si el clúster no es el de pruebas.
existing=$(psql -X -qAt -v ON_ERROR_STOP=1 -d postgres \
  -c "SELECT datname FROM pg_database WHERE datname IN ('moni_test', 'moni_test_template')")
for database in $existing; do run "$database" marker.sql; done
run postgres cluster.sql
for database in moni_test moni_test_template; do run "$database" marker.sql; done
for database in postgres moni_test moni_test_template; do run "$database" database.sql; done

echo "Clúster de pruebas preparado."
