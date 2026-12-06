# Catálogo de escenarios: deudas y pagos

Este catálogo conserva los casos discutidos para que futuras implementaciones no dependan de recordar conversaciones. Los escenarios se agrupan por dominio. Su inclusión aquí no implica que todos pertenezcan al MVP.

Leyenda:
- **MVP recomendado**: escenario que debe cubrir el núcleo.
- **Posterior**: aprobado como comportamiento futuro o útil después del núcleo.
- **Especializado**: pospuesto por complejidad o baja frecuencia.
- La clasificación «MVP recomendado» representa una recomendación para el desarrollo general del módulo, no una autorización de inclusión en MVP-01. El alcance vigente de MVP-01 está definido exclusivamente por los documentos de alcance y aceptación correspondientes.

## A. Alta, estado y condiciones

1. **Deuda recién adquirida, aún sin primer pago** — MVP recomendado. Registrar importe, fecha de adquisición y primer vencimiento si se conoce; el estado se deriva del saldo y vencimiento conforme a MVP-01.
2. **Deuda con pagos activos** — Posterior. Mostrar saldo, calendario y pagos confirmados.
3. **Deuda sin intereses** — MVP recomendado. No crear intereses implícitos.
4. **Tasa fija, variable o temporal** — Posterior/P1. Guardar condiciones, vigencia y base de cálculo; no asumir datos faltantes.
5. **Saldo desconocido o aproximado** — Posterior/P1. Registrar valor estimado, fecha, fuente y distinguirlo de saldo confirmado.
6. **Deuda vencida** — MVP recomendado. Marcar vencimiento y mostrar aviso; no inventar recargos.
7. **Deuda liquidada** — Posterior. Separar de activas, conservar historial y permitir reactivación por ajuste confirmado.
8. **Deuda inactiva o que el acreedor dejó de reclamar** — Especializado. No confundir falta de reclamación con condonación o extinción.
9. **Acuerdo verbal o sin documentos formales** — MVP recomendado. Notas y condiciones bastan; no exigir contrato.
10. **Deuda en moneda extranjera** — Posterior. Conservar principal, saldo, pagos e intereses en moneda original; mostrar equivalente MXN y cotización/fecha.

## B. Préstamos recibidos y otorgados

11. **Préstamo personal recibido de familiar o conocido** — MVP recomendado básico. Identificar al acreedor y registrar el saldo pendiente, con fechas y condiciones disponibles. Registro básico en MVP-01; abonos y gestión de pagos quedan fuera de MVP-01.
12. **Préstamo institucional recibido** — MVP recomendado básico. Identificar al acreedor institucional y registrar el saldo pendiente, con fechas y condiciones disponibles. Registro básico en MVP-01; abonos y gestión de pagos quedan fuera de MVP-01.
13. **Préstamo otorgado a otra persona** — P1. Registrar como préstamo por cobrar, no como gasto; capital recuperado no es ingreso.
14. **Préstamo otorgado con o sin intereses** — Posterior/P1. Intereses solo cuando se pacten y calculen con datos suficientes.
15. **Préstamo recibido con o sin intereses** — Posterior. MVP-01 permite registrar el saldo pendiente informado, sin calcular, acumular ni administrar intereses.
16. **Préstamo otorgado en varias entregas** — Posterior. Entregas individuales o agrupadas en acuerdo; distinguir acordado, entregado y pendiente de entregar.
17. **Préstamo recibido en varias exhibiciones** — Posterior. Distinguir acordado, recibido y pendiente de recibir; solo lo recibido incrementa cuenta y obligación.
18. **Préstamo otorgado incobrable o perdonado** — Posterior. Registrar pérdida patrimonial, motivo y posible recuperación posterior.
19. **Deuda recibida condonada total o parcialmente** — Posterior. Actualizar saldo y registrar motivo; no clasificar automáticamente como ingreso ordinario.
20. **Devolución superior al capital pendiente de préstamo otorgado** — Posterior. Diferenciar capital, intereses y otros conceptos; solo intereses/otros ingresos reales se clasifican como ingreso.
21. **Pago de préstamo recibido con importes adicionales** — Posterior. Distribuir manualmente entre capital, intereses (solo si aplican), comisiones, cargos u otros conceptos.

## C. Pagos y correcciones

22. **Pago total** — Posterior. Liquidar saldo al confirmar el pago correcto.
23. **Abono parcial** — Posterior. Reducir saldo por importe aplicado.
24. **Pago variable o extraordinario** — Posterior. Aceptar importes diferentes a la cuota prevista.
25. **Pago anticipado** — Posterior. Registrar antes del vencimiento; la aplicación a capital o mensualidades depende de condiciones.
26. **Pago insuficiente** — Posterior. Registrar lo pagado y dejar saldo pendiente; cargos solo si se conocen.
27. **Varios abonos el mismo día** — Posterior. Permitir registros separados o agrupación diaria.
28. **Pago en efectivo** — Posterior. Registrar sin exigir cuenta de efectivo.
29. **Pago desde una cuenta identificada** — Posterior. Vincular cuenta de origen opcionalmente.
30. **Pago histórico sin conocer cuenta de origen** — Posterior. Permitir registro sin cuenta.
31. **Pago domiciliado o automático aún no confirmado** — Posterior. No registrar por fecha prevista; el usuario confirma que ocurrió.
32. **Pago con importe diferente al esperado** — Posterior. Mostrar diferencia y motivo (parcial, recargo, descuento, error u otro) antes de confirmar.
33. **Pago rechazado, devuelto o cancelado** — Posterior. Permitir corregir o eliminar el pago y recalcular saldo.
34. **Fecha del pago incorrecta** — Posterior. Permitir editar fecha o eliminar y volver a registrar; conservar rastro de modificación.
35. **Pago agrupado o separado** — Posterior. El usuario decide si varios abonos del mismo día se conservan por separado o se agrupan.
36. **Descuento por pago anticipado** — Posterior. Registrar importe realmente pagado y ajustar saldo; no administrar ofertas y vigencias en la primera versión.
37. **Pago por tercero desde cuenta propia** — Posterior. Registrar quién pagó y cuenta usada.
38. **Tercero paga directamente al acreedor** — Posterior. Registrar quién pagó sin afectar cuenta propia.
39. **Terceros aportan dinero para deuda compartida** — Especializado. Clasificar según naturaleza como recuperación, aportación u otro concepto; evitar ingreso automático.
40. **Pago insuficiente de cuota o recargo posterior** — Posterior/P1. Registrar lo pagado y el cargo cuando se confirme.

## D. Distribución, intereses y cargos

41. **Pago aplicado a capital e intereses** — MVP/P1. Proponer solo con información suficiente y permitir corrección manual.
42. **Pago con comisión, seguro, recargo u otros cargos** — P1. Diferenciar conceptos y no suponer su existencia.
43. **Acreedor aplica distribución específica** — MVP/P1. Registrar la distribución real que el usuario indique; no imponer una política genérica.
44. **Pago anticipado reduce capital** — Posterior. Disponible si las condiciones lo permiten.
45. **Pago anticipado adelanta mensualidades** — Posterior. Disponible si las condiciones lo permiten.
46. **Pago con importe adicional sin intereses** — P1. No asumir que el excedente es interés; permitir conceptos manuales.
47. **Periodo de gracia** — Posterior. Fechas, condiciones, intereses durante gracia y primer vencimiento.
48. **Suspensión temporal de pagos** — Posterior. Mantener o pausar calendario; conservar calendario original y registrar motivo/duración. No asumir que intereses cesan.
49. **Pago variable según temporada** — Especializado. Calendarios estacionales personalizados.
50. **Descuento de deuda vía nómina** — Posterior. Separar salario bruto/neto y descuento, sin doble conteo.

## E. Acuerdos y cambios de obligación

51. **Cambio de tasa, cuota o vencimiento** — P1. Guardar nueva condición y fecha de vigencia, preservar historial.
52. **Reestructuración** — Posterior. Modificar obligación o crear nuevo acuerdo vinculado; no duplicar deuda.
53. **Acuerdo nuevo sustituye anterior** — Posterior. Conservar relación, saldos y condiciones por etapa.
54. **Acuerdo de pago incumplido** — Posterior. Marcar incumplimiento, registrar pagos y permitir nuevo acuerdo vinculado.
55. **Refinanciamiento** — Posterior. Vincular deuda anterior liquidada y préstamo nuevo; registrar costos y diferencias sin duplicar obligaciones.
56. **Descuento negociado o quita** — Posterior. Registrar oferta, condiciones y cumplimiento; actualizar solo al confirmar el acuerdo y pago.
57. **Cancelación parcial/total de acuerdo antes de completar entregas** — Especializado. Ajustar pendientes y conservar entregas históricas.
58. **Deuda vendida o cedida a otro acreedor** — Especializado. Mantener acreedor original y nuevo titular, fechas, documentos y saldo sin duplicación.
59. **Deuda disputada o reclamada** — Especializado. Registrar importe disputado, motivo, fechas, respuestas y resolución sin confundir con saldo registrado.
60. **Deuda en cobranza o proceso legal** — Especializado. Estados y notas administrativas, despachos, representantes, acuerdos y documentos; no ofrecer asesoría legal.

## F. Participantes, garantías y casos especiales

61. **Deuda con varios participantes** — Especializado y de baja prioridad. Registrar total, personas, responsabilidades y pagos por participante sin duplicar obligación.
62. **Codeudor/cotitular** — Especializado y de baja prioridad. Diferenciar deuda total de responsabilidad individual.
63. **Avales y garantías** — Especializado. Registrar avalistas, bienes, valor estimado, documentos y liberaciones.
64. **Seguros asociados** — Especializado. Primas, coberturas, beneficiarios, vigencia, condiciones y reclamaciones.
65. **Pagos en especie** — Especializado. Registrar bien/servicio, valor, fecha, aceptación del acreedor y evidencia; reducir saldo solo tras aceptación.
66. **Compensación de saldos** — Especializado. Registrar obligaciones, importe compensado, acuerdo y saldos resultantes sin ingresos/gastos ficticios.
67. **Deuda reportada en buró** — Especializado. Registrar institución, fechas, saldos reportados, aclaraciones y documentos; sin consulta automática al buró.
68. **Gastos de contratación/cancelación de préstamo** — Posterior. Distinguir cargos descontados del desembolso, pagados aparte o cobrados al cancelar.
69. **Gastos relacionados con deuda** — P1/P2. Registrar como gasto independiente o incorporar al saldo solo si las condiciones lo establecen; diferenciar capital, interés, comisión, seguro y cargo.
70. **Pagos condicionados a eventos** — Especializado. Registrar evento, fecha estimada, importe y condición; nunca confirmar pago sin registro explícito.

## G. Multimoneda y tarjetas/compras a meses

71. **Deuda en moneda extranjera** — Posterior. Mantener valores originales y equivalentes MXN.
72. **Pago en moneda diferente a la deuda** — Posterior. Guardar importe y moneda del pago, tipo de cambio y equivalente aplicado al saldo original.
73. **Variación cambiaria** — Posterior. Mostrar separada de pagos.
74. **Compra MSI** — Posterior/P2. Registrar compra original, calendario y saldo sin duplicar gasto al pagar mensualidades.
75. **Compra a meses con intereses** — Posterior/P2. Separar capital, interés y mensualidades; calcular con datos suficientes y ajustes manuales.
76. **Pago anticipado de compra a meses** — Posterior. Elegir reducir saldo o adelantar mensualidades según condiciones.
77. **Mensualidad vencida** — Posterior. Marcar, registrar pago tardío, recargos confirmados y acuerdos.
78. **Devolución/cancelación de compra a meses** — Posterior. Vincular compra original, ajustar saldo y mensualidades, permitir parcial y conservar historial.
79. **Compra con tarjeta aún no reflejada en estado de cuenta** — P1/P2. Registrar manualmente y distinguir compra reciente de compra incluida en estado para evitar duplicados.
80. **Pago de tarjeta** — P1. Registrar importe y cuenta de origen; distribuir solo según datos reales del emisor/usuario; evitar segundo gasto.
81. **Estado de cuenta de tarjeta** — P1. Captura simple de saldo total, corte y pago; o detallada con mínimo, pago para no generar intereses, límite y compras.
82. **No cubrir pago para no generar intereses** — P1/P2. Registrar pago real, saldo pendiente y advertencia; intereses/cargos se registran cuando aparezcan confirmados.
83. **Tarjeta sin uso, cancelada o liquidada** — P1/P2. Archivar/cerrar conservando historial; permitir ajustes posteriores.

## H. Seguimiento, documentos e inteligencia

84. **Varios pagos programados en un mes** — Posterior. Pagos únicos, semanales, quincenales, mensuales o personalizados.
85. **Pago antes de vencimiento** — P1. Registrar y decidir calendario siguiente según condiciones.
86. **Ventana flexible de pago** — Posterior. Intervalo de fechas y aviso antes del cierre.
87. **Prioridad manual de deudas** — Posterior. El usuario ordena obligaciones.
88. **Estrategia avalancha/bola de nieve** — Posterior. Comparación de escenarios, no ejecución automática.
89. **Simular pagos extra, plazo, intereses y ahorro** — Posterior. Cálculo determinista en backend.
90. **Reportes de deuda** — P1/P2. Total, pendientes, acreedores, intereses, pagos, evolución y exportación.
91. **Avisos básicos** — P1. Vencimientos y pagos pendientes.
92. **Alertas configurables** — P2. Anticipación, importancia y tipo de evento.
93. **Comprobante opcional por abono** — P2, prioridad baja explícita.
94. **Expediente por obligación** — P2/P3. Documentos por categorías, fechas, versiones, búsqueda e historial; nunca obligatorio.
95. **OCR y extracción de comprobantes de pago** — Especializado.
96. **Asistente IA para consultar/explicar deudas** — Posterior. Solo a partir de servicios y cálculos deterministas; el LLM no calcula ni inventa datos.

## I. Reglas transversales

- Una fecha programada no es evidencia de pago.
- La cuenta de origen es opcional para pagos históricos o en efectivo.
- El usuario proporciona la distribución real cuando depende de reglas del acreedor.
- No se inventan intereses, comisiones ni recargos.
- La moneda original nunca se sobrescribe por una conversión.
- Las obligaciones compartidas y el reparto general de gastos no forman parte del MVP.
- Los comprobantes son opcionales y de prioridad baja.
