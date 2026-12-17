import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizePhone, type Guest, type GuestDirectory } from "@/modules/guests";
import { closed, err, limitReached, notFound, ok } from "@/shared/kernel";
import type { GuestRow, ResponseRow } from "@/shared/lib/memory-db";
import type { RsvpRepository, StoredResponse } from "../application/ports";

const responseFields = "id, invitation_id, guest_id, attending, companions_count, companions_names, dietary_notes, song_suggestion, client_token, created_at, updated_at";
const guestFields = "id, event_id, name, phone, source, possible_duplicate, created_at";

function toResponse(row: ResponseRow | null): StoredResponse | null {
  return row && {
    id: row.id, invitationId: row.invitation_id, guestId: row.guest_id, attending: row.attending,
    companionsCount: row.companions_count, companionsNames: row.companions_names, dietaryNotes: row.dietary_notes,
    songSuggestion: row.song_suggestion ?? null, clientToken: row.client_token, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function toGuest(row: GuestRow): Guest {
  return {
    id: row.id, eventId: row.event_id, name: row.name, phone: row.phone, source: row.source,
    possibleDuplicate: row.possible_duplicate, createdAt: row.created_at,
  };
}

export function createSupabaseRsvpRepository(supabase: SupabaseClient): RsvpRepository {
  return {
    async countByInvitation(invitationId) {
      const { count, error } = await supabase.from("responses").select("id", { count: "exact", head: true }).eq("invitation_id", invitationId);
      if (error) throw new Error("No se pudieron contar las respuestas.", { cause: error });
      return count ?? 0;
    },
    async findById(id) {
      const { data, error } = await supabase.from("responses").select(responseFields).eq("id", id)
        .maybeSingle().overrideTypes<ResponseRow, { merge: false }>();
      if (error) throw new Error("No se pudo leer la respuesta.", { cause: error });
      return toResponse(data);
    },
    async findByClientToken(invitationId, token) {
      const { data, error } = await supabase.from("responses").select(responseFields).eq("invitation_id", invitationId).eq("client_token", token)
        .maybeSingle().overrideTypes<ResponseRow, { merge: false }>();
      if (error) throw new Error("No se pudo leer la respuesta.", { cause: error });
      return toResponse(data);
    },
    async save(response, contact) {
      const { data, error } = await supabase.rpc("save_rsvp_response", {
        p_answer: {
          id: response.id, invitation_id: response.invitationId, guest_id: response.guestId, client_token: response.clientToken,
          attending: response.attending, companions_count: response.companionsCount, companions_names: response.companionsNames,
          dietary_notes: response.dietaryNotes, song_suggestion: response.songSuggestion,
        },
        p_contact: {
          name: contact.name, phone: normalizePhone(contact.phone), existing_response: contact.existingResponse,
          new_guest_id: contact.newGuestId, possible_duplicate: contact.possibleDuplicate,
        },
      });
      if (error) throw new Error("No se pudo guardar la respuesta.", { cause: error });
      if (typeof data?.id === "string") return ok(data.id);
      switch (data?.error) {
        case "not_found": return err(notFound());
        case "limit_reached": return err(limitReached("free_plan_responses"));
        case "cancelado":
        case "finalizado":
        case "cerrado":
        case "vencido": return err(closed(data.error));
        default: return err({ code: "conflict", message: "La invitación cambió. Recargá la página y volvé a intentar." });
      }
    },
  };
}

export function createSupabaseGuestReader(supabase: SupabaseClient): Pick<GuestDirectory, "findById" | "listByEvent"> {
  return {
    async findById(id) {
      const { data, error } = await supabase.from("guests").select(guestFields).eq("id", id)
        .maybeSingle().overrideTypes<GuestRow, { merge: false }>();
      if (error) throw new Error("No se pudo leer el invitado.", { cause: error });
      return data ? toGuest(data) : null;
    },
    async listByEvent(eventId) {
      const { data, error } = await supabase.from("guests").select(guestFields).eq("event_id", eventId)
        .order("created_at").overrideTypes<GuestRow[], { merge: false }>();
      if (error) throw new Error("No se pudo consultar la lista de invitados.", { cause: error });
      return data.map(toGuest);
    },
  };
}
