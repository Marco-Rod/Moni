#!/usr/bin/env bash
# Copia la base de desarrollo en backups/. Se ejecuta en el equipo, con `make backup`.
set -euo pipefail
cd "$(dirname "$0")/../.."
umask 077 # Las copias contienen datos financieros: solo las lee quien las creó.

db() { docker compose exec -T db sh -c "$1"; }

if ! db 'pg_isready -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; then
  echo "La base de datos no responde. Ejecuta: make up" >&2
  exit 1
fi

mkdir -p backups
file="backups/${1:-moni}-$(date +%Y%m%d-%H%M%S).dump"
# Con otro nombre hasta comprobarla: una copia interrumpida no debe parecer válida.
partial="$file.$$.incompleta"
trap 'rm -f "$partial"' EXIT
db 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$partial"
db 'pg_restore --file=/dev/null' < "$partial"
mv -n "$partial" "$file" || true
if [ -e "$partial" ]; then
  echo "$file ya existe. Vuelve a intentarlo en un segundo." >&2
  exit 1
fi
echo "Copia guardada: $file"
