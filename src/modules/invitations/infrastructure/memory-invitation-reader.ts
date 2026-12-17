import type { MemoryDb } from "@/shared/lib/memory-db";
import type { PublishedInvitationReader } from "../domain/public-invitation";

/**
 * Equivalente en memoria de la función SQL get_published_invitation(slug):
 * solo devuelve invitaciones publicadas, con su published_config.
 */
export function createMemoryInvitationReader(db: MemoryDb): PublishedInvitationReader {
  return {
    async findBySlug(slug) {
      const inv = [...db.invitations.values()].find((i) => i.slug === slug);
      if (!inv || inv.status !== "publicada" || inv.published_config == null) return null;
      const ev = db.events.get(inv.event_id);
      if (!ev || ev.status === "archivado") return null;

      return {
        id: inv.id,
        slug: inv.slug,
        name: inv.name,
        startsAt: inv.starts_at,
        venue: { name: inv.venue_name, address: inv.venue_address, mapsUrl: inv.maps_url },
        rsvp: {
          open: inv.rsvp_open,
          deadline: inv.rsvp_deadline,
          companions: inv.companions,
          maxCompanions: inv.max_companions,
        },
        event: {
          id: ev.id,
          type: ev.type,
          title: ev.title,
          hosts: ev.hosts,
          mainDate: ev.main_date,
          status: ev.status,
          plan: ev.plan,
        },
        publishedConfig: structuredClone(inv.published_config),
      };
    },
  };
}
