# 0006. Catálogo de acreedores y borrado de deudas

- Fecha: 2026-12-25
- Estado: aceptada

## Contexto
ADR-0004 aprobó el alcance de MVP-01, pero dejó abiertos el esquema, la forma de versionar el catálogo y la política de borrado.

## Decisión
- El catálogo vive en la tabla `creditor_institutions`, con una clave estable (`code`), nombre y tipo. Se cargará mediante una migración.
- Una deuda apunta a una institución del catálogo o guarda en `custom_creditor_name` el nombre escrito en «Otros». La base de datos exige exactamente uno de los dos.
- Las deudas no guardan moneda, porque MXN es la única del MVP-01, y los pagos no tienen tabla hasta que se apruebe su alcance.
- La base de datos impide eliminar una institución en uso (`ON DELETE RESTRICT`).
- El estado activa/vencida se calcula; no se guarda.
- Eliminar una deuda borra su registro (borrado físico).

## Consecuencias
- Corregir el nombre de una institución se refleja en todas sus deudas.
- Lo escrito en «Otros» nunca modifica el catálogo.
- Una deuda eliminada no se puede recuperar. Al incorporar pagos habrá que revisar esta política, porque necesitarán trazabilidad.
- Las instituciones incluidas, sus fuentes y cómo actualizarlas están en [`creditor-catalog.md`](../creditor-catalog.md).
