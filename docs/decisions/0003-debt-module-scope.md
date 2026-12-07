# ADR-0003: alcance y principios del módulo de deudas

- Estado: aceptada para las decisiones de producto registradas; priorización técnica propuesta.
- Fecha: 2026-12-01.
- Decisores: responsable de producto de Moni.
- Contexto: conversación de definición funcional del módulo de deudas, consolidada en los documentos de producto y especificación.

## Contexto

Moni debe permitir entender las obligaciones financieras y el dinero por cobrar sin convertir el MVP en un sistema de administración de crédito, cobranza o gestión legal. Durante la definición se exploraron numerosos casos normales y excepcionales. Se necesita conservarlos para futuras versiones, pero priorizar el valor real para el MVP.

**Relación con ADR-0004:** este ADR conserva las decisiones generales de producto y el alcance futuro del módulo. ADR-0004 define y restringe el alcance de MVP-01. Cuando una capacidad descrita aquí no esté incluida en MVP-01, debe considerarse futura o pospuesta y no puede implementarse como parte de esa entrega sin una nueva aprobación.

## Decisiones aprobadas

1. Cada deuda muestra su estado actual y conserva línea de tiempo de pagos, intereses, cambios de condiciones, acuerdos, acreedores, documentos y modificaciones.
2. Los pagos domiciliados o automáticos solo se registran cuando el usuario confirma que efectivamente se realizaron. No se generan movimientos automáticamente por llegar una fecha.
3. Los comprobantes de pagos pueden adjuntarse opcionalmente desde cada abono y consultarse en el expediente de la deuda; no son obligatorios y tienen prioridad baja.
4. Para descuentos por pago anticipado, el alcance acordado es registrar el importe realmente pagado y ajustar el saldo; no administrar ofertas, condiciones y vigencias en el alcance inicial.
5. Pagos devueltos, rechazados o cancelados pueden corregirse o eliminarse, recalculando saldo.
6. Varios abonos del mismo día pueden registrarse individualmente o agruparse.
7. Cada pago puede vincularse a una cuenta de origen o registrarse sin cuenta.
8. Los pagos en efectivo no exigen crear ni seleccionar una cuenta de efectivo.
9. Si el importe real difiere del esperado, mostrar diferencia y permitir indicar motivo antes de confirmar.
10. La fecha de un pago puede corregirse directamente o mediante eliminación y nuevo registro; conservar historial de modificaciones.
11. Pagos en moneda distinta a la deuda deben conservar moneda e importe originales, tipo de cambio y equivalente aplicado al saldo.
12. Préstamos otorgados se registran como préstamos por cobrar; el capital entregado no es gasto y el capital recuperado no es ingreso. Intereses efectivamente recibidos sí pueden ser ingreso.
13. Préstamos recibidos se identifican separadamente; la entrada de capital no es ingreso ordinario.
14. Se admiten deudas y préstamos con o sin intereses; no asumir intereses, cargos o reglas de distribución desconocidos.
15. Pagos pueden distribuirse entre capital, intereses y otros conceptos según información real; el usuario puede corregir la distribución.
16. Pagos anticipados respetan las condiciones del acreedor; no asumir que reducir capital o adelantar mensualidades siempre está permitido.
17. Se permiten varias exhibiciones/entregas en acuerdos de préstamos, distinguiendo lo acordado de lo efectivamente recibido/prestado y pendiente.
18. Cambios, reestructuraciones y nuevos acuerdos deben conservar relación e historial y no duplicar la obligación.
19. Deudas pueden existir sin documentación formal; los documentos son opcionales.
20. Se exploraron participantes múltiples, codeudores, cotitulares, avales y garantías, pero no son prioritarios para el núcleo MVP. El usuario señaló que codeudores/cotitulares y deudas compartidas no son importantes ahora.
21. Seguros asociados, expedientes avanzados, simulaciones avanzadas y calendarios estacionales se reservan para etapas posteriores.
22. La clasificación de deudas compartidas no implica crear un sistema general de división de gastos compartidos.

## Decisiones de arquitectura recomendadas

Estas son recomendaciones para validación técnica, no decisiones irreversibles ya implementadas:
- separar obligación, acuerdo, pago, distribución del pago, pago esperado, vínculo a movimiento de cuenta e historial;
- usar servicios financieros centrales para movimientos y saldos;
- representar dinero con Decimal/NUMERIC;
- separar estados de ciclo de vida, temporales y administrativos;
- no permitir que IA calcule o registre pagos;
- mantener moneda original y guardar conversión como dato identificado;
- preparar puntos de extensión sin crear ahora workflows avanzados.

## Priorización propuesta

- P0: alta/consulta de deudas, saldo, pagos completos/parciales/variables, correcciones, estados básicos, integración contable e historial mínimo.
- P1: vencimientos, pagos esperados, intereses básicos con supuestos, préstamos recibidos/otorgados básicos, reportes resumidos.
- P2: MSI, multimoneda en pagos, acuerdos complejos, reestructuraciones, documentos y comprobantes avanzados, simulaciones.
- P3: obligaciones compartidas, codeudores/cotitulares, garantías, seguros, buró, disputas, cesiones, pagos en especie, compensaciones y workflows legales.

La clasificación completa está en [debt-module-scope.md](../product/debt-module-scope.md).

## Consecuencias

Positivas:
- conserva decisiones sin exigir implementación prematura;
- prioriza integridad de saldos y confirmación de pagos;
- permite ampliar el dominio sin acoplar todo a una sola tabla;
- reduce riesgo de doble contabilización y pérdida de historial.

Costos:
- se necesita diseño cuidadoso de pagos y movimientos;
- auditoría y correcciones requieren reglas claras;
- algunas capacidades (intereses, monedas, acuerdos) deben esperar a tener datos suficientes y pruebas.

## No decidido por este ADR

- esquema SQL definitivo;
- fórmula exacta de intereses para cada producto financiero;
- política de redondeo por moneda;
- cálculo de saldo devengado versus saldo confirmado;
- borrado lógico o físico de pagos corregidos;
- calendario de pagos flexible;
- inclusión final de cada P1 en el MVP;
- orden definitivo de módulos e hitos globales.

Estas decisiones requieren especificación técnica y aprobación antes de implementarse.
