#!/usr/bin/env bash
# Comprueba con conexiones reales los privilegios mínimos de cada rol.
set -euo pipefail
: "${PGHOST:?}" "${TEST_ENV_ID:?}" "${TEST_ADMIN_PASSWORD:?}" "${TEST_USER_PASSWORD:?}"

admin() { PGPASSWORD="$TEST_ADMIN_PASSWORD" psql -X -qAt -v ON_ERROR_STOP=1 -v VERBOSITY=sqlstate -U moni_test_admin -d "$1" -c "$2"; }
user() { PGPASSWORD="$TEST_USER_PASSWORD" psql -X -qAt -v ON_ERROR_STOP=1 -v VERBOSITY=sqlstate -U moni_test -d "$1" -c "$2"; }
fail() { echo "FALLA: $1" >&2; exit 1; }
allowed() { local what=$1; shift; "$@" >/dev/null || fail "$what"; echo "ok: $what"; }
denied() { # Solo cuenta el rechazo por permisos (42501) o al conectar, no cualquier error.
  local what=$1 out; shift
  if out=$("$@" 2>&1); then fail "$what: se permitió"; fi
  [[ "$out" == *"ERROR:  42501"* || "$out" == *"FATAL:  permission denied for database"* ]] || fail "$what: $out"
  echo "ok: $what"
}
marker="SELECT 1/count(*) FROM moni_test_env.marker m WHERE m.env_id = '$TEST_ENV_ID'"
physical="$marker AND m.system_identifier = (SELECT system_identifier::text FROM pg_control_system())"

allowed "moni_test lee el marcador del entorno" user moni_test "$marker"
allowed "moni_test usa pgvector" user moni_test "SELECT '[1,2]'::vector"
denied "moni_test no crea tablas" user moni_test "CREATE TABLE prohibida (id int)"
denied "moni_test no crea tablas temporales" user moni_test "CREATE TEMP TABLE prohibida (id int)"
denied "moni_test no crea bases" user moni_test "CREATE DATABASE moni_test_prohibida"
denied "moni_test no crea roles" user moni_test "CREATE ROLE moni_test_prohibido"
denied "moni_test no instala extensiones" user moni_test "CREATE EXTENSION pg_stat_statements"
denied "moni_test no entra a la base de mantenimiento" user postgres "SELECT 1"
allowed "moni_test_admin verifica la identidad del clúster" admin postgres "$physical"
denied "moni_test no entra a la plantilla" user moni_test_template "SELECT 1"
allowed "la plantilla es de moni_test_admin y no es pública" admin postgres \
  "SELECT 1/count(*) FROM pg_database WHERE datname = 'moni_test_template' AND NOT datistemplate AND pg_get_userbyid(datdba) = 'moni_test_admin'"
denied "moni_test_admin no entra a moni_test" admin moni_test "SELECT 1"
denied "moni_test_admin no crea roles" admin postgres "CREATE ROLE moni_test_prohibido"

tmp="moni_test_tmp_$(tr -d - </proc/sys/kernel/random/uuid)"
allowed "moni_test_admin crea una base temporal" admin postgres "CREATE DATABASE $tmp TEMPLATE moni_test_template"
allowed "moni_test_admin aplica los permisos de la base" admin postgres \
  "REVOKE ALL ON DATABASE $tmp FROM PUBLIC; GRANT CONNECT ON DATABASE $tmp TO moni_test"
allowed "la base temporal hereda el marcador de la plantilla" admin "$tmp" "$physical AND m.database_name = 'moni_test_template'"
allowed "moni_test_admin crea tablas con vector" admin "$tmp" "CREATE TABLE t (id serial, v vector(2))"
allowed "moni_test hereda permisos de lectura y escritura" user "$tmp" \
  "INSERT INTO t (v) VALUES ('[1,2]'); UPDATE t SET v = '[2,1]'; SELECT * FROM t; DELETE FROM t"
denied "moni_test no crea tablas temporales en la base temporal" user "$tmp" "CREATE TEMP TABLE prohibida (id int)"
denied "moni_test no hace DDL en la base temporal" user "$tmp" "DROP TABLE t"
denied "moni_test_admin no instala extensiones que exigen superusuario" admin "$tmp" "CREATE EXTENSION pg_stat_statements"
denied "moni_test_admin no altera el marcador" admin "$tmp" "DELETE FROM moni_test_env.marker"
# Si la identidad no coincide, el script termina antes y la base se conserva para revisarla.
allowed "la identidad se confirma antes de borrar" admin "$tmp" "$physical"
allowed "moni_test_admin borra su base temporal" admin postgres "DROP DATABASE $tmp"

echo "Privilegios verificados."
