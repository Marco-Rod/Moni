# AGENTS.md

Guía para cualquier agente (o persona) que trabaje en este repo. Léela completa antes de escribir código. Si algo contradice una decisión de producto aprobada, manda la documentación versionada de `docs/` y el registro de decisiones; no infieras requisitos desde conversaciones resumidas.

## Qué es el proyecto
Moni es una aplicación personal de finanzas con un asistente de IA local. El punto de partida es una experiencia personal/local para una persona. La arquitectura debe permitir evolucionar a multiusuario más adelante, pero **no se debe implementar complejidad multiusuario prematuramente**. Moneda principal: MXN. Idioma de interfaz, documentación y asistente: español de México.

## Fuente de verdad del producto
- `docs/README.md`: índice y reglas de documentación.
- `docs/product/`: visión, alcance y backlog priorizado.
- `docs/specs/`: requisitos y escenarios.
- `docs/architecture/`: diseño conceptual y restricciones técnicas.
- `docs/decisions/`: decisiones registradas (ADRs).
- `docs/planning/`: roadmap.
- Una decisión aprobada no implica que esté implementada.
- Una propuesta o capacidad futura no es autorización para construirla.
- Si documentación existente se contradice, identifica el conflicto y pide resolución; no elijas silenciosamente.

## Stack y estado
Consulta los archivos actuales del repositorio y los documentos de arquitectura antes de afirmar qué está implementado. No supongas que una tecnología o funcionalidad está lista porque aparece en una conversación, una rama o un plan. Mantén README, roadmap y documentación técnica sincronizados cuando una decisión de stack sea aprobada.

## Comandos
| Comando | Qué hace |
|---|---|
| `make up` / `make down` | Levanta / detiene servicios |
| `make test` | pytest con Postgres real |
| `make lint` / `make fmt` | ruff check+format / autoformato |
| `make typecheck` | mypy estricto |
| `make check` | lint + typecheck + test |
| `make migration m="..."` | Genera migración Alembic |
| `make migrate` | Aplica migraciones |

Usa los comandos definidos en el repositorio; verifica que existan antes de depender de ellos.

## Estructura esperada
```
backend/app/api/      routers FastAPI delgados
backend/app/models/   modelos SQLAlchemy
backend/app/services/ lógica de negocio
backend/app/schemas/  contratos Pydantic
backend/tests/        pruebas
docs/                 producto, arquitectura, decisiones y especificaciones
infra/                scripts de infraestructura
```
La lógica de negocio va en servicios, no en routers ni modelos.

## Reglas inviolables
1. Dinero = `Decimal` / `NUMERIC`. Nunca `float`.
2. Todo dato financiero debe respetar el aislamiento de propietario definido por la arquitectura. En la etapa personal no introducir roles, invitaciones o permisos compartidos sin requisito aprobado.
3. El LLM no calcula. Python/backend calcula totales, intereses, ratios y proyecciones; el modelo interpreta cifras calculadas. Ver `docs/decisions/0002-llm-no-calcula.md`.
4. Sin text-to-SQL libre. El asistente accede a datos mediante funciones predefinidas y autorizadas.
5. Privacidad: no enviar datos financieros a APIs externas sin una decisión explícita y aprobada. No incluir secretos ni datos reales en el repo, logs o fixtures.
6. Todo cambio de esquema requiere migración Alembic con downgrade funcional. Nunca editar una migración ya integrada.
7. No modificar `.env`, secretos, migraciones integradas ni reglas de CI/ramas sin autorización explícita.
8. Si una decisión importante no está documentada, crear o actualizar ADR en `docs/decisions/` en el mismo PR.
9. No registrar pagos por vencimiento o domiciliación sin confirmación explícita del usuario.
10. No duplicar ingresos/gastos al registrar capital de préstamos, pagos de capital o pagos de tarjetas.

## Flujo de trabajo
1. Lee este archivo y los documentos pertinentes.
2. Para una funcionalidad no trivial, actualiza o crea una especificación en `docs/specs/` con escenarios y criterios de aceptación; espera aprobación humana.
3. Rama desde `main`: `feat/<n>-descripcion`, `fix/<n>-...`, `docs/<n>-...`.
4. Commits convencionales: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
5. Escribe pruebas junto con el código. Corre `make check` cuando haya cambios de código.
6. Abre PR con resumen, pruebas y notas para quien continúe.
7. Un agente distinto del autor revisa cambios no triviales. El humano aprueba el merge.
8. Nunca push directo a `main`. Nunca hacer merge propio.

## Definición de terminado
- [ ] Cumple criterios de aceptación aprobados.
- [ ] `make check` verde cuando aplique.
- [ ] Pruebas cubren caso feliz y errores relevantes.
- [ ] Migración incluida y reversible si cambia esquema.
- [ ] Docs/ADR/roadmap actualizados.
- [ ] PR revisado y aprobado por el responsable humano.

## Traspaso entre agentes
Al detenerte, deja en PR/issue: qué quedó hecho, qué falta, decisiones tomadas, problemas conocidos y siguiente paso concreto. Quien continúe debe poder trabajar solo con el repositorio.

## Asistente de IA
- Responder con datos provistos por funciones del backend y fuentes autorizadas.
- Si falta un dato, decirlo; no inventar cifras.
- Los cálculos financieros pertenecen al backend.
- No ejecutar acciones financieras ni modificar registros sin confirmación explícita.
- La IA explica, analiza y propone; no sustituye la gestión ni la decisión del usuario.
