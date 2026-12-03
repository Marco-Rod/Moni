# Especificación funcional: MVP-01 — registro y consulta de deudas

- Estado: **aprobado por producto**.
- Versión: 1.0 documental.
- Depende de: [alcance MVP-01](../product/debt-mvp-01-scope.md).
- No representa funcionalidad implementada.

## RF-01 — Crear deuda

El sistema permite crear una deuda pendiente que el usuario debe pagar a un tercero.

Campos obligatorios:
1. Acreedor: institución seleccionada del catálogo o **Otros**.
2. Saldo pendiente: importe en MXN estrictamente mayor que cero.

Todos los demás campos son opcionales y se muestran dentro de una sección desplegable de información adicional.

## RF-02 — Selección dinámica de acreedor

- El catálogo inicial contiene bancos e instituciones de financiamiento que operan en México.
- El catálogo es fijo durante el MVP y se carga como dato inicial versionado.
- Al seleccionar una entrada del catálogo, no se solicita un nombre personalizado.
- Al seleccionar **Otros**, se muestra un campo de texto para capturar el nombre de la institución o persona.
- El valor personalizado se almacena de forma independiente y no modifica el catálogo.

## RF-03 — Información adicional

La sección desplegable incluye nombre de la deuda, descripción, importe original, fecha de adquisición, fecha límite de pago, tasa de interés y notas. Ninguno de estos datos es requisito para guardar.

El importe original y el saldo pendiente son conceptos independientes. La tasa puede quedar vacía si no aplica o se desconoce. No se calculan intereses.

## RF-04 — Moneda y validación

- La única moneda seleccionable o admitida por el formulario es MXN.
- No se muestra selector de moneda.
- El saldo pendiente es obligatorio y debe ser mayor que cero.
- No se permite crear deudas con saldo cero o negativo.
- El importe original, si se proporciona, no reemplaza ni determina automáticamente el saldo pendiente.

## RF-05 — Consultar deudas

La pantalla lista acreedor, nombre (si existe), saldo pendiente y fecha límite (si existe). Muestra además el total de los saldos pendientes.

## RF-06 — Estado temporal automático

- Activa: saldo mayor que cero y sin fecha límite o fecha límite no vencida.
- Vencida: saldo mayor que cero y fecha límite anterior a la fecha actual.
- El estado se calcula; no requiere edición manual.
- Las deudas vencidas muestran la etiqueta **Vencida**.

## RF-07 — Ordenamiento inicial y manual

Orden inicial:
1. Activas sin fecha límite.
2. Activas con fecha límite, próximas primero.
3. Vencidas.

El usuario puede ordenar por saldo pendiente o fecha límite, en ambos sentidos. La interfaz debe mantener un comportamiento consistente para valores sin fecha.

## RF-08 — Búsqueda, filtros y total

- Buscar por acreedor, nombre de la deuda o descripción.
- Filtrar por acreedor/institución.
- Filtrar por estado activa/vencida.
- Combinar búsqueda y filtros.
- Mostrar el total de los resultados actuales cuando se filtra o busca, identificándolo como tal.

## RF-09 — Editar deuda

Permitir modificar acreedor, saldo pendiente y cualquier dato opcional. El saldo se puede editar directamente en esta etapa. No se exige historial de modificaciones de saldo en MVP-01.

## RF-10 — Eliminar deuda

Permitir eliminar una deuda después de solicitar confirmación explícita.

## RF-11 — Estados vacíos

- Sin deudas: mensaje de bienvenida y acción para registrar la primera.
- Sin coincidencias por búsqueda/filtros: mensaje de resultados vacíos diferente del estado sin registros.

## RF-12 — Catálogo inmutable desde la aplicación

No ofrecer funciones para crear, editar o eliminar instituciones del catálogo en la interfaz del MVP. La opción **Otros** permite capturar un acreedor personalizado sin mutar el catálogo.

## Reglas transversales

- No registrar pagos en esta etapa.
- No generar pagos por fecha de vencimiento ni por domiciliación.
- No calcular ni inferir intereses.
- No admitir préstamos otorgados/cuentas por cobrar.
- No admitir saldos iniciales cero, deudas liquidadas o historial de obligaciones anteriores.
- No introducir multimoneda.
- Los cálculos y validaciones financieras futuros deben ejecutarse en backend con aritmética decimal.
- Esta especificación no aprueba automáticamente un diseño de base de datos, migraciones ni decisiones técnicas no descritas aquí.
