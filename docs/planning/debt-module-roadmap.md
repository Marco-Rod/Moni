# Roadmap propuesto: módulo de deudas

Estado: propuesta de secuencia; no es compromiso de fechas ni autorización de implementación. Cada etapa debe convertirse en issues pequeños con criterios de aceptación y pruebas.

## Etapa 0 — Validación de dominio y contratos

- Revisar esta documentación con el responsable de producto.
- Confirmar prioridades P0/P1/P2/P3.
- Revisar entidades y reglas con el modelo actual de cuentas, movimientos y tarjetas.
- Resolver decisiones pendientes: fuente de verdad del saldo, política de correcciones, redondeo y distribución.
- Definir invariantes y casos de prueba.

**Salida:** especificación aprobada y diseño técnico compatible con el modelo financiero global.

## Etapa 1 — Deudas básicas

- Alta, consulta y edición.
- Tipos básicos de obligación.
- Acreedor/persona, importe original, moneda y fechas.
- Estado pendiente de iniciar, activa, vencida y liquidada.
- Saldo actual y notas.
- Deuda sin intereses o con condiciones simples.

**Criterio de salida:** registrar y consultar obligaciones sin documentos obligatorios, con saldos coherentes.

## Etapa 2 — Pagos y consistencia

- Pagos completos, parciales, variables y anticipados.
- Cuenta de origen opcional y efectivo sin cuenta.
- Pagos individuales o agrupados.
- Confirmación explícita; nunca registrar por calendario/domiciliación.
- Diferencias y motivos.
- Corrección/eliminación y corrección de fecha.
- Distribución manual cuando se conozca.
- Integración transaccional con cuentas/movimientos.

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
7. Seguros, cobranza, buró, disputas, cesiones y otras funciones especializadas.

## Requisitos transversales para cada etapa

- Pruebas unitarias de reglas y cálculos.
- Pruebas de integración con PostgreSQL y movimientos.
- Pruebas de regresión para transferencias, cuentas, tarjetas y reportes.
- Migraciones Alembic reversibles cuando cambie el esquema.
- Precisión Decimal/NUMERIC.
- Logs sin datos financieros sensibles innecesarios.
- Criterios de aceptación verificables.
- Revisión humana y aprobación antes de continuar a la siguiente etapa.
