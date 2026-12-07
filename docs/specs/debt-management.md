# Especificación funcional: gestión de deudas

- Estado: referencia funcional general del módulo; contiene capacidades aprobadas para etapas futuras y propuestas pendientes de priorización. No es una especificación de implementación del MVP-01.
- Este documento describe el dominio funcional general y conserva requisitos aprobados o propuestos para distintas etapas del módulo de deudas. No constituye autorización para implementar todas las capacidades descritas. Para MVP-01, el alcance vigente y vinculante es `debt-mvp-01-scope.md`, complementado por `debt-mvp-01.md`, `debt-mvp-01-acceptance.md` y ADR-0004. En caso de conflicto de alcance, prevalecen esos documentos.

- Idioma: español de México.
- Moneda principal del producto: MXN; las deudas pueden conservar moneda original.
- Alcance: gestión personal de obligaciones, préstamos recibidos y préstamos otorgados.

## 1. Objetivo

Permitir conocer cuánto se debe o cuánto está pendiente por recuperar, a quién, bajo qué condiciones, qué pagos se han realizado y qué compromisos se aproximan. La información de deudas debe integrarse con cuentas, tarjetas, movimientos, reportes y asistente sin duplicar ingresos ni gastos.

## 2. Conceptos

- **Obligación/deuda**: acuerdo que representa una cantidad por pagar.
- **Préstamo recibido**: dinero recibido que genera obligación de devolver capital y, si aplica, otros conceptos.
- **Préstamo otorgado**: dinero entregado a otra persona que genera un derecho de cobro.
- **Acuerdo**: conjunto de condiciones pactadas para una obligación; puede cambiar o ser sustituido conservando relación histórica.
- **Pago**: operación confirmada por el usuario que reduce una obligación o satisface conceptos asociados.
- **Pago esperado**: compromiso previsto; no es un pago real.
- **Capital**: principal prestado pendiente de devolución.
- **Interés/cargo**: concepto adicional al capital, que solo se registra o estima con condiciones conocidas.
- **Saldo confirmado**: importe respaldado por información confirmada.
- **Saldo estimado**: cálculo aproximado que debe indicar supuestos, fuente y fecha.

## 3. Requisitos funcionales

### RF-01. Alta y consulta
El sistema debe permitir crear, consultar y editar una obligación con:
- tipo y descripción;
- acreedor/prestamista o persona deudora;
- importe original y moneda;
- fecha de adquisición/recepción/entrega;
- saldo inicial conocido o estimado;
- tasa y condiciones de interés, si aplican;
- periodicidad, vencimiento y primer pago, si se conocen;
- notas y estado.

No debe exigir contrato, comprobante ni calendario formal para registrar una deuda.

### RF-02. Estados básicos
Como mínimo, el diseño debe diferenciar:
- pendiente de iniciar pagos;
- activa;
- vencida;
- liquidada;
- archivada/inactiva cuando aplique.

El vencimiento es una condición temporal; no debe confundirse con condonación, incobrabilidad ni liquidación. Las obligaciones liquidadas conservan su historial y pueden reactivarse si aparece un ajuste o saldo pendiente posterior.

### RF-03. Registro de pagos
Permitir:
- pago total, parcial, anticipado, variable o extraordinario;
- varios abonos separados o agrupados;
- fecha e importe real;
- cuenta de origen opcional;
- pago en efectivo sin exigir cuenta de efectivo;
- notas y motivo de diferencias contra el importe esperado.

Un pago solo se considera realizado cuando el usuario lo registra/confirma. Una domiciliación o fecha de vencimiento no autoriza a crear el pago automáticamente.

### RF-04. Diferencias y correcciones
Si el importe real difiere del esperado, mostrar diferencia y permitir motivo: pago parcial, recargo, descuento, error u otro.
Permitir corregir o eliminar pagos erróneos, rechazados, devueltos o cancelados. Permitir corregir fecha directamente o eliminar y volver a registrar. Toda corrección debe recalcular saldos y preservar un rastro de auditoría apropiado.

### RF-05. Distribución
Cuando se conozca la información, permitir desglosar un pago en:
- capital;
- intereses;
- comisiones;
- seguros;
- recargos;
- otros conceptos.

Moni puede sugerir distribución si hay condiciones suficientes, pero el usuario debe poder corregirla. No asumir que existen intereses o cargos. No asumir reglas de asignación del acreedor desconocidas.

### RF-06. Intereses
Admitir deudas sin intereses y condiciones fijas, variables o temporales. Calcular automáticamente solo cuando se conozcan los datos y reglas necesarios. Exponer supuestos y diferenciar estimaciones de importes confirmados por acreedor. Permitir ajustes manuales.

### RF-07. Calendario y compromisos
Permitir registrar pagos esperados, fechas de vencimiento y periodicidad cuando se conozcan. Los compromisos no modifican el saldo pagado ni crean movimientos. Los pagos domiciliados permanecen pendientes de confirmación del usuario.
Para el MVP se recomienda un calendario básico y avisos internos, sin motor de calendarios estacionales o reglas complejas.

### RF-08. Historial
Mostrar estado actual y línea de tiempo de pagos, intereses, cambios de condiciones, acuerdos, acreedores, documentos y modificaciones. El usuario eligió conservar la evolución completa. La vista actual debe ser clara y no obligar a recorrer el historial para conocer el saldo vigente.

### RF-09. Préstamos otorgados
Registrar préstamos por cobrar con importe prestado, saldo pendiente, fechas y abonos. La entrega de capital se registra como transferencia/salida vinculada al préstamo, no como gasto. La recuperación de capital no es ingreso; los intereses recibidos efectivamente sí pueden ser ingreso.

### RF-10. Préstamos recibidos
Mantenerlos identificables como préstamos recibidos y diferenciarlos de otras obligaciones. La recepción del capital aumenta la cuenta correspondiente y crea una obligación, no un ingreso. Los pagos reducen deuda y afectan cuenta cuando exista cuenta de origen vinculada.

### RF-11. Multimoneda
Conservar importes y moneda originales de la obligación. Para pagos en moneda distinta, el comportamiento aprobado es conservar importe/moneda original del pago, tipo de cambio aplicado y equivalente que reduce el saldo en moneda de la deuda. Esta capacidad se recomienda para una fase posterior al núcleo de pagos y multimoneda general.

### RF-12. Documentos
Los documentos son opcionales. Se aprobó adjuntar comprobantes opcionalmente desde cada abono y consultarlos desde el expediente de la deuda. Esta capacidad tiene prioridad baja y no debe bloquear el MVP.

### RF-13. Resumen
Mostrar al menos saldo total, obligaciones activas, próximas fechas y pagos pendientes. Reportes detallados y simulaciones se priorizan después del núcleo.

## 4. Reglas de negocio e integridad

1. Todo importe monetario se representa con Decimal/NUMERIC; nunca float.
2. La confirmación de pago es explícita.
3. Un pago esperado no reduce el saldo.
4. Un pago confirmado actualiza la obligación y, si corresponde, la cuenta vinculada.
5. El pago de capital no se registra como un segundo gasto si el gasto/compra ya fue reconocido al originarse.
6. La recepción de préstamo no es ingreso ordinario.
7. La entrega de préstamo otorgado no es gasto ordinario.
8. La recuperación de capital prestado no es ingreso; el interés efectivamente recibido puede serlo.
9. No registrar intereses, recargos o comisiones inexistentes o desconocidos.
10. Una corrección o eliminación debe recalcular saldo, totales y reportes dependientes.
11. No duplicar obligación al crear acuerdos o refinanciamientos futuros.
12. Mantener moneda e importe original; conversión no modifica el valor histórico original.
13. La ausencia de cuenta de origen o comprobante no impide registrar un pago.
14. Las reglas de asignación de pagos dependen de las condiciones reales del acreedor y de la información proporcionada por el usuario.

## 5. Criterios de aceptación mínimos del núcleo

- Se puede crear una deuda sin documento ni intereses.
- Se puede registrar deuda pendiente de iniciar pagos.
- Se puede registrar pago parcial y pago total.
- El saldo se actualiza de forma determinista y verificable.
- Un pago esperado o domiciliación no confirmada no modifica saldo ni cuenta.
- Se puede registrar un pago en efectivo sin cuenta.
- Se puede registrar un pago sin cuenta de origen o con una cuenta.
- Se puede corregir/eliminar un pago y los saldos quedan consistentes.
- Los importes se manejan con precisión decimal.
- El historial permite consultar pagos y modificaciones relevantes.
- Un préstamo recibido no aparece como ingreso ordinario.
- Un préstamo otorgado no aparece como gasto ordinario.
- La recuperación de capital prestado no aparece como ingreso.
- Los cargos desconocidos no se inventan ni se aplican automáticamente.

## 6. Fuera del alcance inicial

Quedan fuera o pospuestos: codeudores, cotitulares, avales, garantías, expedientes avanzados, OCR de comprobantes de pago, buró, disputas legales, cesión de deuda, seguros, pagos en especie, compensaciones, calendarios estacionales, reestructuración avanzada, quitas, refinanciamiento complejo, escenarios de simulación avanzados y estrategias automáticas de pago.

## 7. Dependencias

- Módulo de cuentas y movimientos.
- Catálogo de categorías y tipos de movimiento.
- Moneda principal y tipo de cambio.
- Tarjetas de crédito, cuando se trate de compras y pagos de tarjeta.
- Historial/auditoría.
- Notificaciones internas.
- Reportes financieros.
