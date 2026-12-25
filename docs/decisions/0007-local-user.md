# 0007. Usuario local sin inicio de sesión

- Fecha: 2026-12-25
- Estado: aceptada

## Contexto
Las tablas de datos personales llevan `user_id`, pero Moni es de uso personal y local, y todavía no tiene autenticación.

## Decisión
- Hay un único usuario local, creado por la migración `0003` con un id fijo y un correo ficticio.
- Los routers obtienen el usuario solo mediante `CurrentUser` (`app/api/deps.py`), nunca de un parámetro de la petición.
- No hay contraseñas, roles ni registro en esta etapa.

## Consecuencias
- **Riesgo aceptado:** cualquiera con acceso al equipo, o a los puertos de Moni, puede leer y cambiar los datos. Por eso los puertos se publican solo en `127.0.0.1`.
- No se debe exponer Moni a una red ni a internet mientras no tenga inicio de sesión.
- Para agregarlo bastará con cambiar `get_current_user`; los datos ya quedan asociados a un usuario.
