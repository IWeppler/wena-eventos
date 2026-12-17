import type { SupabaseClient } from "@supabase/supabase-js";
import type { EventRow, InvitationRow } from "@/shared/lib/memory-db";
import type { PublishedInvitationReader } from "../domain/public-invitation";

type PublicRow = Pick<InvitationRow, "id" | "slug" | "name" | "starts_at" | "venue_name" | "venue_address" | "maps_url" |
  "rsvp_open" | "rsvp_deadline" | "companions" | "max_companions" | "published_config"> & {
    events: Pick<EventRow, "id" | "type" | "title" | "hosts" | "main_date" | "status" | "plan">;
  };

export function createSupabaseInvitationReader(supabase: SupabaseClient): PublishedInvitationReader {
  return {
    async findBySlug(slug) {
      const { data: row, error } = await supabase.from("invitations")
        .select(`id, slug, name, starts_at, venue_name, venue_address, maps_url,
          rsvp_open, rsvp_deadline, companions, max_companions, published_config,
          events!inner(id, type, title, hosts, main_date, status, plan)`)
        .eq("slug", slug).eq("status", "publicada").neq("events.status", "archivado")
        .maybeSingle().overrideTypes<PublicRow, { merge: false }>();
      if (error) throw new Error("No se pudo consultar la invitación publicada.", { cause: error });
      if (!row || row.published_config == null) return null;

      const event = row.events;
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        startsAt: row.starts_at,
        venue: { name: row.venue_name, address: row.venue_address, mapsUrl: row.maps_url },
        rsvp: { open: row.rsvp_open, deadline: row.rsvp_deadline, companions: row.companions, maxCompanions: row.max_companions },
        event: { id: event.id, type: event.type, title: event.title, hosts: event.hosts, mainDate: event.main_date, status: event.status, plan: event.plan },
        publishedConfig: row.published_config,
      };
    },
  };
}
