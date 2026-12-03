# MVP-01: alcance de registro y consulta de deudas

- Estado: **aprobado por producto**.
- Tipo de entrega: especificación documental; no implica implementación.
- Alcance: registrar y consultar nuevas deudas pendientes que el usuario debe pagar a terceros.
- Moneda admitida en esta etapa: MXN.

## 1. Objetivo

Permitir que el usuario registre nuevas deudas pendientes, consulte su situación, edite sus datos y elimine registros creados por error. La primera entrega prioriza un registro simple: solo el acreedor y el saldo pendiente son obligatorios.

## 2. Incluido

- Deudas propias pendientes de pago a bancos, instituciones de financiamiento o personas.
- Catálogo inicial fijo de bancos e instituciones de financiamiento que operan en México.
- Opción **Otros** para acreedores no incluidos en el catálogo y personas particulares.
- Nombre y descripción personalizados opcionales.
- Saldo pendiente obligatorio y mayor que cero.
- Importe original, fecha de adquisición, fecha límite de pago, tasa de interés y notas opcionales.
- Moneda única MXN.
- Consulta en lista, total general, búsqueda, filtros y ordenamiento.
- Estado temporal calculado automáticamente: activa o vencida.
- Edición de los datos, incluido acreedor y saldo pendiente.
- Eliminación con confirmación.

## 3. Formulario

### 3.1 Campos obligatorios y visibles

| Campo | Regla |
|---|---|
| Acreedor | Seleccionar una institución del catálogo o **Otros**. |
| Saldo pendiente | Obligatorio, numérico y estrictamente mayor que cero; MXN. |

Al seleccionar **Otros**, mostrar dinámicamente un campo independiente para capturar el nombre del acreedor. El campo personalizado no crea ni modifica elementos del catálogo.

### 3.2 Información adicional

Agrupar en una sección desplegable, cerrada inicialmente:

| Campo | Regla |
|---|---|
| Nombre de la deuda | Opcional; etiqueta breve para identificarla. |
| Descripción | Opcional; contexto libre adicional. |
| Importe original | Opcional; puede desconocerse. No sustituye al saldo pendiente. |
| Fecha de adquisición | Opcional. |
| Fecha límite de pago | Opcional. |
| Tasa de interés | Opcional; puede omitirse si no aplica o se desconoce. |
| Notas | Opcional. |

No se inferirá una tasa de interés ni se calcularán intereses en esta etapa.

## 4. Acreedores y catálogo

- El catálogo inicial contiene bancos e instituciones de financiamiento que operan en México.
- El catálogo es fijo y no puede administrarse desde la aplicación durante el MVP.
- El catálogo se carga como dato inicial versionado, separado de los datos personales del usuario.
- **Otros** habilita un campo de texto independiente para una institución no listada o un acreedor particular (por ejemplo, familiar o amigo).
- Los acreedores personalizados no se incorporan automáticamente al catálogo.
- No se incluye una herramienta administrativa ni un rol de administración de catálogos.

La selección y validación de las fuentes y entradas concretas del catálogo inicial se realizará como tarea de preparación de datos; este documento no inventa ni congela una lista de instituciones.

## 5. Consulta y lista

Cada elemento de la lista presenta:
- acreedor;
- nombre de la deuda, si existe;
- saldo pendiente en MXN;
- fecha límite, si existe;
- etiqueta **Vencida** cuando corresponda.

La pantalla presenta el total de saldos pendientes. El total se recalcula tras crear, editar o eliminar una deuda y, cuando se aplica una búsqueda o filtro, representa únicamente los resultados visibles. La interfaz debe identificar que se trata de un total filtrado.

### 5.1 Estado temporal

El estado se deriva del saldo y la fecha límite:
- **Activa:** saldo pendiente mayor que cero y fecha límite igual o posterior a la fecha actual, o sin fecha límite.
- **Vencida:** saldo pendiente mayor que cero y fecha límite anterior a la fecha actual.

No se exponen estados liquidados en MVP-01, ya que no se pueden registrar saldos cero.

### 5.2 Orden predeterminado

1. Deudas activas sin fecha límite.
2. Deudas activas con fecha límite, de la más próxima a la más lejana.
3. Deudas vencidas.

El usuario también puede ordenar por saldo pendiente (ascendente/descendente) o fecha límite (ascendente/descendente). Al ordenar por fecha límite, los registros sin fecha se mantienen en una posición consistente y visible; el orden predeterminado descrito arriba conserva las deudas activas sin vencimiento al inicio.

### 5.3 Búsqueda y filtros

- Búsqueda por nombre del acreedor, nombre de la deuda o descripción.
- Filtro por acreedor/institución.
- Filtro por estado (activa o vencida).
- Los filtros y la búsqueda pueden combinarse.
- El total mostrado corresponde al conjunto resultante.

### 5.4 Estados vacíos

- Sin deudas registradas: mostrar un mensaje equivalente a «Todavía no tienes deudas registradas» y la acción «Registrar mi primera deuda».
- Búsqueda/filtros sin coincidencias: mostrar un mensaje específico de ausencia de resultados, distinto del estado sin registros.

## 6. Edición y eliminación

- Se permite editar acreedor, saldo pendiente y cualquier dato opcional.
- El saldo se puede modificar directamente en MVP-01.
- Eliminar requiere confirmación explícita.
- No se define todavía un historial de cambios de saldo ni una bitácora financiera de esta operación.
- La futura incorporación de pagos deberá introducir trazabilidad suficiente para explicar los cambios de saldo y mantener consistencia con el historial de pagos.

## 7. Fuera de alcance

- Préstamos otorgados y cuentas por cobrar.
- Registro de pagos o abonos.
- Cálculo automático o distribución de intereses, capital, comisiones y cargos.
- Pagos programados, domiciliaciones, calendario y notificaciones.
- Registro de deudas liquidadas, saldo cero o historial de obligaciones anteriores.
- Multimoneda.
- Documentos y comprobantes.
- Administración de catálogos, roles administrativos o aplicación de administración.
- Refinanciamiento, reestructuras, simulaciones y reportes avanzados.

## 8. Principios de implementación futura

- El alcance aprobado no autoriza por sí mismo cambios de código o esquema.
- Usar Decimal/NUMERIC para importes; nunca float.
- No interpretar importe original como saldo pendiente.
- No asumir intereses ni condiciones que el usuario no proporcionó.
- Mantener el catálogo inicial separado de los datos personalizados.
- Diseñar la futura evolución de pagos sin permitir doble contabilización ni pérdida de trazabilidad.
