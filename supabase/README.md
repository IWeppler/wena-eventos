# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Auth y borradores en Next.js

1. Aplicá las migraciones al entorno que va a usar la aplicación.
2. Completá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env.local`. Para el proyecto `fmveracuwdnqtrswxpgo`, la URL es `https://fmveracuwdnqtrswxpgo.supabase.co`. El dashboard y el editor usan la sesión del organizador y las políticas RLS.
3. Si el entorno exige confirmación por correo, configurá **Site URL** en Supabase Auth con la URL de la aplicación. En la plantilla **Confirm signup**, usá este enlace:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirmar cuenta</a>
   ```

Desde `/registro`, creá una cuenta y confirmá el correo si corresponde. En `/mis-eventos`, creá un evento, editá su invitación, esperá el autoguardado y recargá el editor. Con otra cuenta, el evento no debe aparecer y abrir su URL de editor debe mostrar que la invitación no existe.

## Publicación, RSVP y canciones sugeridas

Configurá `SUPABASE_SECRET_KEY` y `RSVP_EDIT_SECRET` en el servidor de Next.js. La primera es la clave secreta del proyecto y la segunda firma los enlaces privados de edición del RSVP. Ambas variables habilitan la publicación y la escritura de respuestas reales.

Al confirmar que asiste a un casamiento, cada invitado puede sugerir una canción o pegar el enlace de una pista de Spotify. El organizador la ve en **Mis eventos → Canciones sugeridas**. En desarrollo, la invitación de ejemplo `/e/juli-y-fran` permite probar el formulario con datos de demostración.
