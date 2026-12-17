alter table public.responses add column song_suggestion text
  check (song_suggestion is null or char_length(btrim(song_suggestion)) between 1 and 200);

create index responses_invitation_event_idx on public.responses (invitation_id, event_id);

-- El servidor valida los datos y verifica el enlace firmado antes de llamar a esta función.
-- El bloqueo de la invitación serializa los reintentos y el límite de respuestas.
create function public.save_rsvp_response(p_answer jsonb, p_contact jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  answer public.responses := jsonb_populate_record(null::public.responses, p_answer);
  invitation public.invitations%rowtype;
  event public.events%rowtype;
  previous public.responses%rowtype;
  normalized_phone text := p_contact ->> 'phone';
begin
  select * into invitation from public.invitations where id = answer.invitation_id for update;
  if not found or invitation.status <> 'publicada' then
    return jsonb_build_object('error', 'not_found');
  end if;

  select * into event from public.events where id = invitation.event_id for share;
  if not found or event.status = 'archivado' then
    return jsonb_build_object('error', 'not_found');
  end if;
  if event.status = 'cancelado' then
    return jsonb_build_object('error', 'cancelado');
  end if;
  if event.status <> 'activo' or now() >= (event.main_date + interval '36 hours') at time zone 'America/Argentina/Buenos_Aires' then
    return jsonb_build_object('error', 'finalizado');
  end if;
  if not invitation.rsvp_open then
    return jsonb_build_object('error', 'cerrado');
  end if;
  if now() > invitation.rsvp_deadline then
    return jsonb_build_object('error', 'vencido');
  end if;
  if answer.companions_count > invitation.max_companions
    or (invitation.companions = 'nombres' and cardinality(answer.companions_names) <> answer.companions_count)
    or (invitation.companions <> 'nombres' and cardinality(answer.companions_names) > 0) then
    return jsonb_build_object('error', 'settings_changed');
  end if;

  answer.event_id := invitation.event_id;
  if not answer.attending or event.type <> 'casamiento' then
    answer.song_suggestion := null;
  end if;

  select * into previous from public.responses
   where invitation_id = answer.invitation_id and client_token = answer.client_token
   for update;

  if found then
    update public.guests set name = p_contact ->> 'name', phone = normalized_phone
     where id = previous.guest_id;
    update public.responses set
      attending = answer.attending, companions_count = answer.companions_count,
      companions_names = answer.companions_names, dietary_notes = answer.dietary_notes,
      song_suggestion = answer.song_suggestion
     where id = previous.id;
    return jsonb_build_object('id', previous.id);
  end if;

  if (p_contact ->> 'existing_response')::boolean then
    return jsonb_build_object('error', 'not_found');
  end if;
  if event.plan = 'gratis' and (select count(*) from public.responses where invitation_id = invitation.id) >= 30 then
    return jsonb_build_object('error', 'limit_reached');
  end if;

  -- Un teléfono coincidente permite reutilizar un invitado sin respuesta previa.
  -- Si ya respondió otro envío, se conserva separado para revisión del organizador.
  perform 1 from public.guests where id = answer.guest_id and event_id = answer.event_id for key share;
  if not found or exists (select 1 from public.responses where invitation_id = answer.invitation_id and guest_id = answer.guest_id) then
    answer.guest_id := (p_contact ->> 'new_guest_id')::uuid;
    insert into public.guests (id, event_id, name, phone, possible_duplicate)
    values (answer.guest_id, answer.event_id, p_contact ->> 'name', normalized_phone, (p_contact ->> 'possible_duplicate')::boolean);
  end if;

  insert into public.responses (id, event_id, invitation_id, guest_id, attending, companions_count,
    companions_names, dietary_notes, song_suggestion, client_token)
  values (answer.id, answer.event_id, answer.invitation_id, answer.guest_id, answer.attending, answer.companions_count,
    answer.companions_names, answer.dietary_notes, answer.song_suggestion, answer.client_token);
  return jsonb_build_object('id', answer.id);
end;
$$;

revoke execute on function public.save_rsvp_response(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.save_rsvp_response(jsonb, jsonb) to service_role;
