/**
 * API pública del módulo `rsvp`: lo único que otros módulos y `src/app` pueden importar.
 * Confirmaciones de asistencia: reglas de plazo, acompañantes y límite del plan; idempotencia por token.
 *
 * Capas: ui → application → domain. `domain` no importa React, Next ni Supabase.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRsvpForEdit as getRsvpForEditUseCase } from "./application/get-rsvp-for-edit";
import { submitRsvp as submitRsvpUseCase } from "./application/submit-rsvp";
import { rsvpDeps } from "./infrastructure/container";

export {
  rsvpAvailability,
  FREE_PLAN_RESPONSE_LIMIT,
  type RsvpSettings,
  type RsvpAvailability,
  type ClosedReason,
} from "./domain/rules";
export type { RsvpReceipt } from "./application/submit-rsvp";
export type { RsvpForEdit } from "./application/get-rsvp-for-edit";
export type { RsvpPayload, SaveRsvp, SaveRsvpResult, RsvpFormSettings } from "./ui/types";
export { describeRsvpError, closedMessages } from "./ui/messages";
export { RsvpIsland } from "./ui/rsvp-island";
export { RsvpForm } from "./ui/rsvp-form";
export { spotifyTrackLink } from "./domain/song";

/** Guarda una respuesta (nueva o modificada) con las dependencias reales. */
export function submitRsvp(input: unknown, slug: string, service: SupabaseClient | null) {
  return submitRsvpUseCase(input, rsvpDeps(slug, service));
}

/** Respuesta existente a partir de su enlace de edición. */
export function getRsvpForEdit(input: { slug: string; editToken: string }, service: SupabaseClient | null) {
  return getRsvpForEditUseCase(input, rsvpDeps(input.slug, service));
}
