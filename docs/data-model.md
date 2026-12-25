# Modelo de datos

Fuente de verdad: `backend/app/models/`. Este documento resume la intención.

| Tabla | Propósito |
|---|---|
| users | Usuario y moneda base. Hoy hay uno solo, el local (ADR-0007) |
| categories | Categorías de ingreso/gasto por usuario |
| transactions | Ingresos y gastos (`nature`: fixed/variable/extra) |
| recurring_obligations | Pagos mensuales (luz, agua, internet…) con día de vencimiento |
| creditor_institutions | Catálogo fijo de bancos y financieras ([fuentes](creditor-catalog.md), ADR-0006) |
| debts | Deudas propias pendientes: acreedor del catálogo o escrito en «Otros», saldo mayor que cero y datos opcionales |
| budgets | Límite mensual por categoría (`month` = día 1) |
| knowledge_documents / knowledge_chunks | Conocimiento para RAG (embeddings `vector(1024)`) |

## Convenciones
- PK UUID; `created_at` / `updated_at` con zona horaria
- Dinero `NUMERIC(14,2)`; tasas `NUMERIC(7,4)` en porcentaje anual
- Enums guardados como texto con CHECK (no enums nativos de Postgres) para facilitar migraciones
- `user_id` en toda tabla de datos del usuario; `knowledge_documents.user_id` NULL = global; `creditor_institutions` es común y no lo lleva
- Las deudas no guardan moneda: MXN es la única del MVP-01
- El estado de una deuda (activa/vencida) se calcula con el saldo y la fecha límite; no se guarda
