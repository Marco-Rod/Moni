# Visión de Moni

Resumen general del producto al 25 de diciembre de 2026. El detalle vive en los documentos enlazados; si algo no coincide, prevalecen ellos y se corrige este resumen.

## Qué es

Moni es una aplicación personal de finanzas con un asistente de IA local. Empieza como una herramienta para una sola persona, en español de México y en pesos (MXN). La arquitectura debe permitir más usuarios en el futuro, sin construir desde ahora cuentas, roles ni permisos compartidos.

## Principios

- **Privacidad:** los datos financieros no salen del equipo sin una decisión explícita y aprobada.
- **La IA explica, no calcula:** las cifras las calcula el backend ([ADR-0002](../decisions/0002-llm-no-calcula.md)). El asistente consulta datos solo mediante funciones definidas y de solo lectura.
- **La persona decide:** ningún pago se registra por una fecha o domiciliación sin su confirmación.
- **Nada se cuenta dos veces:** el capital de un préstamo, los pagos de capital y los pagos de tarjetas no duplican ingresos ni gastos.
- **Incrementos pequeños:** se construye una parte bien definida a la vez.

Las reglas técnicas que aplican estos principios están en [`AGENTS.md`](../../AGENTS.md).

## Dónde está cada parte

| Parte | Estado |
|---|---|
| Entorno local, CI y entorno de pruebas | Implementado |
| Deudas propias pendientes (MVP-01) | Implementado |
| Abonos a deudas y deudas liquidadas (MVP-02) | Implementado, salvo corregir y eliminar abonos en la pantalla |
| Resto del módulo de deudas | Dirección futura |
| Categorías, movimientos, pagos fijos y resumen mensual | Dirección futura |
| Presupuestos, alertas y simuladores | Dirección futura |
| Asistente, documentos, importación CSV y recomendaciones | Dirección futura |

Algunas partes futuras ya tienen tablas en la base de datos. Eso no significa que estén aprobadas ni que funcionen.

## Lo aprobado: MVP-01

Registrar, consultar, buscar, filtrar, ordenar, editar y eliminar deudas propias pendientes, en MXN y con saldo mayor que cero.

No incluye pagos ni abonos, cálculo de intereses, deudas liquidadas, préstamos otorgados, recordatorios, otras monedas ni administración del catálogo. La lista completa está en el [alcance](debt-mvp-01-scope.md).

## Lo aprobado: MVP-02

Registrar, corregir y eliminar abonos a una deuda, con el saldo calculado por el backend, y consultar las deudas liquidadas. No incluye intereses, pagos programados, cuentas ni gastos. Ver la [especificación](../specs/debt-mvp-02-payments.md).

## Dirección futura

No autoriza construir nada. Cada parte necesita su propio alcance, escenarios, criterios de aceptación y aprobación.

- **Deudas:** el resto de los pagos (cuentas, agrupados, distribución), intereses e historial, seguimiento, y préstamos recibidos y otorgados. Ver el [roadmap del módulo](../planning/debt-module-roadmap.md) y su [backlog](debt-module-scope.md).
- **Resto de Moni:** ver el [roadmap general](../roadmap.md).

## Decisiones pendientes

- Cómo se relaciona un abono con los gastos y las cuentas, y si el historial de saldos se guarda.
- Cómo se calculan los intereses.
- Cómo se modelan los préstamos otorgados, como dominio separado de las deudas.
- Alcance de recordatorios y notificaciones.
- Alcance de presupuestos. Inversiones, cuentas bancarias y sincronización con bancos no tienen decisión.
- Inicio de sesión, antes de admitir a más de una persona.
- Pruebas con base de datos en el CI y compatibilidad con PowerShell.

## Antes de agregar una funcionalidad

1. Confirmar si pertenece a lo aprobado o a una etapa futura.
2. Proponer su alcance y sus exclusiones.
3. Resolver las reglas del dominio y sus efectos en las cuentas.
4. Definir criterios de aceptación, incluidos los casos de error.
5. Revisar privacidad, permisos, migraciones y pruebas.
6. Registrar la decisión y obtener aprobación explícita.
7. Construir en partes pequeñas y revisables.
