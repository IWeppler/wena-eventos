-- Esquema inicial de Wena Eventos (MVP).
--
-- Cómo se accede a los datos:
--   * El organizador logueado (rol `authenticated`) lee sus eventos y edita lo que no tiene
--     riesgo: borradores, invitados y respuestas. Las políticas RLS lo limitan a lo suyo y los
--     permisos por columna, a los campos que puede tocar.
--   * Todo lo que cambia lo que ven los invitados o lo que se cobra pasa por el servidor con la
--     clave secreta (rol `service_role`, que no está sujeto a RLS), después de validar en el
--     código: publicar, el plan, los pagos, el estado del evento y las confirmaciones (RSVP).
--   * El rol `anon` no tiene acceso a ninguna tabla. La invitación pública y el RSVP los
--     resuelve el servidor; el navegador nunca habla directo con la base.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------

create type public.event_type as enum ('quince', 'cumpleanos', 'casamiento', 'otro');
create type public.event_status as enum ('activo', 'finalizado', 'cancelado', 'archivado');
create type public.event_plan as enum ('gratis', 'completo');
create type public.invitation_status as enum ('borrador', 'publicada', 'despublicada');
create type public.companions_mode as enum ('no', 'cantidad', 'nombres');
create type public.guest_source as enum ('manual', 'rsvp');
create type public.payment_status as enum ('pendiente', 'aprobado', 'rechazado', 'reintegrado');

-- Funciones internas: en un esquema que la API no expone.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Organizadores
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  -- El rol lo cambia solo el servidor: nunca se autoriza con datos que edita el usuario.
  role text not null default 'organizador' check (role in ('organizador', 'planner', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Cada usuario nuevo de Supabase Auth tiene su perfil. Corre como dueño de la función
-- porque `authenticated` no puede insertar perfiles; no se puede llamar desde la API.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(left(trim(new.raw_user_meta_data ->> 'full_name'), 120), ''));
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Eventos e invitaciones
-- ---------------------------------------------------------------------------

-- Precios editables sin deploy.
create table public.prices (
  code text primary key check (code ~ '^[a-z0-9_]{2,40}$'),
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'ARS' check (currency ~ '^[A-Z]{3}$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Datos compartidos por todas las invitaciones del evento.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Para la etapa Business (eventos de una organización). Todavía sin tabla.
  organization_id uuid,
  type public.event_type not null,
  title text not null check (char_length(title) between 1 and 80),
  hosts text check (char_length(hosts) <= 80),
  -- Fecha local de Argentina de la fiesta principal (lo de la madrugada cuenta como el día anterior).
  main_date date not null,
  cover_photo_path text,
  status public.event_status not null default 'activo',
  plan public.event_plan not null default 'gratis',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_owner_id_idx on public.events (owner_id);
-- Para el cron que marca los eventos finalizados.
create index events_activos_main_date_idx on public.events (main_date) where status = 'activo';

create trigger events_updated_at before update on public.events
  for each row execute function private.set_updated_at();

-- Una invitación por cada parte de la fiesta (cena, trasnoche...).
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- Enlace público: /e/<slug>.
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  -- El diseño de cada plantilla vive en el código; acá solo su id.
  template_id text not null check (template_id ~ '^[a-z0-9-]{1,40}$'),
  starts_at timestamptz not null,
  venue_name text check (char_length(venue_name) <= 80),
  venue_address text check (char_length(venue_address) <= 160),
  maps_url text check (char_length(maps_url) <= 500),

  -- Lo que edita el organizador. `draft_details` guarda los datos del evento y la invitación en
  -- edición (null = iguales a los publicados). `draft_version` sube con cada guardado y evita
  -- que dos pestañas se pisen.
  draft_details jsonb check (draft_details is null or jsonb_typeof(draft_details) = 'object'),
  draft_config jsonb not null default '{}' check (jsonb_typeof(draft_config) = 'object'),
  draft_version integer not null default 1 check (draft_version >= 1),

  -- Lo que ven los invitados. `version` sube con cada publicación.
  published_config jsonb check (published_config is null or jsonb_typeof(published_config) = 'object'),
  status public.invitation_status not null default 'borrador',
  version integer not null default 1 check (version >= 1),
  published_at timestamptz,

  rsvp_open boolean not null default true,
  rsvp_deadline timestamptz,
  companions public.companions_mode not null default 'no',
  max_companions smallint not null default 0 check (max_companions between 0 and 10),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint invitations_publicada_tiene_config
    check (status <> 'publicada' or (published_config is not null and published_at is not null)),
  constraint invitations_acompanantes_coherentes
    check ((companions = 'no') = (max_companions = 0)),
  constraint invitations_cierre_antes_de_la_fiesta
    check (rsvp_deadline is null or rsvp_deadline <= starts_at),
  -- Destino de las claves compuestas de `responses`.
  constraint invitations_id_event_id_key unique (id, event_id)
);

create index invitations_event_id_idx on public.invitations (event_id);

create trigger invitations_updated_at before update on public.invitations
  for each row execute function private.set_updated_at();

-- Si cambia el slug, el enlace viejo sigue funcionando.
create table public.slug_redirects (
  old_slug text primary key,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index slug_redirects_invitation_id_idx on public.slug_redirects (invitation_id);

-- ---------------------------------------------------------------------------
-- Invitados y respuestas
-- ---------------------------------------------------------------------------

-- Una lista por evento, compartida por sus invitaciones.
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  -- Normalizado: los últimos 10 dígitos, sin 54, 9, 0 ni 15.
  phone text check (phone ~ '^[0-9]{6,15}$'),
  source public.guest_source not null default 'rsvp',
  -- Se parece a otro invitado; el organizador decide si los une.
  possible_duplicate boolean not null default false,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint guests_id_event_id_key unique (id, event_id)
);

create index guests_event_id_idx on public.guests (event_id);
create index guests_event_id_phone_idx on public.guests (event_id, phone) where phone is not null;

create trigger guests_updated_at before update on public.guests
  for each row execute function private.set_updated_at();

-- Un invitado responde una vez por invitación.
create table public.responses (
  id uuid primary key default gen_random_uuid(),
  -- Copiado de la invitación: asegura que invitado e invitación sean del mismo evento
  -- y simplifica las políticas.
  event_id uuid not null,
  invitation_id uuid not null,
  guest_id uuid not null,
  attending boolean not null,
  companions_count smallint not null default 0 check (companions_count between 0 and 10),
  companions_names text[] not null default '{}' check (cardinality(companions_names) <= 10),
  dietary_notes text check (char_length(dietary_notes) <= 300),
  -- Lo genera el navegador: si reenvía la misma respuesta, no se duplica.
  -- El enlace para editarla va firmado con HMAC y no se guarda (ADR 0001).
  client_token uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint responses_invitation_fkey foreign key (invitation_id, event_id)
    references public.invitations (id, event_id) on delete cascade,
  constraint responses_guest_fkey foreign key (guest_id, event_id)
    references public.guests (id, event_id) on delete cascade,
  constraint responses_invitation_id_guest_id_key unique (invitation_id, guest_id),
  constraint responses_invitation_id_client_token_key unique (invitation_id, client_token),
  constraint responses_sin_acompanantes_si_no_va
    check (attending or (companions_count = 0 and cardinality(companions_names) = 0))
);

create index responses_event_id_idx on public.responses (event_id);
create index responses_guest_id_idx on public.responses (guest_id, event_id);

create trigger responses_updated_at before update on public.responses
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Pagos (pago único por evento con Mercado Pago)
-- ---------------------------------------------------------------------------

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  -- Un evento con pagos no se borra: el registro del cobro se conserva.
  event_id uuid not null references public.events (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete restrict,
  price_code text not null references public.prices (code),
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'ARS',
  status public.payment_status not null default 'pendiente',
  mp_preference_id text,
  mp_payment_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payments_event_id_idx on public.payments (event_id);
create index payments_user_id_idx on public.payments (user_id);
create index payments_price_code_idx on public.payments (price_code);

create trigger payments_updated_at before update on public.payments
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Publicar: datos del evento + invitación en una sola transacción
-- ---------------------------------------------------------------------------

-- El servidor valida el borrador (zod) y después llama a esta función con la clave secreta.
-- Falla con 'conflict' si el borrador cambió desde que se leyó.
create function public.publish_invitation(
  p_invitation_id uuid,
  p_base_version integer,
  p_details jsonb,
  p_config jsonb,
  p_main_date date
)
returns table (slug text, event_id uuid, version integer, draft_version integer)
language plpgsql
set search_path = ''
as $$
declare
  inv public.invitations%rowtype;
  d jsonb := p_details -> 'invitation';
begin
  select * into inv from public.invitations i where i.id = p_invitation_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if inv.draft_version <> p_base_version then
    raise exception 'conflict' using errcode = 'P0001', hint = 'draft_version';
  end if;

  update public.events e
     set title = p_details -> 'event' ->> 'title',
         hosts = nullif(p_details -> 'event' ->> 'hosts', ''),
         main_date = p_main_date
   where e.id = inv.event_id;

  update public.invitations i
     set name = d ->> 'name',
         starts_at = (d ->> 'startsAt')::timestamptz,
         venue_name = d ->> 'venueName',
         venue_address = d ->> 'venueAddress',
         maps_url = d ->> 'mapsUrl',
         rsvp_open = (d -> 'rsvp' ->> 'open')::boolean,
         rsvp_deadline = (d -> 'rsvp' ->> 'deadline')::timestamptz,
         companions = (d -> 'rsvp' ->> 'companions')::public.companions_mode,
         max_companions = (d -> 'rsvp' ->> 'maxCompanions')::smallint,
         -- El borrador queda igual a lo publicado.
         draft_details = null,
         draft_config = p_config,
         draft_version = i.draft_version + 1,
         published_config = p_config,
         status = 'publicada',
         version = i.version + 1,
         published_at = now()
   where i.id = p_invitation_id
  returning i.slug, i.event_id, i.version, i.draft_version
    into slug, event_id, version, draft_version;

  return next;
end;
$$;

-- Solo el servidor publica (después de validar y de chequear el plan).
revoke execute on function public.publish_invitation(uuid, integer, jsonb, jsonb, date) from public, anon, authenticated;
grant execute on function public.publish_invitation(uuid, integer, jsonb, jsonb, date) to service_role;

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

-- Punto de partida: nadie salvo el servidor. Después se abre lo justo.
revoke all on public.profiles, public.prices, public.events, public.invitations, public.slug_redirects,
  public.guests, public.responses, public.payments from anon, authenticated;
grant all on public.profiles, public.prices, public.events, public.invitations, public.slug_redirects,
  public.guests, public.responses, public.payments to service_role;

alter table public.profiles enable row level security;
alter table public.prices enable row level security;
alter table public.events enable row level security;
alter table public.invitations enable row level security;
alter table public.slug_redirects enable row level security;
alter table public.guests enable row level security;
alter table public.responses enable row level security;
alter table public.payments enable row level security;

-- ¿El evento es del usuario logueado? `events` tiene RLS, así que la subconsulta ya está acotada.
-- (select auth.uid()) se evalúa una vez por consulta, no por fila.

-- Perfil: el propio. Solo puede cambiar su nombre.
grant select, update (full_name) on public.profiles to authenticated;
create policy "perfil propio: ver" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "perfil propio: editar" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Precios activos: los ve cualquier organizador.
grant select on public.prices to authenticated;
create policy "precios activos" on public.prices for select to authenticated
  using (active);

-- Eventos: los propios. Crear con los datos básicos (plan y estado quedan por defecto);
-- editar solo lo que no afecta el cobro ni el ciclo de vida.
grant select, delete on public.events to authenticated;
grant insert (type, title, hosts, main_date) on public.events to authenticated;
grant update (title, hosts, main_date, cover_photo_path) on public.events to authenticated;
create policy "eventos propios: ver" on public.events for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "eventos propios: crear" on public.events for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "eventos propios: editar" on public.events for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "eventos propios: borrar" on public.events for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Invitaciones: las de sus eventos. Se crean como borrador y solo se edita el borrador;
-- publicar es `publish_invitation` desde el servidor.
grant select, delete on public.invitations to authenticated;
grant insert (event_id, name, slug, template_id, starts_at, venue_name, venue_address, maps_url,
  draft_config, draft_details) on public.invitations to authenticated;
grant update (draft_details, draft_config, draft_version) on public.invitations to authenticated;
create policy "invitaciones de mis eventos: ver" on public.invitations for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy "invitaciones de mis eventos: crear" on public.invitations for insert to authenticated
  with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy "invitaciones de mis eventos: editar" on public.invitations for update to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
-- Una invitación publicada se despublica antes de borrarla (desde el servidor).
create policy "invitaciones de mis eventos: borrar" on public.invitations for delete to authenticated
  using (status <> 'publicada'
    and exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));

-- Redirecciones: solo lectura.
grant select on public.slug_redirects to authenticated;
create policy "redirecciones de mis invitaciones" on public.slug_redirects for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id));

-- Invitados: la lista completa de sus eventos.
grant select, delete on public.guests to authenticated;
grant insert (event_id, name, phone, source, notes) on public.guests to authenticated;
grant update (name, phone, notes, possible_duplicate) on public.guests to authenticated;
create policy "invitados de mis eventos: ver" on public.guests for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy "invitados de mis eventos: crear" on public.guests for insert to authenticated
  with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy "invitados de mis eventos: editar" on public.guests for update to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy "invitados de mis eventos: borrar" on public.guests for delete to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));

-- Respuestas: las crea el RSVP (servidor). El organizador las ve, corrige o borra.
grant select, delete on public.responses to authenticated;
grant update (attending, companions_count, companions_names, dietary_notes) on public.responses to authenticated;
create policy "respuestas de mis eventos: ver" on public.responses for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy "respuestas de mis eventos: editar" on public.responses for update to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy "respuestas de mis eventos: borrar" on public.responses for delete to authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));

-- Pagos: solo lectura de los propios. Los escribe el webhook de Mercado Pago (servidor).
grant select on public.payments to authenticated;
create policy "pagos propios" on public.payments for select to authenticated
  using (user_id = (select auth.uid()));
