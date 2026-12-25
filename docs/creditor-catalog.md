# Catálogo de acreedores

Lista fija de `creditor_institutions`, cargada por la migración `0002`. Lo que no está aquí se captura en «Otros». Fuentes consultadas el 25 de diciembre de 2026.

| Grupo | Cantidad | Criterio | Fuente |
|---|---|---|---|
| Bancos | 54 | Todos los de banca múltiple, con el nombre que usa la CNBV | [CNBV, Comunicado No. 22](https://www.gob.mx/cnbv/prensa/indice-de-capitalizacion-de-la-banca-multiple-al-cierre-de-septiembre-de-2026), 20 de noviembre de 2026, cifras al 30 de septiembre |
| Sofipos | 5 | Las más conocidas: DiDi, Finsus, Klar, Libertad y Stori | [Lista de sofipos en el Fondo de Protección](https://sidof.segob.gob.mx/notas/docFuente/5795599), primer semestre de 2026 |
| Crédito a trabajadores | 3 | Fonacot, Fovissste e Infonavit, por ser acreedores comunes en México | Selección propia, sin lista oficial |

En la lista del Fondo, DiDi aparece como J.P. Sofiexpress y Finsus como Financiera Sustentable de México. Nu aparece ahí por el periodo que cubre, pero ya opera como banco y está como Nubank.

Estar en el catálogo no es una recomendación ni dice nada sobre la solvencia de la institución.

## Actualizar

- Usa una migración nueva; `0002` no se edita una vez integrada.
- `code` no cambia nunca, aunque cambie el nombre comercial.
- No borres instituciones: puede haber deudas que las usen.
- Las migraciones de datos deben funcionar sin conexión (ver [`testing.md`](testing.md)).
