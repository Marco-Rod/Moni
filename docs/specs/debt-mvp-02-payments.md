# Spec: MVP-02 — abonos a deudas

- Issue: #41
- Estado: **aprobada** el 25 de diciembre de 2026, incluidas las decisiones D1 a D6 ([ADR-0009](../decisions/0009-debt-payments.md)).
- Parte de: [Etapa 2 del roadmap de deudas](../planning/debt-module-roadmap.md) y [escenarios 22 a 34](debt-scenarios.md).

## 1. Problema

Cuando pagas una parte de una deuda, tienes que calcular el saldo nuevo y corregirlo a mano. No queda registro de cuánto pagaste ni cuándo, y una deuda terminada solo se puede eliminar, con lo que se pierde su historia.

## 2. Alcance

### Incluido
- Registrar un abono: importe, fecha y nota opcional.
- El saldo baja por el importe del abono. Lo calcula el backend.
- Ver los abonos de una deuda, del más reciente al más antiguo, y cuánto suman.
- Corregir o eliminar un abono; el saldo se ajusta.
- Deudas liquidadas: al llegar a cero salen de la lista principal y se consultan aparte.

### Fuera de alcance
- Intereses, comisiones y repartir un abono entre capital y otros conceptos.
- Pagos programados, domiciliados o recordatorios.
- Cuentas de origen y efectivo.
- Contar el abono como gasto (ver D6).
- Agrupar abonos, comprobantes, otras monedas y pagos de terceros.
- Porcentajes y barras de avance.

Un abono existe solo cuando la persona lo registra. Nunca se crea por una fecha.

## 3. Decisiones aprobadas

| # | Tema | Decisión | Por qué |
|---|---|---|---|
| D1 | Abonar más de lo que se debe | Se rechaza y se explica. Si debes más de lo registrado, por ejemplo por intereses, primero actualizas el saldo | Un saldo negativo no significa nada, y ajustar solo ocultaría un error de captura |
| D2 | Eliminar una deuda con abonos | Se borran juntos, y la confirmación dice cuántos abonos se perderán | Ya no hace falta eliminar para sacar una deuda pagada de la vista. Resuelve lo que ADR-0006 dejó por revisar |
| D3 | Rastro de las correcciones | Al corregir o eliminar un abono se guarda cómo estaba antes, sin mostrarlo todavía | El módulo ya aprobó conservarlo ([RF-04](debt-management.md)). Lo que no se guarde hoy no se puede recuperar después |
| D4 | Liquidar | Solo se llega a cero con un abono. Editar el saldo a cero se sigue rechazando | Conserva AC-36 y deja constancia de cómo se terminó de pagar |
| D5 | Editar el saldo a mano | Sigue permitido y no cambia los abonos | El banco puede cobrar intereses o cargos que Moni no calcula |
| D6 | Abono y gasto | Un abono no crea ningún gasto | Todavía no hay módulo de gastos. La relación se define ahí, para no contar nada dos veces |

## 4. Reglas

### Abonos
- Importe obligatorio, mayor que cero, con hasta 2 decimales y no mayor que el saldo (D1).
- Fecha obligatoria. La pantalla propone hoy (Ciudad de México). No puede ser futura, porque un abono es algo que ya pasó. Puede ser anterior al registro de la deuda.
- Nota opcional.
- Se permiten varios abonos el mismo día y por el mismo importe.

### Saldo
- El saldo se guarda y se ajusta en la misma operación que el abono. Si algo falla, no cambia ninguno.
- Corregir un abono ajusta el saldo por la diferencia. Eliminarlo se lo devuelve.
- Una corrección que dejaría el saldo por debajo de cero se rechaza.
- Registrar una deuda sigue exigiendo un saldo mayor que cero.
- El orden en que se capturan los abonos no cambia el saldo.

### Estado
- **Liquidada:** saldo igual a cero, sin importar la fecha límite. Se calcula, no se guarda, igual que activa y vencida.
- Una liquidada vuelve a activa o vencida si se corrige o elimina un abono, o si se edita su saldo.
- No admite abonos nuevos mientras su saldo sea cero.

### Lista y total
- La lista principal muestra las deudas con saldo. Las liquidadas se ven con un filtro propio.
- Las liquidadas no cambian el total.
- Si todas están liquidadas, la pantalla lo dice. No muestra la bienvenida de quien no ha registrado nada.

## 5. Pantalla

- **Al tocar una deuda** se abre su detalle: saldo, datos, abonos y las acciones «Abonar» y «Editar». Hoy abre directamente la edición.
- **«Abonar»** también está en cada fila de la lista.
- Después de abonar se ve el saldo nuevo. Si la deuda quedó liquidada, se dice.
- Eliminar un abono pide confirmación, con su importe y fecha.
- El filtro de estado queda así: Todas, Activas, Vencidas y Liquidadas. «Todas» son las que tienen saldo.

## 6. Diseño técnico

- Tabla `debt_payments`: `id`, `debt_id` (`ON DELETE CASCADE`, por D2), `amount NUMERIC(14,2) > 0`, `paid_on`, `notes`, `request_id` y fechas de registro. No lleva `user_id`: pertenece a quien es dueño de la deuda.
- Tabla `debt_payment_changes` (D3): el abono, sus valores anteriores, si se corrigió o eliminó, y cuándo.
- `debts.current_balance` pasa de `> 0` a `>= 0`.
- Cada operación bloquea la fila de la deuda (`SELECT … FOR UPDATE`), para que dos abonos simultáneos no calculen sobre el mismo saldo.
- `request_id` lo genera la pantalla por cada formulario abierto y es único por deuda. Repetir la petición devuelve el abono ya guardado; si llega con otros datos, se rechaza para no ignorar el cambio en silencio. Un abono duplicado bajaría el saldo sin que se note, así que aquí no se pospone como en #38.
- Editar una deuda y abonarle a la vez no se pisan, porque la edición solo envía lo que cambió.
- Migración reversible. Al bajar, se detiene si hay abonos o deudas liquidadas.

| Método | Ruta | Uso |
|---|---|---|
| GET | `/debts/{id}/payments` | Abonos y su suma |
| POST | `/debts/{id}/payments` | Registrar |
| PATCH | `/debts/{id}/payments/{payment_id}` | Corregir |
| DELETE | `/debts/{id}/payments/{payment_id}` | Eliminar |
| GET | `/debts?status=settled` | Liquidadas |

Registrar y corregir devuelven el abono y la deuda con su saldo nuevo.

## 7. Criterios de aceptación

| ID | Escenario | Resultado esperado |
|---|---|---|
| AP-01 | Abonar $500 a una deuda de $2,000 | Saldo $1,500; el abono aparece en el historial |
| AP-02 | Abonar el saldo completo | La deuda queda liquidada y sale de la lista principal |
| AP-03 | Abonar más que el saldo | Se rechaza y el saldo no cambia |
| AP-04 | Abonar cero, un importe negativo o con 3 decimales | Se rechaza |
| AP-05 | Abonar sin fecha o con fecha futura | Se rechaza |
| AP-06 | Abonar con fecha de hoy en Ciudad de México, ya siendo mañana en UTC | Se acepta |
| AP-07 | Registrar dos abonos iguales el mismo día | Se guardan los dos |
| AP-08 | Repetir la misma petición por un fallo de conexión | Se guarda uno solo. Si cambió algún dato, se explica que el abono ya existe |
| AP-09 | Dos abonos simultáneos que juntos superan el saldo | Se acepta uno; el saldo nunca es negativo |
| AP-10 | Corregir un abono de $500 a $300 | El saldo sube $200 |
| AP-11 | Corregir un abono a más de lo que permite el saldo | Se rechaza y nada cambia |
| AP-12 | Corregir solo la fecha o la nota | El saldo no cambia |
| AP-13 | Eliminar un abono | Pide confirmación; el saldo lo recupera |
| AP-14 | Eliminar un abono de una deuda liquidada | Vuelve a activa o vencida, según su fecha límite |
| AP-15 | Corregir o eliminar un abono | Sus valores anteriores quedan guardados |
| AP-16 | Editar el saldo de una deuda con abonos | Se actualiza el saldo; los abonos no cambian |
| AP-17 | Editar el saldo a cero | Se rechaza |
| AP-18 | Deuda liquidada con fecha límite pasada | Se muestra liquidada, no vencida |
| AP-19 | Consultar el total con deudas liquidadas | No lo modifican |
| AP-20 | Filtrar por liquidadas | Solo aparecen esas |
| AP-21 | Todas las deudas liquidadas | Un mensaje propio, distinto de la bienvenida |
| AP-22 | Eliminar una deuda con abonos | La confirmación dice cuántos se perderán, y se borran con ella |
| AP-23 | Consultar o abonar a la deuda de otro usuario | Responde como si no existiera |
| AP-24 | Registrar un abono | No se crea ningún movimiento de gasto |

## 8. Plan de pruebas

- **Unitarias:** estado y total con liquidadas.
- **Integración:** AP-01 a AP-20 y AP-22 a AP-24, incluidos abonos simultáneos con conexiones reales.
- **Migraciones:** subir y bajar con datos, y detenerse si se perderían.
- **Pantalla:** flujos completos, fallos de conexión y doble clic.

## 9. Entregas

1. API: abonos y deudas liquidadas, con su migración. Van juntos porque, sin el estado liquidada, una deuda en cero aparecería como activa.
2. Pantalla: detalle, historial, abonar y liquidadas, con el aviso de D2 al eliminar una deuda. Las liquidadas van aquí para que una deuda pagada no desaparezca sin forma de verla.
3. Pantalla: corregir y eliminar abonos.
