import type { MemoryDb, ResponseRow } from "@/shared/lib/memory-db";
import { err, limitReached, notFound, ok } from "@/shared/kernel";
import type { RsvpRepository, StoredResponse } from "../application/ports";
import { FREE_PLAN_RESPONSE_LIMIT } from "../domain/rules";

const toStored = (r: ResponseRow): StoredResponse => ({
  id: r.id,
  invitationId: r.invitation_id,
  guestId: r.guest_id,
  attending: r.attending,
  companionsCount: r.companions_count,
  companionsNames: r.companions_names,
  dietaryNotes: r.dietary_notes,
  songSuggestion: r.song_suggestion ?? null,
  clientToken: r.client_token,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export function createMemoryRsvpRepository(db: MemoryDb): RsvpRepository {
  const byInvitation = (invitationId: string) =>
    [...db.responses.values()].filter((r) => r.invitation_id === invitationId);

  return {
    async countByInvitation(invitationId) {
      return byInvitation(invitationId).length;
    },
    async findById(id) {
      const row = db.responses.get(id);
      return row ? toStored(row) : null;
    },
    async findByClientToken(invitationId, clientToken) {
      const row = byInvitation(invitationId).find((r) => r.client_token === clientToken);
      return row ? toStored(row) : null;
    },
    async save(r, contact) {
      const responses = byInvitation(r.invitationId);
      const existing = responses.find((row) => row.client_token === r.clientToken);
      const id = existing?.id ?? r.id;
      let guestId = existing?.guest_id ?? r.guestId;
      if (existing) {
        const guest = db.guests.get(guestId);
        if (!guest) return err(notFound());
        db.guests.set(guestId, { ...guest, name: contact.name, phone: contact.phone });
      } else {
        if (contact.existingResponse || !contact.newGuestId) return err(notFound());
        if (db.events.get(contact.eventId)?.plan === "gratis" && responses.length >= FREE_PLAN_RESPONSE_LIMIT) {
          return err(limitReached("free_plan_responses"));
        }
        if (!db.guests.has(guestId) || responses.some((row) => row.guest_id === guestId)) {
          guestId = contact.newGuestId;
          db.guests.set(guestId, {
            id: guestId, event_id: contact.eventId, name: contact.name, phone: contact.phone,
            source: "rsvp", possible_duplicate: contact.possibleDuplicate, created_at: r.createdAt,
          });
        }
      }
      db.responses.set(id, {
        id,
        invitation_id: r.invitationId,
        guest_id: guestId,
        attending: r.attending,
        companions_count: r.companionsCount,
        companions_names: r.companionsNames,
        dietary_notes: r.dietaryNotes,
        song_suggestion: r.songSuggestion,
        client_token: r.clientToken,
        created_at: existing?.created_at ?? r.createdAt,
        updated_at: r.updatedAt,
      });
      return ok(id);
    },
  };
}
