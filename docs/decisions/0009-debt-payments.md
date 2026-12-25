# 0009. Abonos a deudas

- Fecha: 2026-12-25
- Estado: aceptada

## Contexto
El MVP-02 agrega abonos. Hay que decidir de dónde sale el saldo, qué pasa al corregir y qué ocurre con los abonos de una deuda eliminada, que ADR-0006 dejó por revisar.

## Decisión
- El saldo se guarda en la deuda y cada abono lo ajusta en la misma transacción, con la fila de la deuda bloqueada. No se recalcula sumando abonos, porque la persona también puede editarlo: el banco cobra intereses y cargos que Moni no calcula.
- Un abono mayor que el saldo se rechaza.
- Al corregir o eliminar un abono se guardan sus valores anteriores. Todavía no se muestran.
- Eliminar una deuda borra también sus abonos y el rastro de sus correcciones. Se confirma diciendo cuántos abonos se pierden.
- Una deuda está liquidada cuando su saldo es cero. Se calcula, no se guarda, y solo se llega a cero con un abono.
- Un abono no crea gastos.
- Cada formulario envía un identificador propio, para que repetir una petición no registre el abono dos veces.

## Consecuencias
- El saldo no siempre es el importe original menos los abonos.
- Eliminar un abono anterior a una corrección manual del saldo le suma su importe a ese saldo; la persona debe revisarlo.
- El módulo de gastos tendrá que definir cómo tomar en cuenta los abonos sin contarlos dos veces.
