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

if ! db 'pg_isready -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; then
  echo "La base de datos no responde. Ejecuta: make up" >&2
  exit 1
fi

lock=backups/.restaurando
mkdir -p backups
if ! mkdir "$lock"; then
  [ ! -d "$lock" ] ||
    echo "Hay otra restauración en curso. Si no es así, borra la carpeta $lock y repite." >&2
  exit 1
fi

run="$(date +%s)_$$" # Nombre propio de esta ejecución para la base donde se carga la copia.
sql() { db 'PGOPTIONS="-c client_min_messages=warning" psql -X -qAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres -v db="$POSTGRES_DB" -v next="${POSTGRES_DB}_restaurando_'"$run"'" -v old="${POSTGRES_DB}_anterior"'; }

running=""
loaded=""   # Identificador de la base donde se cargó la copia.
swapping="" # Ya empezó el cambio de una base por otra.
restored="" # Se comprobó que los datos son los de la copia.

# Se pregunta a la base en vez de suponer: la conexión puede cortarse justo después del cambio.
# Primero se borra la base cargada; así, un cambio que siga en camino ya no puede completarse.
ask_result() {
  sql <<SQL
DROP DATABASE IF EXISTS :"next";
SELECT coalesce((SELECT datname = :'db' FROM pg_database WHERE oid = $loaded)::text, 'borrada');
SQL
}

check_result() {
  local answer
  [ -n "$swapping" ] || return 0
  sleep 1
  answer=$(ask_result 2>/dev/null)
  case "$answer" in
    true) restored=1 ;;
    borrada) swapping="" ;;
  esac
}

finish() {
  set +e # Debe terminar siempre, incluso si se cerró la terminal y ya no se puede escribir en ella.
  trap '' INT TERM HUP PIPE
  if [ -z "$restored" ]; then
    check_result
    if [ -n "$restored" ]; then
      echo "La restauración se interrumpió, pero tus datos ya son los de $file." >&2
      echo "Los de antes están en la copia «antes-de-restaurar» más reciente de backups/." >&2
    elif [ -n "$swapping" ]; then
      echo "No se pudo confirmar si los datos cambiaron. Revisa Moni antes de seguir usándolo." >&2
      echo "Los de antes están en la copia «antes-de-restaurar» más reciente de backups/." >&2
    else
      echo "No se restauró nada: tus datos siguen como estaban." >&2
      [ -z "$loaded" ] || sql <<<"DROP DATABASE IF EXISTS :\"next\";" || true
    fi
  fi
  [ -z "$running" ] || docker compose start api || echo "Inicia la API con: make up" >&2
  rmdir "$lock"
}
trap finish EXIT

if [ "$(sql <<<"SELECT count(*) FROM pg_database WHERE datname = :'old';")" != "0" ]; then
  sql >&2 <<'SQL'
SELECT format('La base %s tiene los datos de antes de la última restauración, que no se terminó de limpiar.', :'old');
SELECT format('Si Moni muestra los datos correctos, bórrala con make psql: DROP DATABASE %I;', :'old');
SELECT 'Si no, bórrala también y restaura la copia «antes-de-restaurar» más reciente de backups/.';
SQL
  exit 1
fi

# La API se detiene desde antes, para no perder algo que se guarde a mitad del proceso.
running=$(docker compose ps --status running -q api)
[ -z "$running" ] || docker compose stop api
infra/db/backup.sh antes-de-restaurar

# La copia se carga en otra base. Si algo falla, los datos actuales siguen intactos.
create_next() {
  sql <<'SQL'
SELECT format('DROP DATABASE %I', datname) FROM pg_database
WHERE starts_with(datname, :'db' || '_restaurando_') \gexec
CREATE DATABASE :"next" TEMPLATE template0;
SELECT oid FROM pg_database WHERE datname = :'next';
SQL
}
loaded=$(create_next)
db 'pg_restore -U "$POSTGRES_USER" -d "${POSTGRES_DB}_restaurando_'"$run"'" --no-owner --no-acl --single-transaction --exit-on-error' < "$file"
if [ "$(db 'psql -X -qAt -U "$POSTGRES_USER" -d "${POSTGRES_DB}_restaurando_'"$run"'" -c "SELECT count(*) FROM alembic_version"')" != "1" ]; then
  echo "$file no contiene los datos de Moni." >&2
  exit 1
fi

# Cambio de nombres en una sola transacción: queda una base o la otra, nunca ninguna.
swapping=1
sql <<'SQL'
SELECT pg_terminate_backend(pid) FROM pg_stat_activity
WHERE datname IN (:'db', :'next') AND pid <> pg_backend_pid() \g /dev/null
BEGIN;
ALTER DATABASE :"db" RENAME TO :"old";
ALTER DATABASE :"next" RENAME TO :"db";
COMMIT;
SQL
restored=1
echo "Datos restaurados desde $file."
echo "Si la copia es de una versión anterior de Moni, ejecuta: make migrate"
sql <<<"DROP DATABASE :\"old\";" ||
  echo "Quedó una base «_anterior» sin borrar. La próxima restauración te dirá cómo quitarla." >&2
