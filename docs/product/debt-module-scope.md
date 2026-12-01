# Módulo de deudas: alcance y backlog priorizado

- Estado: propuesta de alcance basada en decisiones de producto aprobadas.
- Responsable de aprobación: responsable de producto de Moni.
- Alcance: deudas, préstamos recibidos y otorgados, compras a meses y su relación con cuentas, tarjetas y movimientos.
- Importante: **decisión aprobada no significa funcionalidad implementada ni inclusión automática en el MVP**.

## 1. Criterios de priorización

| Nivel | Significado |
|---|---|
| P0 | Núcleo indispensable: sin esto el seguimiento de deuda no es confiable. |
| P1 | Alto valor para el primer producto utilizable; incluir si las dependencias y pruebas lo permiten. |
| P2 | Útil, pero puede esperar a que el núcleo esté estable. |
| P3 | Especializado, raro o de alto costo; versiones futuras. |

Complejidad estimada: Baja, Media o Alta. Considera reglas de negocio, integridad financiera, interfaz, migraciones, pruebas y casos de error; no solo cantidad de código.

Criterios de decisión:
1. Aporta a conocer saldo real, pagos y compromisos.
2. Evita errores o doble contabilización.
3. Es un caso común y útil para uso personal.
4. Tiene dependencias disponibles en el núcleo financiero.
5. Su complejidad es proporcional al beneficio.
6. Puede posponerse sin bloquear la utilidad del MVP.

## 2. Recomendación de alcance

### P0 — Núcleo imprescindible

| Capacidad | Complejidad | Por qué entra |
|---|---|---|
| Crear, consultar y editar una deuda | Baja/Media | Base del módulo. |
| Acreedor, descripción, importe original, moneda, fecha de adquisición y vencimiento | Baja | Identifica obligación y condiciones básicas. |
| Estado pendiente de iniciar pagos, activa, vencida, liquidada y archivada según aplique | Media | Evita confundir deuda adquirida con calendario activo. |
| Saldo pendiente actual | Media | Dato central del seguimiento. |
| Registrar pagos completos, parciales y abonos extraordinarios | Media | Operación esencial. |
| Registrar fecha e importe realmente pagado | Baja | Refleja hechos, no supuestos. |
| Registrar pagos variables y pagos insuficientes | Media | No todos los pagos coinciden con una cuota fija. |
| Vincular opcionalmente pago a cuenta de origen | Media | Permite reconciliar cuenta y deuda sin impedir pagos históricos. |
| Pago en efectivo sin exigir una cuenta de efectivo | Baja | Decisión explícita de simplicidad. |
| Corregir o eliminar un pago erróneo, recalculando saldos | Media | Integridad financiera. |
| Registrar deudas sin intereses | Baja | Caso básico. |
| Ver saldo actual e historial cronológico de pagos y cambios | Media | Trazabilidad mínima útil. |
| No registrar pago por mera fecha programada o domiciliación | Media | Un pago solo existe tras confirmación del usuario. |
| Integración contable correcta con cuentas y movimientos | Alta | Evita duplicar gastos, ingresos o saldos. |

### P1 — Alto valor para el MVP

| Capacidad | Complejidad | Por qué |
|---|---|---|
| Acreedor, tipo de obligación y clasificación básica | Baja/Media | Facilita consulta y reportes. |
| Préstamos personales recibidos, diferenciados de créditos institucionales | Media | Caso de uso aprobado. |
| Préstamos institucionales recibidos | Media | Reutiliza el núcleo de obligaciones. |
| Préstamos otorgados como préstamos por cobrar | Alta | Necesidad aprobada; no confundir capital con ingreso. |
| Tasa y condiciones de interés, cuando existan | Media | Permite describir el acuerdo. |
| Intereses estimados cuando los datos sean suficientes | Alta | Útil, pero exige supuestos explícitos. |
| Ajustes manuales de intereses/cargos y marca estimado/confirmado | Media | La información del acreedor puede diferir del cálculo. |
| Distribución manual de un pago entre capital, intereses, comisiones y otros conceptos | Media/Alta | Debe reflejar información real del usuario/acreedor. |
| Pagos esperados/programados sin afectar saldo ni cuenta | Media | Visibilidad de compromisos, no prueba de pago. |
| Vencimientos y avisos internos básicos | Media | Evita olvidar obligaciones. |
| Pagos tardíos, parciales y diferencias contra importe esperado | Media | Escenarios frecuentes. |
| Cambios básicos de condiciones con historial | Media | Mantiene contexto. |
| Resumen de deuda total, saldos y próximos vencimientos | Media | Aporta valor directo al dashboard. |
| Préstamos recibidos y otorgados sin intereses o con intereses | Media/Alta | Reutiliza reglas comunes; priorizar primero modalidad simple. |

### P2 — Versiones posteriores cercanas

| Capacidad | Complejidad | Motivo para posponer |
|---|---|---|
| Compras a meses sin intereses (MSI) con calendario y saldo | Alta | Dominio distinto que requiere integración profunda con tarjetas. |
| Compras a meses con intereses | Alta | Cálculo y distribución más complejos. |
| Refinanciamientos y reestructuraciones vinculadas | Alta | Requieren modelo de sucesión de acuerdos y saldos. |
| Pausas, suspensiones y periodos de gracia | Alta | Reglas de calendario e intereses particulares. |
| Préstamos recibidos/otorgados en varias exhibiciones y acuerdos | Alta | Diferenciar comprometido, recibido/entregado y pendiente. |
| Pagos anticipados con elección entre capital o mensualidades | Alta | Depende de condiciones del acreedor. |
| Acuerdos incumplidos, descuentos y quitas negociadas | Alta | Flujos de negociación y cumplimiento. |
| Pagos realizados por terceros y aportaciones para deuda compartida | Alta | Atribución de participante y cuenta. |
| Deuda y pago en monedas diferentes | Alta | Tipo de cambio, importes originales y trazabilidad. |
| Calendarios personalizados, varias fechas por mes y ventanas flexibles | Media/Alta | Más reglas que un vencimiento básico. |
| Prioridad manual y simulaciones avalancha/bola de nieve | Alta | Requiere motor de escenarios confiable. |
| Exportación y reportes avanzados | Media | El resumen básico basta inicialmente. |
| Comprobantes de abonos y expediente por deuda | Media | El usuario aprobó la capacidad, pero indicó que no es prioridad. |
| Documentos contractuales, búsqueda, versiones e historial | Alta | Ampliación documental. |
| Descuentos de nómina y pagos ligados a ingresos | Alta | Integración entre módulos. |
| Gastos de contratación/cancelación de préstamos | Media/Alta | Tratamiento financiero específico. |
| Deudas condonadas, incobrables y recuperaciones | Media/Alta | Estados y efectos patrimoniales especializados. |
| IA para consultas y explicaciones específicas de deuda | Alta | Primero deben existir datos y servicios deterministas fiables. |

### P3 — Funcionalidad especializada futura

- Obligaciones compartidas con varios participantes, responsabilidades y saldos individuales. El usuario indicó que no es importante ahora.
- Codeudores, cotitulares, avalistas y garantías. El usuario indicó prioridad baja para codeudores/cotitulares.
- Seguros asociados a obligaciones.
- Deudas disputadas, reclamaciones y procesos legales/cobranza.
- Cesión o venta de deuda a otro acreedor.
- Seguimiento de buró de crédito y aclaraciones.
- Pagos en especie y compensación/cruce de saldos.
- Pagos condicionados a eventos y calendarios estacionales avanzados.
- Expedientes documentales avanzados con versiones, clasificación y búsqueda.
- OCR de comprobantes de pagos y extracción documental especializada.
- Simulaciones financieras avanzadas y estrategias automatizadas.

## 3. Inventario de decisiones y variantes ya aprobadas

Las siguientes decisiones describen el comportamiento esperado. Su prioridad se indica por separado en las tablas anteriores.

### Registro y ciclo de vida de deudas
- Registrar desde que se adquiere, incluso antes del primer pago.
- Diferenciar pendiente de iniciar pagos de pagos activos.
- Permitir deudas con o sin intereses; tasas fijas, variables o temporales.
- Mantener saldos conocidos o estimados, indicando fuente y fecha de actualización.
- Conservar deudas liquidadas en sección separada, con historial y posibilidad de reactivación por ajustes posteriores.
- Permitir estados administrativos como cobranza, negociación, proceso legal, disputa, cesión, condonación o falta de seguimiento, sin convertir Moni en sistema legal.
- Registrar acuerdos verbales; no exigir contrato ni documentos.
- Registrar moneda extranjera conservando valores originales y equivalente MXN.

### Préstamos recibidos y otorgados
- Préstamos otorgados: registrarlos como préstamos por cobrar, con capital prestado, saldo, fechas y abonos. El capital recuperado no es ingreso; intereses efectivamente recibidos sí lo son.
- Préstamos recibidos: apartado identificable y distinguible de otras deudas, con prestamista, importe, intereses, fechas y abonos.
- Ambos pueden existir con o sin intereses; cálculos solo con información suficiente, ajustes manuales y separación entre estimado y confirmado.
- Registrar préstamos en varias exhibiciones, individualmente o agrupadas bajo un acuerdo; distinguir importe acordado, recibido/prestado y pendiente.
- Permitir acuerdos nuevos vinculados a los anteriores sin duplicar la obligación.
- Pagos adicionales se distribuyen según información real entre capital, intereses (solo si aplican), comisiones, cargos u otros conceptos.
- Préstamos otorgados incobrables/perdonados: registrar pérdida patrimonial y motivo; permitir recuperación posterior.
- Deudas recibidas condonadas: registrar condonación y efecto sin clasificar automáticamente como ingreso ordinario.

### Pagos
- Permitir pagos esperados/programados y abonos de cualquier importe.
- Registrar varios abonos por separado o agrupados.
- El pago puede vincularse a una cuenta de origen o quedar sin cuenta.
- Los pagos en efectivo se registran normalmente, sin exigir cuenta de efectivo.
- Domiciliaciones: no asumir que el cargo ocurrió. Solo registrar el pago cuando el usuario confirme que se realizó.
- Si el importe real difiere del esperado, mostrar diferencia y permitir indicar motivo (parcial, recargo, descuento, error u otro).
- Permitir corregir o eliminar pagos erróneos, rechazados, devueltos o cancelados.
- Permitir corregir directamente la fecha o eliminar y registrar de nuevo, conservando historial de modificaciones.
- Pagos anticipados: elegir reducir capital o adelantar mensualidades solo cuando las condiciones del acreedor lo permitan.
- Pagos insuficientes: registrar importe pagado, saldo pendiente y cargos solo cuando se conozcan.
- Pagos por terceros: distinguir pago desde cuenta propia de pago directo del tercero al acreedor.
- Pagos en diferentes monedas: conservar moneda/importe original, tipo de cambio y equivalente aplicado al saldo de la deuda.
- Descuentos por pago anticipado: para el alcance inicial, registrar el importe realmente pagado y ajustar el saldo; no se requiere un módulo de ofertas de descuentos.
- Pagos en especie y compensaciones: futuras; solo actualizar saldo cuando exista aceptación/acuerdo verificable.
- Pagos vinculados a ingresos: futuras sugerencias; confirmar cada abono, nunca mover dinero automáticamente.

### Intereses, cargos y acuerdos
- Proponer distribución capital/intereses solo cuando haya información suficiente; permitir corrección manual.
- No asumir que todos los acreedores permiten reducir capital o adelantar mensualidades.
- Diferenciar intereses, comisiones, seguros, cargos, recargos y otros conceptos.
- Distinguir importes estimados de confirmados por acreedor.
- Registrar periodos de gracia, suspensiones, calendarios pausados y cambios de condiciones sin asumir que los intereses cesan.
- Reestructurar modificando la obligación o creando un acuerdo nuevo vinculado, conservando historia y sin duplicar saldo.
- Registrar descuentos/quitas solo como futuras capacidades; el alcance inicial no administra ofertas.
- Registrar refinanciamiento vinculando obligación anterior y nueva, costos y diferencias.

### Participantes y documentos
- Individual o varios participantes es una capacidad futura; mantener fuera del MVP la división general de gastos compartidos.
- Avales, garantías, codeudores y cotitulares son futuras capacidades administrativas.
- Los documentos de deudas son opcionales.
- Se aprobó adjuntar comprobantes opcionalmente desde cada abono y consultarlos en el expediente de la deuda; prioridad baja.
- Se aprobó expediente por obligación con categorías, fechas, versiones, búsqueda e historial; no debe bloquear registro sin documentos.

## 4. Límites del módulo

- No es un sistema de banca abierta ni sincronización bancaria.
- No registra un pago por el mero vencimiento o por una domiciliación programada.
- No crea ingresos ficticios al recibir capital prestado.
- No crea gastos ficticios al pagar capital de una deuda ya reconocida.
- No asume condiciones legales o financieras desconocidas.
- No sustituye asesoría legal, fiscal o financiera profesional.
- No debe implementar capacidades P2/P3 antes de estabilizar saldos, pagos e integridad del núcleo.
