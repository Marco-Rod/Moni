# Moni

Sistema personal para llevar ingresos, gastos, obligaciones mensuales, deudas e ingresos extra, con un asistente local (Ollama) que explica, analiza y aconseja sobre *tus* números sin enviar datos a terceros.

> Estado: en desarrollo. Ya puedes llevar tus deudas en la web: registrarlas, abonarles, consultarlas, editarlas y eliminarlas. Faltan las demás partes de Moni y el asistente. Ver [`docs/roadmap.md`](docs/roadmap.md).

## Stack
FastAPI · SQLAlchemy 2 · Alembic · PostgreSQL 16 + pgvector · Ollama · Docker Compose · React · Vite · Tailwind · TanStack Query.

## Levantar el entorno local
Necesitas Git, Docker con Compose v2 y `make`. Deja libres los puertos 5173, 8000, 5432 y 11434.

```bash
git clone https://github.com/Marco-Rod/Moni.git && cd Moni
cp .env.example .env      # cambia la contraseña en POSTGRES_PASSWORD y en DATABASE_URL
make up                   # base de datos, API, web y Ollama
make migrate              # crea las tablas, el catálogo y el usuario local
curl localhost:8000/health/db   # {"status":"ok"}
```

| Qué | Dónde |
|---|---|
| Web | http://localhost:5173 (tus deudas) |
| API y su documentación | http://localhost:8000/docs |

- **Contraseña de la base:** elígela antes del primer `make up`, con letras y números. PostgreSQL solo la lee al crear sus datos.
- **Modelos de IA:** `make pull-models` los descarga y ocupan varios GB. Todavía no hacen falta, porque el asistente no existe.
- **Sin inicio de sesión:** Moni solo se abre desde tu equipo. No la expongas a tu red ni a internet ([ADR-0007](docs/decisions/0007-local-user.md)).

### Uso diario
```bash
make up       # iniciar
make down     # detener; conserva tus datos
make logs     # ver qué hace la API
```

Después de traer cambios con `git pull`:
```bash
make backup                       # por si algo sale mal
docker compose up -d --build -V   # -V renueva las dependencias de la web
make migrate
```

### Respaldar tus datos
Tus datos viven en un volumen de Docker. `docker compose down -v` lo borra.

```bash
make backup                                              # crea backups/moni-<fecha>.dump
make restore FILE=backups/moni-<fecha>.dump CONFIRM=moni  # reemplaza los datos actuales
```

- `restore` guarda antes una copia de lo que tienes. Si algo falla, tus datos no cambian.
- Para volver atrás después de un `git pull`, regresa también al código anterior: una copia no funciona con una versión de Moni más vieja que ella, y `make migrate` aplicaría otra vez los cambios.
- Las copias no van cifradas ni salen de tu equipo. Guarda alguna en otro disco: si el equipo falla, se pierden con él.
- No se borran solas; elimina las que ya no necesites.

## Pruebas
| Comando | Cuándo |
|---|---|
| `make check` | Antes de cualquier PR. No necesita PostgreSQL |
| `make check-full` | Si tocas la base de datos. Usa un PostgreSQL aparte, que se prepara una vez |

La preparación está en [`docs/testing.md`](docs/testing.md). No toca tus datos de desarrollo.

Para correr `make check` sin Docker, usa `make check LOCAL=1` con Python 3.12, `pip install -e "backend[dev]"` y `npm ci` en `frontend/`.

`make help` lista todos los comandos.

## Para humanos y agentes
Empieza por [`AGENTS.md`](AGENTS.md). El contexto vive en el repo: `docs/` y los issues de GitHub.

## Aviso
No es asesoría financiera profesional.
