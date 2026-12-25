# Roadmap propuesto: módulo de deudas

Estado: propuesta de secuencia; no es compromiso de fechas ni autorización de implementación. Cada etapa debe convertirse en issues pequeños con criterios de aceptación y pruebas.

## Etapa 0 — Validación de dominio y contratos

- Revisar documentación general del módulo.
- Validar el diseño técnico contra cuentas, movimientos y tarjetas.
- Resolver decisiones pendientes para pagos: fuente de verdad del saldo, política de correcciones, redondeo y distribución.
- Definir invariantes y casos de prueba para cada etapa.

**Salida:** especificación y diseño técnico aprobados antes de implementar cada capacidad.

## Etapa 1 — MVP-01: registro y consulta de deudas

**Estado funcional: aprobado; API y pantalla implementadas.**

- Registrar nuevas deudas propias pendientes con saldo mayor que cero.
- Solo MXN; acreedor obligatorio mediante catálogo fijo de instituciones que operan en México u opción «Otros».
- Saldo pendiente obligatorio; demás datos opcionales.
- Consultar, buscar, filtrar y ordenar deudas.
- Mostrar total general o total de resultados filtrados.
- Estados temporales automáticos: activa y vencida.
- Editar datos, incluido acreedor y saldo; eliminar con confirmación.
- No incluye pagos, cálculo de intereses, deudas liquidadas ni préstamos otorgados.

**Documentos:** [alcance](../product/debt-mvp-01-scope.md), [especificación](../specs/debt-mvp-01.md), [criterios de aceptación](../specs/debt-mvp-01-acceptance.md), [ADR-0004](../decisions/0004-debt-mvp-01.md).

**Criterio de salida:** todos los criterios de aceptación de MVP-01 pasan; migraciones y pruebas están revisadas; la entrega recibe aprobación del responsable de producto.

## Etapa 2 — Pagos y consistencia

**Primera parte aprobada:** abonos y deudas liquidadas ([MVP-02](../specs/debt-mvp-02-payments.md)). Lo demás sigue sin alcance aprobado.

- Pagos completos, parciales, variables y anticipados.
- Cuenta de origen opcional y efectivo sin cuenta.
- Pagos individuales o agrupados.
- Confirmación explícita; nunca registrar por calendario/domiciliación.
- Diferencias y motivos.
- Corrección/eliminación y corrección de fecha.
- Distribución manual cuando se conozca.
- Integración transaccional con cuentas/movimientos.
- Trazabilidad de cambios de saldo y pagos.

**Criterio de salida:** los escenarios de pago y corrección no producen saldos ni movimientos duplicados.

## Etapa 3 — Intereses, condiciones e historial

- Tasas y condiciones con vigencia.
- Cálculos deterministas solo con información suficiente.
- Ajustes manuales.
- Estimado versus confirmado.
- Historial de pagos, intereses, condiciones y cambios.
- Deudas liquidadas/reactivadas.

**Criterio de salida:** explicar saldo e historial con datos y supuestos verificables.

## Etapa 4 — Seguimiento y resumen

- Pagos esperados y vencimientos.
- Avisos internos básicos.
- Resumen de saldo total y próximos compromisos.
- Reportes básicos por obligación y acreedor.

**Criterio de salida:** usuario identifica obligaciones próximas y situación general sin revisar cada registro manualmente.

## Etapa 5 — Préstamos recibidos y otorgados

- Préstamos recibidos con clasificación propia.
- Préstamos otorgados como cuentas por cobrar.
- Reglas de capital versus ingreso/gasto.
- Intereses y distribución cuando haya datos.
- Varias exhibiciones como extensión si el núcleo ya está estable.

**Criterio de salida:** capital recibido/entregado/recuperado no se contabiliza erróneamente como ingreso o gasto.

## Etapa 6 — Extensiones posteriores

Orden sugerido sujeto a valor y dependencias:
1. MSI y relación con tarjetas.
2. Multimoneda en pagos de deudas.
3. Reestructuración/refinanciamiento y periodos de gracia.
4. Simulaciones avalancha/bola de nieve.
5. Documentos y comprobantes por deuda/abono (prioridad baja explícita).
6. Participantes múltiples, codeudores y garantías (prioridad baja).
7. Administración independiente de catálogos/configuraciones mediante permisos o herramienta administrativa, si se justifica.
8. Seguros, cobranza, buró, disputas, cesiones y otras funciones especializadas.

## Requisitos transversales para cada etapa

- Pruebas unitarias de reglas y cálculos.
- Pruebas de integración con PostgreSQL y movimientos.
- Pruebas de regresión para transferencias, cuentas, tarjetas y reportes.
- Migraciones Alembic reversibles cuando cambie el esquema.
- Precisión Decimal/NUMERIC.
- Logs sin datos financieros sensibles innecesarios.
- Criterios de aceptación verificables.
- Revisión humana y aprobación antes de continuar a la siguiente etapa.
