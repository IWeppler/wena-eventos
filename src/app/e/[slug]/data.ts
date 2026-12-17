import { cacheLife, cacheTag } from "next/cache";
import { eventPhase, type EventPhase } from "@/modules/events";
import { findPublishedInvitation, type PublicInvitation } from "@/modules/invitations";
import { rsvpAvailability, type RsvpAvailability } from "@/modules/rsvp";
import { parseConfig, type InvitationConfig } from "@/modules/templates";
import { supabaseServiceClient } from "@/shared/supabase/service";

export type InvitationPageData =
  | { kind: "expired"; title: string; hosts: string | null }
  | {
      kind: "live";
      invitation: PublicInvitation;
      config: InvitationConfig;
      phase: EventPhase;
      availability: RsvpAvailability;
    };

/**
 * Todo lo que necesita la página pública, cacheado hasta que el organizador publique cambios
 * (updateTag('invitation:<id>')) o el cron cambie la fase del evento (revalidateTag).
 * La fase y la disponibilidad del RSVP quedan fijadas al cachear; el navegador vuelve a
 * chequear la fecha límite y el servidor valida todo al recibir una respuesta.
 */
export async function loadInvitationPage(slug: string): Promise<InvitationPageData | null> {
  "use cache";
  cacheLife("max");
  cacheTag(`invitation-slug:${slug}`);

  const invitation = await findPublishedInvitation(slug, supabaseServiceClient());
  if (!invitation) return null;
  cacheTag(`invitation:${invitation.id}`, `event:${invitation.event.id}`);

  const now = new Date();
  const phase = eventPhase(invitation.event, now);
  if (phase === "expirado") {
    return { kind: "expired", title: invitation.event.title, hosts: invitation.event.hosts };
  }

  const config = parseConfig(invitation.publishedConfig, "lenient");
  if (!config.ok) {
    console.error("Configuración publicada inválida", { invitationId: invitation.id, error: config.error });
    return null;
  }

  return {
    kind: "live",
    invitation,
    config: config.value,
    phase,
    availability: rsvpAvailability(invitation.rsvp, phase, now),
  };
}

/** "Sofía: Mis 15", "Juli y Fran: Nos casamos" */
export function eventLabel(event: { title: string; hosts: string | null }): string {
  return event.hosts ? `${event.hosts}: ${event.title}` : event.title;
}
