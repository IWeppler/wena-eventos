"use server";

import { headers } from "next/headers";
import { describeRsvpError, submitRsvp, type RsvpPayload, type SaveRsvpResult } from "@/modules/rsvp";
import { takeToken } from "@/shared/lib/rate-limit";
import { supabaseServiceClient } from "@/shared/supabase/service";

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 10 * 60_000;

/** Guarda la respuesta de un invitado. La validación completa la hace el caso de uso. */
export async function saveRsvp(payload: RsvpPayload): Promise<SaveRsvpResult> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const slug = typeof payload?.slug === "string" ? payload.slug.slice(0, 120) : "";

  if (!takeToken(`rsvp:${ip}:${slug}`, MAX_ATTEMPTS, WINDOW_MS)) {
    return { ok: false, message: "Hubo muchos intentos seguidos. Esperá unos minutos y probá de nuevo." };
  }

  const result = await submitRsvp(payload, slug, supabaseServiceClient());
  if (!result.ok) return { ok: false, ...describeRsvpError(result.error) };

  // El panel de invitados lee las respuestas con la sesión del organizador en cada carga.
  return {
    ok: true,
    attending: result.value.attending,
    editPath: `/e/${result.value.slug}/respuesta/${result.value.editToken}`,
  };
}
