# Entorno de pruebas

Las pruebas que necesitan base de datos usan un PostgreSQL propio, el proyecto Compose `moni-test`. No comparte volumen, red, bases ni credenciales con desarrollo, y no publica puertos.

## Tipos de prueba

| Carpeta en `backend/tests/` | Comando | Necesita |
|---|---|---|
| `unit/` | `make test-unit` | Nada: ni PostgreSQL ni variables |
| `integration/` | `make test-integration` | Clúster de pruebas, con el rol `moni_test` |
| `migrations/` | `make test-migrations` | Clúster de pruebas, con el rol `moni_test_admin` |

`make check` corre las validaciones rápidas y las unitarias. `make check-full` agrega integración y migraciones. `pytest` a secas, como en el CI, corre solo las unitarias.

Sin el entorno configurado, las pruebas de integración y migraciones fallan; no se omiten. Tampoco encienden PostgreSQL: si está apagado, piden ejecutar `make test-db-up`.

## Primera vez

```bash
cp .env.test.example .env.test   # cambia las contraseñas y pon un UUID en TEST_ENV_ID
make test-db-up
make test-db-init
```

`test-db-init` prepara el clúster y comprueba los permisos de cada rol. Se puede repetir: conserva los datos y corrige atributos de rol y contraseñas. Ejecútalo también cuando cambien los archivos de `infra/db/test/`.

## Comandos

| Comando | Qué hace |
|---|---|
| `make test-db-up` | Inicia el clúster |
| `make test-db-init` | Ejecuta el bootstrap y lo verifica |
| `make test-db-prepare` | Recrea `moni_test` con las migraciones actuales; borra sus datos. `make test-integration` lo ejecuta solo |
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
| `moni_test` | Base normal de pruebas, con las tablas de la app |
| `moni_test_template` | Plantilla de las bases temporales `moni_test_tmp_<uuid>`, con pgvector y permisos listos. Es de `moni_test_admin`, para que solo ese rol pueda copiarla |

## Identidad del entorno

Cada base guarda en `moni_test_env.marker` el `TEST_ENV_ID`, el `system_identifier` del clúster y su propio nombre. Las temporales conservan el de la plantilla, que indica su origen. Antes de tocar roles o bases, el bootstrap revisa el marcador de `postgres` y se detiene si no coincide, o si falta y el clúster ya contiene otras bases. Después revisa el marcador y el propietario de cada base antes de cambiarla, y rechaza una sin marcador que ya tenga tablas.

Si cambias `TEST_ENV_ID` a propósito, ejecuta `make test-db-reset CONFIRM=moni-test`. Si cambias `TEST_BOOTSTRAP_PASSWORD`, también: PostgreSQL solo la lee al crear el volumen.

## Escribir pruebas

- **Integración:** usa los fixtures `session` o `client`. Cada prueba corre en una transacción que se revierte al terminar, aunque el código haga `commit()`. No uses `drop_all()`.
- **Migraciones:** usa `temporary_engine`, que entrega una base recién creada, y pasa la conexión a Alembic con `config.attributes["connection"]`.

`migrated_connection` entrega una base temporal con todas las migraciones aplicadas.

## Cómo se prepara `moni_test`

1. `api_migrations` genera el SQL de las migraciones, sin conectarse a `moni_test`.
2. `db_init` confirma la identidad del clúster, recrea la base y aplica ese SQL.

Así la credencial de bootstrap nunca llega al código de la app. Las tablas son de `moni_test_admin`, que no puede conectarse a esta base, y `moni_test` solo puede leer y escribir datos.

Las migraciones deben funcionar sin conexión (`alembic upgrade head --sql`): para cargar datos, usa `op.bulk_insert` o `op.execute`, no consultas que lean resultados.

## Bases temporales huérfanas

Si `test-db-init` o una prueba se interrumpe, puede quedar una base `moni_test_tmp_*`. Tampoco se borra una base si antes no se confirman su nombre, propietario, marcador y clúster, o si tiene sesiones abiertas. Para verlas:

```bash
docker compose -p moni-test -f docker-compose.test.yml --env-file .env.test exec db_test psql -U moni_test_bootstrap -d postgres -c "\\l moni_test_tmp_*"
```

Revisa cada una y bórrala con `DROP DATABASE` en esa misma consola, o reinicia todo el entorno con `test-db-reset`.
