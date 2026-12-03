# ADR-0004: alcance de registro y consulta de deudas — MVP-01

- Estado: **aceptada**.
- Fecha: 2026-12-03.
- Decisor: responsable de producto de Moni.
- Contexto: definición funcional de la primera entrega del módulo de deudas.

## Contexto

El módulo de deudas tiene un dominio amplio, pero la primera entrega debe permitir registrar y consultar obligaciones pendientes sin incorporar todavía pagos, cálculos complejos ni administración de catálogos.

## Decisiones aprobadas

1. MVP-01 incluye únicamente nuevas deudas propias pendientes de pagar a terceros; no incluye préstamos otorgados/cuentas por cobrar.
2. Solo se admiten registros con saldo pendiente mayor que cero. Las deudas liquidadas, con saldo cero o de periodos anteriores quedan fuera de esta entrega.
3. MXN es la única moneda admitida en el formulario.
4. Los únicos campos obligatorios son acreedor y saldo pendiente.
5. El importe original es opcional e independiente del saldo pendiente.
6. Nombre, descripción, fecha de adquisición, fecha límite, tasa de interés y notas son opcionales.
7. Los campos opcionales se agrupan en una sección desplegable; inicialmente solo se muestran los campos obligatorios.
8. El catálogo inicial incluye bancos e instituciones de financiamiento que operan en México y permanece fijo desde la interfaz durante el MVP.
9. La opción **Otros** permite capturar instituciones no listadas y acreedores particulares en un campo independiente y dinámico; no altera el catálogo.
10. El catálogo inicial se carga como dato versionado y separado de los datos personales. La administración mediante rol o aplicación independiente se considera una posibilidad futura, no parte del MVP.
11. El usuario puede editar acreedor y saldo pendiente directamente.
12. La eliminación de una deuda requiere confirmación.
13. La consulta muestra acreedor, nombre si existe, saldo pendiente y fecha límite si existe.
14. La lista permite ordenar por saldo y fecha límite, buscar por acreedor/nombre/descripción y filtrar por acreedor y estado.
15. El total mostrado se calcula sobre todas las deudas o sobre los resultados filtrados, según corresponda.
16. Los estados visibles son activa y vencida, calculados automáticamente a partir del saldo y la fecha límite. Una deuda sin fecha límite es activa.
17. El orden inicial es: activas sin fecha límite; activas con fecha límite próxima primero; vencidas.
18. Los estados vacíos distinguen una cuenta sin deudas de una búsqueda/filtro sin resultados.
19. MVP-01 no registra pagos, no calcula intereses, no administra vencimientos mediante notificaciones y no conserva todavía un historial de cambios de saldo.

## Consecuencias

- El formulario y el flujo de alta son deliberadamente pequeños.
- La lista requiere un criterio de estado derivado de fecha y saldo, además de filtros y agregación de resultados.
- El catálogo necesita una carga inicial versionada, pero no una interfaz administrativa.
- La edición directa del saldo es temporalmente aceptada para esta etapa. Cuando se incorporen pagos, deberá diseñarse trazabilidad para explicar y reconciliar cambios.
- La incorporación posterior de otras monedas, pagos, estados liquidados y administración de catálogos requerirá nuevas decisiones y criterios de aceptación.

## No decidido por este ADR

- Esquema SQL definitivo y migraciones.
- Tecnología concreta para sembrar/versionar el catálogo.
- Lista y fuentes definitivas de instituciones del catálogo inicial.
- Política de borrado físico o lógico.
- Historial/auditoría de cambios de saldo.
- Restricciones adicionales entre importe original y saldo pendiente.
- Diseño visual final y componentes de interfaz.
- Prioridad y fecha de las extensiones futuras.

Estas cuestiones deben resolverse en el diseño técnico o en una decisión posterior, sin alterar los requisitos aprobados.
