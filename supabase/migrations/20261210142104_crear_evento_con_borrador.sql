-- Ambos registros se crean con los permisos y las políticas RLS del organizador.
create function public.create_event_with_draft(
  p_type public.event_type,
  p_title text,
  p_main_date date,
  p_starts_at timestamptz,
  p_slug text,
  p_template_id text,
  p_config jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_event_id uuid;
  new_invitation_id uuid;
begin
  insert into public.events (type, title, main_date)
  values (p_type, p_title, p_main_date)
  returning id into new_event_id;

  insert into public.invitations (event_id, name, slug, template_id, starts_at, draft_config)
  values (new_event_id, 'Invitación', p_slug, p_template_id, p_starts_at, p_config)
  returning id into new_invitation_id;

  return new_invitation_id;
end;
$$;

revoke execute on function public.create_event_with_draft(public.event_type, text, date, timestamptz, text, text, jsonb)
  from public, anon;
grant execute on function public.create_event_with_draft(public.event_type, text, date, timestamptz, text, text, jsonb)
  to authenticated;
