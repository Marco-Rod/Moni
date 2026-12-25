# Entorno de pruebas

Las pruebas que necesitan base de datos usan un PostgreSQL propio, el proyecto Compose `moni-test`. No comparte volumen, red, bases ni credenciales con desarrollo, y no publica puertos.

> Estado: el clúster, sus roles y permisos están listos. Las pruebas de integración y de migraciones todavía no existen (issue #4).

## Primera vez

```bash
cp .env.test.example .env.test   # cambia las contraseñas y pon un UUID en TEST_ENV_ID
make test-db-up
make test-db-init
```

`test-db-init` prepara el clúster y comprueba los permisos de cada rol. Se puede repetir: conserva los datos y corrige atributos de rol y contraseñas.

## Comandos

| Comando | Qué hace |
|---|---|
| `make test-db-up` | Inicia el clúster |
| `make test-db-init` | Ejecuta el bootstrap y lo verifica |
| `make test-db-status` | Muestra el estado |
| `make test-db-down` | Detiene el clúster y conserva los datos |
| `make test-db-reset CONFIRM=moni-test` | **Destructivo:** borra el volumen de pruebas. Después repite `up` e `init` |

## Roles

| Rol | Uso | Límites |
|---|---|---|
| `moni_test_bootstrap` | Preparar el clúster | Superusuario; solo lo reciben `db_test` y `db_init` |
| `moni_test_admin` | Crear bases temporales y migrarlas | `CREATEDB`; sin acceso a `moni_test` |
| `moni_test` | Pruebas de integración | Solo lee y escribe datos; sin DDL |

## Bases

| Base | Contenido |
|---|---|
| `postgres` | Mantenimiento; aquí se conecta `moni_test_admin` |
| `moni_test` | Base normal de pruebas. Aún no tiene tablas: su preparación va en un issue aparte |
| `moni_test_template` | Plantilla de las bases temporales `moni_test_tmp_<uuid>`, con pgvector y permisos listos |

## Identidad del entorno

Cada base guarda en `moni_test_env.marker` el `TEST_ENV_ID` y el `system_identifier` del clúster. Antes de tocar roles o bases, el bootstrap revisa el marcador de `postgres` y se detiene si no coincide, o si falta y el clúster ya contiene otras bases. Después revisa el de cada base antes de cambiarla.

Si cambias `TEST_ENV_ID` a propósito, ejecuta `make test-db-reset CONFIRM=moni-test`. Si cambias `TEST_BOOTSTRAP_PASSWORD`, también: PostgreSQL solo la lee al crear el volumen.

## Bases temporales huérfanas

Si `test-db-init` o una prueba se interrumpe, puede quedar una base `moni_test_tmp_*`. No se borra automáticamente. Para verlas:

```bash
docker compose -p moni-test -f docker-compose.test.yml --env-file .env.test exec db_test psql -U moni_test_bootstrap -d postgres -c "\\l moni_test_tmp_*"
```

Revisa cada una y bórrala con `DROP DATABASE` en esa misma consola, o reinicia todo el entorno con `test-db-reset`.
