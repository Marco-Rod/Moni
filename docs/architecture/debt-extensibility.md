# Extensibilidad futura del dominio de deudas

Este documento identifica puntos de extensión para capacidades pospuestas. No autoriza implementarlas ahora. La arquitectura debe facilitar su incorporación, no anticipar todos sus detalles.

## 1. Regla central

**Preparar para el futuro no significa implementar el futuro anticipadamente.**

Para cada extensión:
- definir un caso de uso real y prioridad;
- comprobar si el modelo actual realmente impide resolverlo;
- proponer migración incremental;
- mantener compatibilidad con registros existentes;
- añadir pruebas de migración, regresión e integridad;
- obtener aprobación antes de implementarla.

Evitar campos genéricos, JSON sin contrato, abstracciones universales y jerarquías especulativas solo para cubrir posibilidades hipotéticas.

## 2. Puntos de extensión

| Capacidad futura | Preparación razonable ahora | No hacer ahora |
|---|---|---|
| Acuerdos y reestructuraciones | Separar obligación de sus condiciones y registrar vigencia/historial | Motor completo de negociación |
| Varios acreedores/participantes | No acoplar lógica de negocio a nombre libre en todos los servicios; usar referencia de participante cuando esté justificado | Reparto multiusuario completo |
| Codeudores/cotitulares | Mantener la obligación como entidad independiente de las personas relacionadas | Cálculo de responsabilidades múltiples en MVP |
| Préstamos por cobrar | Distinguir dirección de la obligación y naturaleza del capital | Convertir toda cuenta por cobrar en ingreso |
| Pagos complejos | Separar Payment de PaymentAllocation | Motor automático de reglas de cada acreedor |
| Intereses variables | Guardar condiciones/versiones y supuestos | Motor actuarial genérico |
| Monedas diferentes | Guardar moneda original y cotización como dato identificado | Sobrescribir importes originales con MXN |
| MSI | Relacionar compra original, plan y obligación derivada | Generar mensualidades antes de diseñar integración de tarjetas |
| Cesión de acreedor | Mantener historial de participantes/acreedores y eventos | Workflow legal completo |
| Documentos | Referenciar el servicio documental común | Almacenamiento duplicado dentro del módulo |
| Pagos de terceros | Mantener opcionalidad de cuenta de origen y actor del pago | Modelo completo de participantes compartidos |
| Simulaciones | Exponer cálculos de dominio deterministas y separados de persistencia | Guardar simulaciones como pagos reales |
| IA | Servicios tipados de solo lectura y explicaciones con datos calculados | Permitir que el LLM modifique saldos o calcule intereses |

## 3. Separaciones arquitectónicas recomendadas

- **Obligation vs Agreement:** la obligación representa la relación financiera; el acuerdo representa términos vigentes en una etapa.
- **Payment vs ScheduledPayment:** un compromiso esperado nunca debe confundirse con un hecho.
- **Payment vs PaymentAllocation:** el pago es el importe entregado; la distribución explica su aplicación.
- **Debt domain vs Accounts ledger:** el módulo de deudas no debe implementar una segunda contabilidad de cuentas.
- **Debt domain vs Documents:** los documentos se gestionan centralmente y se referencian.
- **Financial calculation vs LLM:** los cálculos son deterministas y testeables; IA explica.
- **Current state vs audit history:** mostrar estado actual sin perder la secuencia de cambios.

## 4. Extensión multiusuario

La visión aprobada es comenzar con uso personal/local para una persona, dejando la arquitectura preparada para evolucionar a multiusuario. Esto no equivale a implementar roles, invitaciones, permisos compartidos o administración multi-tenant en el MVP.

Antes de añadir multiusuario:
- definir propiedad y aislamiento de datos;
- revisar claves, índices y consultas;
- migrar autenticación/autorización;
- probar aislamiento entre usuarios;
- definir colaboración y permisos explícitamente.

No debe afirmarse que el producto ya es multiusuario funcional.

## 5. Extensión a estados administrativos

Cobranza, negociación, disputa, proceso legal, condonación, incobrabilidad y falta de seguimiento tienen significados diferentes. No deben convertirse en etiquetas equivalentes ni automatizarse por inferencia. Habilitarlos cuando exista una necesidad concreta, conservando saldo financiero separado del estado administrativo.

## 6. Migraciones y compatibilidad

Toda evolución del esquema requiere:
- migración Alembic reversible cuando sea viable;
- valores por defecto seguros para registros existentes;
- pruebas de migración hacia adelante y downgrade;
- validación de invariantes de saldo;
- actualización de fixtures, documentación y servicios;
- plan de recuperación antes de liberar.

## 7. Riesgos que debemos evitar

1. Sobreingeniería: implementar entidades y workflows que aún no tienen uso.
2. Acoplamiento: mezclar pagos, cuentas, tarjetas y acuerdos en una sola tabla.
3. Doble contabilización: tratar capital como ingreso/gasto.
4. Historial destructivo: sobrescribir condiciones anteriores.
5. Automatización peligrosa: marcar pagos como realizados por fecha o por IA.
6. Ambigüedad: no distinguir estimaciones de datos confirmados.
7. Datos opacos: guardar reglas críticas en JSON libre sin validación.
8. Complejidad accidental: soportar responsabilidades compartidas antes de validar el caso de uso.
