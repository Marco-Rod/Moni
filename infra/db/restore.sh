#!/usr/bin/env bash
# DESTRUCTIVO: reemplaza la base de desarrollo por una copia. Se ejecuta con `make restore`.
set -euo pipefail
cd "$(dirname "$0")/../.."
file="${1:-}"

if [ ! -f "$file" ]; then
  echo "Indica una copia que exista: make restore FILE=backups/<archivo>.dump CONFIRM=moni" >&2
  ls -1 backups/*.dump 2>/dev/null >&2 || echo "No hay copias en backups/." >&2
  exit 1
fi
if [ "${CONFIRM:-}" != "moni" ]; then
  echo "Esto reemplaza todos tus datos actuales por los de $file." >&2
  echo "Si estás de acuerdo, repite con CONFIRM=moni" >&2
  exit 1
fi

db() { docker compose exec -T db sh -c "$1"; }
sql() { db 'PGOPTIONS="-c client_min_messages=warning" psql -X -qAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres -v db="$POSTGRES_DB" -v next="${POSTGRES_DB}_restaurando" -v old="${POSTGRES_DB}_anterior"'; }

# La API se detiene desde antes, para no perder algo que se guarde a mitad del proceso.
running=$(docker compose ps --status running -q api)
done=""
finish() {
  if [ -z "$done" ]; then
    echo "No se restauró nada: tus datos siguen como estaban." >&2
    sql <<<"DROP DATABASE IF EXISTS :\"next\";" || true
  fi
  [ -z "$running" ] || docker compose start api
}
trap finish EXIT
[ -z "$running" ] || docker compose stop api

infra/db/backup.sh antes-de-restaurar

# La copia se carga en otra base. Si algo falla, los datos actuales siguen intactos.
if [ "$(sql <<<"SELECT count(*) FROM pg_database WHERE datname = :'old'")" != "0" ]; then
  echo "Quedó una base «_anterior» de otra restauración. Revísala con make psql antes de seguir." >&2
  exit 1
fi
sql <<'SQL'
DROP DATABASE IF EXISTS :"next";
CREATE DATABASE :"next" TEMPLATE template0;
SQL
db 'pg_restore -U "$POSTGRES_USER" -d "${POSTGRES_DB}_restaurando" --single-transaction --exit-on-error' < "$file"
if [ "$(db 'psql -X -qAt -U "$POSTGRES_USER" -d "${POSTGRES_DB}_restaurando" -c "SELECT count(*) FROM alembic_version"')" != "1" ]; then
  echo "$file no contiene los datos de Moni." >&2
  exit 1
fi

# Cambio de nombres en una sola transacción: queda una base o la otra, nunca ninguna.
sql <<'SQL'
SELECT pg_terminate_backend(pid) FROM pg_stat_activity
WHERE datname IN (:'db', :'next') AND pid <> pg_backend_pid() \g /dev/null
BEGIN;
ALTER DATABASE :"db" RENAME TO :"old";
ALTER DATABASE :"next" RENAME TO :"db";
COMMIT;
SQL
done=1
sql <<<"DROP DATABASE :\"old\";"
echo "Datos restaurados desde $file. Si la copia es de una versión anterior, ejecuta: make migrate"
