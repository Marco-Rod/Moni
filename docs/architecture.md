# Arquitectura

```
[Frontend React/Vite] → [FastAPI api] → [PostgreSQL + pgvector]
                  │
                  └──→ [Ollama] (chat + embeddings)
```

## Capas del backend
- `api/`: routers delgados
- `services/`: lógica de negocio y cálculos financieros (puros y testeables)
- `models/`: SQLAlchemy
- `ai/` (futuro): cliente Ollama, construcción de contexto, RAG, herramientas de solo lectura

## Errores de la API
- `422`: `{"detail": [{"field": "current_balance", "message": "Debe ser mayor que 0."}]}`. Los mensajes están en español y listos para mostrarse; `field` es `null` si el error no es de un campo.
- `404`: `{"detail": "No se encontró la deuda."}`. Es la misma respuesta si el registro es de otro usuario.
- `409`: `{"detail": "Esta deuda ya está liquidada."}`. La petición es válida, pero no con los datos actuales.
- Los importes y tasas se envían y reciben como texto decimal; un número JSON se rechaza.

## Lista de deudas
`GET /debts` acepta `search`, `creditor_id`, `custom_creditor_name`, `status` (`active`, `overdue` o `settled`) y `sort`, combinables. Devuelve las deudas, el total calculado en el backend, `filtered` y `has_debts`.

- La búsqueda ignora mayúsculas y acentos.
- «Hoy» es la fecha de Ciudad de México.
- Orden inicial: activas sin fecha, activas por fecha próxima y vencidas, de la más antigua a la más reciente.
- Al ordenar por fecha límite, las deudas sin fecha van siempre al final.
- Las liquidadas solo aparecen con `status=settled`. Si todas lo están, `items` viene vacío y `has_debts` es verdadero.

## Abonos
`/debts/{id}/payments` permite consultar y registrar; `/debts/{id}/payments/{payment_id}`, corregir (`PATCH`) y eliminar (`DELETE`).

- Registrar y corregir devuelven el abono y la deuda con su saldo nuevo.
- `request_id` es obligatorio al registrar. Repetir la petición devuelve el mismo abono; con otros datos, o si el abono ya se eliminó, responde `409`.
- Reglas y decisiones: [especificación](specs/debt-mvp-02-payments.md) y [ADR-0009](decisions/0009-debt-payments.md), que se integran en #42.

## Flujo del asistente (fase 3+)
1. Usuario pregunta.
2. Backend calcula el resumen financiero relevante (servicios).
3. (Fase 4) Recupera fragmentos de conocimiento por similitud (pgvector).
4. Arma el prompt: system estricto + cifras calculadas + fragmentos + pregunta.
5. Ollama responde; se guarda en historial.
