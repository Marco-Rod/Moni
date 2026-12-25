#!/usr/bin/env bash
# Recrea moni_test con el esquema que llega por la entrada estándar (`alembic upgrade head --sql`).
# DESTRUCTIVO solo para moni_test, y después de confirmar que el clúster es el de pruebas.
set -euo pipefail
cd "$(dirname "$0")"
: "${PGHOST:?}" "${TEST_BOOTSTRAP_PASSWORD:?}" "${TEST_ENV_ID:?}"

schema=$(cat)
if [[ "$schema" != *"alembic_version"* ]]; then
  echo "No llegó un esquema de Alembic; moni_test no se modificó." >&2
  exit 1
fi

export PGUSER=moni_test_bootstrap PGPASSWORD="$TEST_BOOTSTRAP_PASSWORD" PGOPTIONS="-c client_min_messages=warning"
run() { psql -X -q -v ON_ERROR_STOP=1 "$@" >/dev/null; }

./bootstrap.sh # Confirma la identidad de cada base antes de borrar.
run -d postgres -c "DROP DATABASE moni_test"
./bootstrap.sh

# Las tablas quedan a nombre de moni_test_admin, para que moni_test herede solo permisos de datos.
# El permiso para crearlas dura lo que tarda la carga, y moni_test_admin no puede conectarse aquí.
{
  echo "GRANT CREATE ON SCHEMA public TO moni_test_admin; SET ROLE moni_test_admin;"
  printf '%s\n' "$schema"
  echo "RESET ROLE; REVOKE CREATE ON SCHEMA public FROM moni_test_admin;"
} | run -d moni_test

echo "moni_test preparada."
