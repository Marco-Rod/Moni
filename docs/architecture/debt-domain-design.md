# Diseño conceptual del dominio de deudas

- Estado: diseño conceptual propuesto; no es un esquema SQL aprobado ni implementado.
- Objetivo: soportar el núcleo del MVP y conservar caminos de extensión sin introducir prematuramente toda la complejidad futura.

## 1. Principios

1. Separar obligación, acuerdo/condiciones, pago, distribución del pago y movimiento de cuenta.
2. El saldo actual debe poder explicarse a partir de datos registrados y reglas deterministas.
3. Usar Decimal/NUMERIC para dinero; nunca float.
4. Los pagos esperados no son pagos realizados.
5. Los cálculos se ejecutan en backend; el LLM no calcula.
6. Preservar importe y moneda originales; conversiones son datos derivados con cotización identificable.
7. Las correcciones financieras deben ser trazables y transaccionales.
8. No introducir multiusuario funcional complejo en el MVP personal; conservar compatibilidad con la estrategia de identidad/aislamiento ya definida para el producto.
9. No construir un motor universal de contratos, calendarios o contabilidad para cubrir posibilidades no priorizadas.

## 2. Modelo conceptual

### Obligation (obligación)
Representa la relación financiera principal:
- identificador;
- tipo (deuda general, préstamo recibido, préstamo otorgado; tipos adicionales después);
- descripción;
- acreedor/prestamista o deudor;
- importe original y moneda;
- fecha de origen;
- estado operativo;
- saldo principal/total conocido;
- referencia a acuerdo vigente;
- fechas relevantes;
- notas.

Para préstamos otorgados, el registro representa una cuenta por cobrar, no una deuda propia. La terminología de interfaz debe evitar confundir ambos sentidos.

### Agreement (acuerdo/condiciones)
Representa términos que pueden cambiar:
- obligación asociada;
- versión/orden;
- fecha de vigencia;
- capital acordado;
- tasa y método de interés, si se conocen;
- calendario/periodicidad;
- condiciones de pago anticipado;
- fuente/estado de confirmación;
- relación de sustitución con acuerdo anterior.

MVP puede iniciar con un acuerdo vigente por obligación y cambios versionados simples. No es necesario habilitar UI de reestructuración avanzada al principio; sí evitar sobrescribir irreversiblemente el contexto anterior.

### Payment (pago/abono)
Representa un evento confirmado por el usuario:
- obligación asociada;
- fecha efectiva;
- importe pagado y moneda;
- cuenta de origen opcional;
- método/medio opcional;
- estado (confirmado, corregido/anulado según política de auditoría);
- referencia a pago agrupador si se agrupa;
- nota/motivo de diferencia;
- fecha de registro y autor.

No se crea Payment al llegar una fecha de vencimiento ni por existir una domiciliación.

### PaymentAllocation (distribución)
Representa cómo se aplica el pago:
- pago asociado;
- concepto: capital, interés, comisión, seguro, recargo u otro;
- importe y moneda del concepto;
- fuente: usuario, sugerencia calculada o confirmación externa;
- estado estimado/confirmado;
- nota/supuesto.

Permite registrar pagos sin una distribución detallada cuando el usuario no conoce el desglose. No se debe inventar interés ni forzar una asignación genérica.

### ScheduledPayment (pago esperado)
Representa un compromiso previsto, no un pago:
- obligación;
- fecha o ventana prevista;
- importe esperado;
- periodicidad cuando aplique;
- estado pendiente/cancelado/ajustado;
- origen de la expectativa.

Su existencia no modifica saldo ni cuenta. La creación automática de Payment queda prohibida sin confirmación explícita del usuario.

### AccountMovementLink (vínculo contable)
Vincula un pago/entrega/recuperación con movimiento de cuenta cuando aplique:
- referencia al movimiento;
- sentido y cuenta;
- importe y moneda;
- vínculo único para evitar doble contabilización.

No debe duplicarse la lógica de cuentas dentro del módulo de deudas. El módulo registra la obligación y coordina con el servicio financiero central.

### ObligationEvent / AuditRecord (historial)
Registra cambios importantes:
- creación;
- cambio de condiciones;
- pago;
- corrección/eliminación;
- cambio de acreedor;
- acuerdo nuevo;
- liquidación/reactivación;
- ajuste de saldo.

Conservar valores anteriores/nuevos relevantes, fecha y motivo. No almacenar secretos ni datos innecesarios.

### Party / Creditor (participante/acreedor)
El acreedor/prestamista puede ser una entidad o persona. En el MVP basta con referencias sencillas. La capacidad de varios participantes, codeudores y responsabilidades individuales queda pospuesta; el diseño no debe asumir que siempre habrá una sola persona para siempre.

### DocumentReference (documento asociado)
Referencia opcional a documento gestionado por el módulo documental general. No crear un repositorio documental paralelo dentro de deudas. Comprobantes por pago y expedientes completos son capacidades posteriores.

## 3. Estados sugeridos

No convertir todos los estados en una sola enumeración rígida. Separar:
- estado de ciclo de vida: activa, liquidada, archivada;
- estado temporal: pendiente de iniciar, al corriente, vencida;
- estado administrativo: en negociación, cobranza, disputada, condonada, incobrable, sin seguimiento.

En MVP solo exponer estados básicos necesarios. Los estados especializados se habilitan cuando exista flujo funcional y criterios de transición.

## 4. Reglas de contabilización

### Deuda recibida
- Entrada del capital recibido: aumenta cuenta y crea obligación; no es ingreso ordinario.
- Pago de capital: salida de cuenta vinculada y reducción de obligación; no debe crear un gasto duplicado.
- Interés/comisión pagado: se clasifica según el catálogo financiero correspondiente.

### Préstamo otorgado
- Entrega de capital: salida de cuenta y aumento de préstamo por cobrar; no es gasto ordinario.
- Recuperación de capital: entrada de cuenta y reducción del préstamo por cobrar; no es ingreso.
- Interés efectivamente recibido: puede registrarse como ingreso financiero.

### Tarjetas y compras a meses
- Compra reconocida como gasto una sola vez en el momento definido por las reglas de tarjetas.
- Pago de tarjeta reduce cuenta y saldo de tarjeta; no vuelve a registrar la compra como gasto.
- Las compras MSI deben mantener relación con compra original y calendario; evitar duplicar gasto en cada mensualidad.
- Detalles de MSI se habilitan después del núcleo si su complejidad lo justifica.

## 5. Transacciones y consistencia

Las operaciones que afectan obligación y cuenta deben ejecutarse en una transacción de base de datos o mediante un patrón de consistencia explícito:
1. validar importe, moneda, estado y distribución;
2. crear/actualizar pago y distribuciones;
3. actualizar obligación o derivar saldo;
4. registrar/vincular movimiento de cuenta si aplica;
5. registrar evento de historial;
6. confirmar todo junto.

Si falla una parte, no debe quedar una cuenta actualizada y deuda sin actualizar, o viceversa.

Para correcciones:
- recalcular saldos desde operaciones válidas o aplicar reversión interna consistente;
- preservar el rastro de qué se corrigió, cuándo y por qué;
- evitar que eliminar un pago deje movimientos huérfanos;
- decidir la política de borrado lógico/físico antes de implementar.

## 6. Saldo: fuente de verdad

Se recomienda que los saldos se deriven de capital inicial, cargos/intereses confirmados y asignaciones de pagos válidas, o que cualquier saldo materializado sea una proyección reconciliable con ese libro de eventos. No mantener dos fuentes de verdad independientes.

Antes de implementar, decidir y documentar:
- si el saldo se calcula al consultar o se materializa;
- política de precisión/redondeo por moneda;
- tratamiento de intereses devengados versus cobrados;
- cómo se registran ajustes manuales;
- qué eventos son reversibles y cuáles requieren corrección compensatoria.

## 7. Integración con módulos existentes

- Cuentas y movimientos son el registro de efectivo y bancos.
- Tarjetas son una entidad relacionada, no una cuenta de dinero propio ni un ingreso.
- Categorías clasifican componentes financieros cuando correspondan.
- Presupuestos/reportes consumen movimientos normalizados, evitando doble conteo.
- Documentos se almacenan y gestionan en el módulo documental común.
- Notificaciones consumen fechas y compromisos, no generan pagos.
- IA consulta servicios de lectura y resultados calculados por backend.

## 8. No objetivos del diseño inicial

No crear desde el MVP:
- motor genérico de contratos;
- motor de reglas por acreedor;
- sistema de cobranza/legal;
- sistema de reparto de gastos compartidos;
- motor complejo de calendario;
- contabilidad de doble entrada completa si no está justificada por el producto;
- workflows automáticos que muevan dinero o confirmen pagos.
