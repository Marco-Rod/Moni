# 0008. Aislamiento de la base de datos de pruebas

- Fecha: 2026-12-25
- Estado: aceptada

## Contexto
Las pruebas crean, migran y borran bases. Un error de configuración no debe alcanzar los datos de desarrollo. Estas decisiones se acordaron antes de implementar #4, pero no estaban en el repositorio. En el compendio de decisiones de producto aparecen como ADR-0006, número que aquí ya usa [otro ADR](0006-debt-persistence.md).

## Decisión
- Las pruebas usan un clúster propio (`moni-test`), sin volumen, red ni credenciales en común con desarrollo.
- Hay tres roles con permisos mínimos: preparar el clúster, migrar bases temporales y probar solo con datos.
- La identidad se demuestra con un marcador guardado en cada base y con el identificador físico del clúster. Comparar direcciones no basta.
- Si la identidad no se puede demostrar, no se modifica ni se borra nada.
- La plantilla pertenece a `moni_test_admin` con `datistemplate=false`. Al clonarla se vuelven a aplicar los permisos de la base, porque PostgreSQL no los copia.
- Las bases se borran sin `FORCE`. PostgreSQL se niega si hay sesiones abiertas, y lo comprueba en la misma operación.
- Encender PostgreSQL es un paso explícito; los comandos de prueba no lo hacen.

## Consecuencias
- Una prueba interrumpida puede dejar una base temporal, que se revisa y borra a mano.
- `moni_test_admin` podría modificar la plantilla, por ser su propietario. El bootstrap, que entra como superusuario, fija su `search_path` para no ejecutar nada que haya dejado ahí.
- Las pruebas con base de datos siguen fuera del CI.

El funcionamiento está en [`testing.md`](../testing.md).
