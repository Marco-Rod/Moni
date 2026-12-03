# Criterios de aceptación: MVP-01 — registro y consulta de deudas

- Estado: **aprobados como criterios funcionales**.
- Alcance: pruebas de aceptación de registro, consulta, edición y eliminación.
- Referencia: [especificación funcional MVP-01](debt-mvp-01.md).

## Registro

| ID | Escenario | Resultado esperado |
|---|---|---|
| AC-01 | Registrar con acreedor del catálogo y saldo válido | La deuda se guarda en MXN. |
| AC-02 | Intentar guardar sin acreedor | Se impide guardar y se indica el campo requerido. |
| AC-03 | Intentar guardar sin saldo | Se impide guardar y se indica el campo requerido. |
| AC-04 | Intentar guardar saldo igual a cero | Se rechaza. |
| AC-05 | Intentar guardar saldo negativo | Se rechaza. |
| AC-06 | Seleccionar una institución del catálogo | Se conserva la referencia a la institución seleccionada. |
| AC-07 | Seleccionar **Otros** | Aparece el campo de nombre personalizado. |
| AC-08 | Cambiar de **Otros** a una institución del catálogo | El campo personalizado deja de mostrarse y no se usa como acreedor del registro. |
| AC-09 | Capturar una persona o institución no listada en **Otros** | El nombre se guarda independientemente del catálogo. |
| AC-10 | Omitir toda la información adicional | Se permite guardar con los dos campos obligatorios. |
| AC-11 | Capturar solo algunos campos adicionales | Se permite guardar sin exigir los restantes. |
| AC-12 | Proporcionar importe original y saldo pendiente diferentes | Ambos valores se conservan de forma independiente. |
| AC-13 | Omitir fecha límite | La deuda se guarda y queda activa. |
| AC-14 | Omitir tasa de interés | La deuda se guarda sin inferir una tasa ni calcular intereses. |
| AC-15 | Intentar seleccionar otra moneda | No existe selector; el registro se expresa en MXN. |

## Estados y lista

| ID | Escenario | Resultado esperado |
|---|---|---|
| AC-16 | Deuda con saldo positivo y sin fecha límite | Estado activa. |
| AC-17 | Deuda con fecha límite igual a la fecha actual | Estado activa. |
| AC-18 | Deuda con fecha límite futura | Estado activa. |
| AC-19 | Deuda con fecha límite anterior a la fecha actual y saldo positivo | Estado vencida y etiqueta visible. |
| AC-20 | Entrar al módulo con deudas activas sin vencimiento | Aparecen primero. |
| AC-21 | Existen activas con fecha límite | Se muestran después de las activas sin fecha, ordenadas por vencimiento próximo. |
| AC-22 | Existen deudas vencidas | Se muestran después de las activas. |
| AC-23 | Ordenar por saldo | Se permite ascendente y descendente. |
| AC-24 | Ordenar por fecha límite | Se permite ascendente y descendente; los registros sin fecha se manejan consistentemente. |

## Búsqueda, filtros y totales

| ID | Escenario | Resultado esperado |
|---|---|---|
| AC-25 | Buscar por nombre de acreedor | Se muestran coincidencias. |
| AC-26 | Buscar por nombre de deuda | Se muestran coincidencias. |
| AC-27 | Buscar por descripción | Se muestran coincidencias. |
| AC-28 | Filtrar por acreedor/institución | Solo se muestran las deudas correspondientes. |
| AC-29 | Filtrar por estado | Solo se muestran deudas activas o vencidas según el filtro. |
| AC-30 | Combinar búsqueda y filtros | Se aplican conjuntamente. |
| AC-31 | Consultar sin filtros | El total coincide con la suma de todos los saldos pendientes. |
| AC-32 | Buscar o filtrar | El total coincide con la suma de los resultados y se identifica como filtrado. |
| AC-33 | Crear, editar o eliminar una deuda | El total se recalcula correctamente. |

## Edición y eliminación

| ID | Escenario | Resultado esperado |
|---|---|---|
| AC-34 | Editar acreedor | Se conserva el nuevo acreedor. |
| AC-35 | Editar saldo pendiente con valor mayor que cero | Se actualiza el saldo y el total. |
| AC-36 | Intentar editar saldo a cero o negativo | Se rechaza. |
| AC-37 | Editar campos opcionales | Se conservan los nuevos valores. |
| AC-38 | Solicitar eliminación | Se presenta confirmación antes de eliminar. |
| AC-39 | Cancelar la confirmación | La deuda permanece. |
| AC-40 | Confirmar eliminación | La deuda deja de aparecer y el total se actualiza. |

## Estados vacíos y catálogo

| ID | Escenario | Resultado esperado |
|---|---|---|
| AC-41 | No existen deudas | Mensaje de bienvenida y acción para registrar la primera deuda. |
| AC-42 | Búsqueda/filtros sin coincidencias | Mensaje de ausencia de resultados distinto del estado sin registros. |
| AC-43 | Intentar administrar el catálogo desde la aplicación | No hay opciones para agregar, editar o eliminar instituciones. |
| AC-44 | Cargar catálogo inicial | Se utiliza el conjunto versionado de instituciones que operan en México. |

## Notas para pruebas

- Las pruebas de fechas deben fijar explícitamente la fecha de referencia; no depender del reloj real del entorno.
- Las sumas y comparaciones monetarias deben usar aritmética decimal.
- La implementación debe probarse contra PostgreSQL y cubrir validación de API y comportamiento de interfaz.
- Estos criterios no autorizan la implementación ni definen por sí solos el esquema de persistencia.
