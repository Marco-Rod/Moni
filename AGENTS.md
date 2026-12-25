# AGENTS.md

Guía para cualquier agente (o persona) que trabaje en este repo. Léela completa antes de escribir código. Si algo contradice una decisión de producto aprobada, manda la documentación versionada de `docs/` y el registro de decisiones; no infieras requisitos desde conversaciones resumidas.

## Qué es el proyecto
Moni es una aplicación personal de finanzas con un asistente de IA local. El punto de partida es una experiencia personal/local para una persona. La arquitectura debe permitir evolucionar a multiusuario más adelante, pero **no se debe implementar complejidad multiusuario prematuramente**. Moneda principal: MXN. Idioma de interfaz, documentación y asistente: español de México.

## Fuente de verdad del producto
- `docs/README.md`: índice y reglas de documentación.
- `docs/product/`: visión ([`vision.md`](docs/product/vision.md)), alcance y backlog priorizado.
- `docs/specs/`: requisitos y escenarios.
- `docs/architecture/`: diseño conceptual y restricciones técnicas.
- `docs/decisions/`: decisiones registradas (ADRs).
- `docs/planning/`: roadmap.
- Una decisión aprobada no implica que esté implementada.
- Una propuesta o capacidad futura no es autorización para construirla.
- Si documentación existente se contradice, identifica el conflicto y pide resolución; no elijas silenciosamente.

## Stack
- Backend: Python 3.12, FastAPI, SQLAlchemy 2 (sync por ahora), Alembic, Pydantic v2
- BD: PostgreSQL 16 + pgvector
- IA: Ollama (chat `qwen2.5:7b`, embeddings `bge-m3`, configurables por `.env`)
- Infra: Docker Compose
- Frontend: React 18 + TypeScript + Vite + Tailwind 4 + TanStack Query (ADR 0005)

## Stack y estado
Consulta los archivos actuales del repositorio y los documentos de arquitectura antes de afirmar qué está implementado. No supongas que una tecnología o funcionalidad está lista porque aparece en una conversación, una rama o un plan. Mantén README, roadmap y documentación técnica sincronizados cuando una decisión de stack sea aprobada.

## Comandos
| Comando | Qué hace |
|---|---|
| `make up` / `make down` | Levanta / detiene servicios |
| `make test-unit` | Pruebas unitarias, sin PostgreSQL |
| `make test-integration` | `test-db-prepare` + pruebas de integración |
| `make test-migrations` | Pruebas de migraciones en bases temporales |
| `make test` | Unitarias, integración y migraciones |
| `make test-db-up` / `-init` / `-status` / `-down` | PostgreSQL de pruebas (ver `docs/testing.md`) |
| `make test-db-prepare` | Recrea `moni_test` con las migraciones actuales (borra sus datos) |
| `make test-db-reset CONFIRM=moni-test` | **Destructivo:** borra los datos de pruebas |
| `make lint` / `make fmt` | ruff check+format / autoformato |
| `make typecheck` | mypy estricto (backend) |
| `make front-check` | typecheck, pruebas y build del frontend |
| `make check` | lint + typecheck + test-unit + front-check, sin PostgreSQL (`LOCAL=1`: sin Docker) |
| `make check-full` | `check` + integración + migraciones |
| `make migration m="..."` | Genera migración Alembic |
| `make migrate` | Aplica migraciones |
| `make backup` | Copia los datos de desarrollo en `backups/` |
| `make restore FILE=... CONFIRM=moni` | **Destructivo:** reemplaza los datos de desarrollo por una copia |

Usa los comandos definidos en el repositorio; verifica que existan antes de depender de ellos.

## Estructura esperada
```
backend/app/api/      routers FastAPI delgados
backend/app/models/   modelos SQLAlchemy
backend/app/services/ lógica de negocio
backend/app/schemas/  contratos Pydantic
backend/tests/        pruebas
frontend/src/         React (lib/ utilidades, App.tsx; agregar components/, pages/, hooks/ según crezca)
docs/                 producto, arquitectura, decisiones, roadmap, specs
infra/                scripts de infraestructura
```
La lógica de negocio va en servicios, no en routers ni modelos.

## Reglas inviolables
1. **Dinero = `Decimal` / `NUMERIC(14,2)`. Nunca `float`.**
2. **Aislamiento de datos:** cada entidad debe tener un modelo de propiedad y acceso definido por la arquitectura. No imponer `user_id` indiscriminadamente a todas las tablas. Las consultas deben respetar el aislamiento correspondiente. La etapa inicial es personal/local; no introducir roles, invitaciones ni permisos compartidos sin un requisito aprobado.
3. **El LLM no calcula.** Python/backend calcula totales, ratios, intereses y proyecciones; el modelo solo recibe cifras ya calculadas e interpreta. Ver `docs/decisions/0002-llm-no-calcula.md`.
4. **Sin text-to-SQL libre.** El asistente solo accede a datos mediante funciones predefinidas, autorizadas y de solo lectura.
5. **Frontend:** la API manda dinero como string decimal; el frontend solo lo formatea, nunca hace aritmética monetaria con `number`. Datos del servidor con TanStack Query; sin librerías de estado global ni de UI nuevas sin ADR.
6. **Privacidad:** no enviar datos financieros a APIs o servicios externos sin una decisión explícita y aprobada. No incluir secretos ni datos reales en el repo, logs o fixtures.
7. **Migraciones:** todo cambio de esquema = migración Alembic con `downgrade` funcional. Nunca editar una migración ya integrada.
8. **No modificar** `.env`, secretos, migraciones integradas ni reglas de CI/ramas sin autorización explícita en el issue.
9. Si una decisión importante no está documentada, crea o actualiza un ADR en `docs/decisions/` en el mismo PR.
10. No registrar pagos por vencimiento o domiciliación sin confirmación explícita del usuario.
11. No duplicar ingresos/gastos al registrar capital de préstamos, pagos de capital o pagos de tarjetas.

## Flujo de trabajo
### Gestión de trabajo
- Antes de implementar, partir de un issue con criterios de aceptación claros.
- Si el issue es ambiguo o demasiado grande (aproximadamente más de 400 líneas de trabajo/cambio), solicitar su división en tareas más pequeñas antes de implementar.

1. Lee este archivo y los documentos pertinentes.
2. Para una funcionalidad no trivial, actualiza o crea una especificación en `docs/specs/` con escenarios y criterios de aceptación; espera aprobación humana.
3. Rama desde `main`: `feat/<n>-descripcion`, `fix/<n>-...`, `docs/<n>-...`.
4. Commits convencionales: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
5. Escribe pruebas junto con el código. Corre `make check` cuando haya cambios de código.
6. Abre PR con resumen, pruebas y notas para quien continúe.
7. Un agente **distinto** del autor revisa cambios no triviales con la checklist de la plantilla. El humano aprueba el merge.
8. Nunca push directo a `main`. Nunca hacer merge propio.

### Pull requests
- Mantener la plantilla completa del PR.
- Incluir las secciones de resumen, pruebas, notas relevantes y «Notas para quien continúe».
- No sustituir la plantilla completa por una descripción simplificada.

## Definición de terminado
- [ ] Cumple criterios de aceptación aprobados.
- [ ] `make check` verde cuando aplique; `make check-full` si toca base de datos.
- [ ] Pruebas cubren caso feliz y errores relevantes.
- [ ] Migración incluida y reversible si cambia esquema.
- [ ] Docs/ADR/roadmap actualizados.
- [ ] PR revisado por un agente distinto del autor y aprobado por el responsable humano.

## Traspaso entre agentes
Al detenerte, deja en PR/issue: qué quedó hecho, qué falta, decisiones tomadas, problemas conocidos y siguiente paso concreto. Quien continúe debe poder trabajar solo con el repositorio.

## Asistente de IA
- Responder solo con datos provistos por funciones del backend y fuentes autorizadas; no inventar cifras.
- Los cálculos financieros pertenecen al backend; el modelo interpreta cifras ya calculadas.
- No ejecutar acciones financieras ni modificar registros sin confirmación explícita del usuario.
- No enviar información financiera a servicios externos sin aprobación expresa.
- La IA explica, analiza y propone; no sustituye la gestión ni la decisión del usuario.
- Citar los conceptos del glosario cuando corresponda.
- Cada cambio de modelo o prompt debe validarse con el conjunto de evaluaciones definido para el proyecto.
