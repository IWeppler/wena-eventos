import type { SupabaseClient } from "@supabase/supabase-js";
import { blockDefaults, CURRENT_SCHEMA_VERSION, resolveTheme, type Block, type InvitationConfig } from "@/modules/templates";
import type { EventPlan, EventType } from "@/modules/events";
import { getInvitationForEditor, saveDraft, type InvitationEditorRepository } from "../application/editor";
import { DraftEnvelopeSchema, detailsFromRows } from "../domain/draft";

export function initialInvitationConfig(templateId = "moderna"): InvitationConfig {
  const { template } = resolveTheme({ templateId, paletteId: "", fontPairId: "" });
  const isTrip = template.id === "escapada";
  const blocks: Block[] = [
    { id: "portada", type: "cover", enabled: true, props: blockDefaults.cover },
    { id: "ubicacion", type: "location", enabled: true, props: isTrip ? { title: "Punto de encuentro" } : blockDefaults.location },
  ];
  if (isTrip) {
    blocks.push({ id: "itinerario", type: "schedule", enabled: true, props: { title: "Plan del viaje", items: [] } });
  }
  blocks.push({ id: "rsvp", type: "rsvp", enabled: true, props: blockDefaults.rsvp });

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    templateId: template.id,
    paletteId: template.defaultPaletteId,
    fontPairId: template.defaultFontPairId,
    blocks,
  };
}

type InvitationData = Parameters<typeof detailsFromRows>[1] & {
  id: string;
  slug: string;
  template_id: string;
  status: "borrador" | "publicada" | "despublicada";
  draft_version: number;
  draft_config: Record<string, unknown>;
  draft_details: unknown;
  published_config: unknown;
  events: Parameters<typeof detailsFromRows>[0] & { id: string; type: EventType; plan: EventPlan };
};

export function organizerDrafts(supabase: SupabaseClient) {
  const repo: Pick<InvitationEditorRepository, "load" | "saveDraft"> = {
    async load(invitationId) {
      const { data: inv, error } = await supabase.from("invitations")
        .select(`id, slug, template_id, status, draft_version, draft_config, draft_details, published_config,
          name, starts_at, venue_name, venue_address, maps_url, rsvp_open, rsvp_deadline, companions, max_companions,
          events!inner(id, type, plan, title, hosts)`)
        .eq("id", invitationId).maybeSingle().overrideTypes<InvitationData>();
      if (error) throw new Error("No se pudo cargar la invitación.", { cause: error });
      if (!inv) return null;

      const event = inv.events;
      const current = detailsFromRows(event, inv);
      const parsed = DraftEnvelopeSchema.safeParse({ details: inv.draft_details, config: inv.draft_config });
      return {
        invitationId: inv.id,
        eventId: event.id,
        slug: inv.slug,
        status: inv.status,
        draftVersion: inv.draft_version,
        eventType: event.type,
        plan: event.plan,
        draft: {
          details: parsed.success ? parsed.data.details : current,
          config: Object.keys(inv.draft_config).length ? inv.draft_config : initialInvitationConfig(inv.template_id),
        },
        published: inv.published_config ? { details: current, config: inv.published_config } : null,
      };
    },
    async saveDraft(invitationId, baseVersion, draft) {
      const { data, error } = await supabase.from("invitations")
        .update({ draft_details: draft.details, draft_config: draft.config, draft_version: baseVersion + 1 })
        .eq("id", invitationId).eq("draft_version", baseVersion)
        .select("draft_version").maybeSingle();
      if (error) throw new Error("No se pudo guardar el borrador.", { cause: error });
      return data ? { ok: true, version: data.draft_version } : { ok: false };
    },
  };

  return {
    load: (invitationId: string) => getInvitationForEditor(invitationId, { repo }),
    save: (input: Parameters<typeof saveDraft>[0]) => saveDraft(input, { repo }),
  };
}
