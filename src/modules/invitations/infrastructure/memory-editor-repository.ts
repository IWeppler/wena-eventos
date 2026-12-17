import type { MemoryDb } from "@/shared/lib/memory-db";
import type { InvitationEditorRepository } from "../application/editor";
import { detailsFromRows, type DraftDetails } from "../domain/draft";

export function createMemoryEditorRepository(db: MemoryDb): InvitationEditorRepository {
  return {
    async load(invitationId) {
      const inv = db.invitations.get(invitationId);
      const ev = inv && db.events.get(inv.event_id);
      if (!inv || !ev) return null;
      const current = detailsFromRows(ev, inv);
      return structuredClone({
        invitationId: inv.id,
        eventId: ev.id,
        slug: inv.slug,
        status: inv.status,
        draftVersion: inv.draft_version,
        eventType: ev.type,
        plan: ev.plan,
        draft: { details: (inv.draft_details as DraftDetails | null) ?? current, config: inv.draft_config },
        published:
          inv.status === "publicada" && inv.published_config != null ? { details: current, config: inv.published_config } : null,
      });
    },

    async saveDraft(invitationId, baseVersion, draft) {
      const inv = db.invitations.get(invitationId);
      if (!inv || inv.draft_version !== baseVersion) return { ok: false };
      const version = inv.draft_version + 1;
      db.invitations.set(invitationId, {
        ...inv,
        draft_details: structuredClone(draft.details),
        draft_config: structuredClone(draft.config),
        draft_version: version,
      });
      return { ok: true, version };
    },

    async publish(invitationId, { details, config, mainDate, at }) {
      const inv = db.invitations.get(invitationId);
      const ev = inv && db.events.get(inv.event_id);
      if (!inv || !ev) throw new Error(`Invitación ${invitationId} inexistente`);
      const { invitation: d } = details;

      db.events.set(ev.id, { ...ev, title: details.event.title, hosts: details.event.hosts, main_date: mainDate });
      db.invitations.set(invitationId, {
        ...inv,
        name: d.name,
        starts_at: d.startsAt,
        venue_name: d.venueName,
        venue_address: d.venueAddress,
        maps_url: d.mapsUrl,
        rsvp_open: d.rsvp.open,
        rsvp_deadline: d.rsvp.deadline,
        companions: d.rsvp.companions,
        max_companions: d.rsvp.maxCompanions,
        // El borrador queda igual a lo publicado.
        draft_details: null,
        draft_config: structuredClone(config),
        published_config: structuredClone(config),
        status: "publicada",
        version: inv.version + 1,
        published_at: at,
      });
    },
  };
}
