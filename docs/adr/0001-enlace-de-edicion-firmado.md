# 0001. Enlace para modificar la respuesta: firmado, no guardado

- Fecha: 2026-12-10
- Estado: aceptada

## Contexto

El invitado modifica su respuesta con un enlace secreto. El doc de arquitectura proponía
un `edit_token` aleatorio guardado hasheado en `responses`. Con el token hasheado, si el
navegador reenvía el formulario (doble clic, reintento), el servidor no puede devolver el
mismo enlace: tendría que generar otro y el primero dejaría de funcionar.

## Decisión

El enlace es `<id de la respuesta>.<firma>`, con firma HMAC-SHA256 del id (128 bits) usando
el secreto `RSVP_EDIT_SECRET`. El servidor recalcula la firma para verificar. No se guarda
nada: la columna `edit_token` sale del esquema y se agrega `client_token` (uuid del navegador,
único por invitación) como clave de idempotencia.

## Alternativa descartada

Token aleatorio guardado hasheado: obliga a rotar el enlace en cada reenvío.

## Consecuencias

- Reenviar el formulario devuelve siempre el mismo enlace.
- Rotar `RSVP_EDIT_SECRET` invalida todos los enlaces de edición existentes.
- Si se filtra el secreto, se pueden fabricar enlaces: va solo en variables de entorno del servidor.
- Para revocar un enlace puntual habría que agregar una versión a la firma (no hace falta en el MVP).
