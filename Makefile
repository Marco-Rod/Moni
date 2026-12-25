.PHONY: help up down logs build test test-unit test-integration test-migrations lint fmt typecheck front-check check check-full migrate migration backup restore psql pull-models \
	test-db-check test-db-up test-db-init test-db-prepare test-db-status test-db-down test-db-reset

# Las validaciones rápidas no levantan PostgreSQL. Con LOCAL=1 tampoco usan Docker:
# requiere Python 3.12 con `pip install -e "backend[dev]"` y `npm ci` en frontend/.
ifeq ($(LOCAL),1)
API_RUN = cd backend &&
WEB_RUN = cd frontend &&
else
API_RUN = docker compose run --rm --no-deps api
WEB_RUN = docker compose run --rm --no-deps web
endif

# Entorno de pruebas: proyecto, archivo y variables fijos, para no alcanzar nunca el de desarrollo.
TEST_COMPOSE = docker compose -p moni-test -f docker-compose.test.yml --env-file .env.test

help:            ## Lista de comandos
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "%-16s %s\n", $$1, $$2}'

up:              ## Levanta todos los servicios
	docker compose up -d --build

down:            ## Detiene los servicios
	docker compose down

logs:            ## Logs de la API
	docker compose logs -f api

build:           ## Reconstruye imágenes
	docker compose build

test: test-unit test-integration test-migrations  ## Suite completa (requiere el entorno de pruebas)

test-unit:       ## Pruebas unitarias, sin PostgreSQL
	$(API_RUN) pytest tests/unit

test-integration: test-db-prepare  ## Pruebas de integración, con moni_test recién creada
	$(TEST_COMPOSE) run --rm --no-deps --build api_test pytest tests/integration

test-migrations: test-db-check ## Pruebas de migraciones, en bases temporales
	$(TEST_COMPOSE) run --rm --no-deps --build api_migrations pytest tests/migrations

lint:            ## ruff (lint + formato en modo check)
	$(API_RUN) sh -c "ruff check . && ruff format --check ."

fmt:             ## Formatea el código
	$(API_RUN) sh -c "ruff check --fix . && ruff format ."

typecheck:       ## mypy
	$(API_RUN) mypy app

front-check:     ## Typecheck, pruebas y build del frontend
	$(WEB_RUN) sh -c "npm run typecheck && npm test && npm run build"

check: lint typecheck test-unit front-check  ## Validaciones rápidas, sin PostgreSQL (LOCAL=1: sin Docker)

check-full: check test-integration test-migrations  ## check + integración + migraciones

migrate:         ## Aplica migraciones
	docker compose run --rm api alembic upgrade head

migration:       ## Genera migración: make migration m="descripcion"
	docker compose run --rm api alembic revision --autogenerate -m "$(m)"

backup:          ## Copia tus datos en backups/, solo en este equipo
	@infra/db/backup.sh

restore:         ## DESTRUCTIVO: reemplaza tus datos por una copia (FILE=backups/... CONFIRM=moni)
	@CONFIRM="$(CONFIRM)" infra/db/restore.sh "$(FILE)"

psql:            ## Consola de Postgres
	docker compose exec db psql -U $${POSTGRES_USER:-finanzas} -d $${POSTGRES_DB:-finanzas}

pull-models:     ## Descarga modelos de Ollama definidos en .env
	@set -a; . ./.env; set +a; \
	docker compose exec ollama ollama pull $$LLM_MODEL && \
	docker compose exec ollama ollama pull $$EMBEDDING_MODEL

# Las pruebas no encienden PostgreSQL por su cuenta: hacerlo es un paso explícito.
test-db-check:
	@health=$$($(TEST_COMPOSE) ps --format '{{.Health}}' db_test) || \
	{ echo "No se pudo consultar el entorno de pruebas: revisa Docker y .env.test"; exit 1; }; \
	[ "$$health" = healthy ] || \
	{ echo "El PostgreSQL de pruebas está apagado o aún no está listo. Ejecuta: make test-db-up"; exit 1; }

test-db-up:      ## Inicia el PostgreSQL de pruebas
	$(TEST_COMPOSE) up -d --wait db_test

test-db-init:    ## Prepara roles, bases y permisos de pruebas, y los verifica (repetible)
	$(TEST_COMPOSE) run --rm db_init

# El esquema pasa por un archivo para que un fallo de Alembic detenga el proceso.
test-db-prepare: test-db-check ## Recrea la base moni_test con las migraciones actuales (borra sus datos)
	@$(TEST_COMPOSE) --profile tools build api_migrations
	@sql=$$(mktemp) && trap 'rm -f "$$sql"' EXIT && \
	$(TEST_COMPOSE) run --rm --no-deps -T api_migrations alembic upgrade head --sql > "$$sql" && \
	$(TEST_COMPOSE) run --rm --no-deps -T --entrypoint bash db_init /bootstrap/prepare.sh < "$$sql"

test-db-status:  ## Estado del entorno de pruebas
	$(TEST_COMPOSE) ps -a

test-db-down:    ## Detiene el entorno de pruebas y conserva sus datos
	$(TEST_COMPOSE) down

test-db-reset:   ## DESTRUCTIVO: borra los datos de pruebas (exige CONFIRM=moni-test)
	@[ "$(CONFIRM)" = "moni-test" ] || { echo "Borra el volumen de pruebas. Repite con CONFIRM=moni-test"; exit 1; }
	$(TEST_COMPOSE) down --volumes
