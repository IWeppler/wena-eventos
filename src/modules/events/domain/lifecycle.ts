export type EventType = "quince" | "cumpleanos" | "casamiento" | "otro";
export type EventStatus = "activo" | "finalizado" | "cancelado" | "archivado";
export type EventPlan = "gratis" | "completo";

/**
 * Fase pública del evento, que decide qué ve el invitado:
 * - activo: invitación completa y RSVP según su configuración.
 * - finalizado: ya fue; la invitación se ve pero no acepta respuestas.
 * - expirado: pasaron más de 30 días; se muestra "Este evento ya pasó".
 * - cancelado: aviso de cancelación, sin RSVP.
 */
export type EventPhase = "activo" | "finalizado" | "expirado" | "cancelado";

export const DAYS_VISIBLE_AFTER_EVENT = 30;

const DAY_MS = 86_400_000;
// Argentina no tiene horario de verano: UTC-3 todo el año.
const AR_OFFSET = "-03:00";
// La fiesta termina de madrugada (trasnoche): se da por terminada al mediodía del día siguiente.
const ENDS_NEXT_DAY_AT_MS = 12 * 3_600_000;

export function eventEndsAt(mainDate: string): Date {
  return new Date(Date.parse(`${mainDate}T00:00:00${AR_OFFSET}`) + DAY_MS + ENDS_NEXT_DAY_AT_MS);
}

export function eventPhase(event: { status: EventStatus; mainDate: string }, now: Date): EventPhase {
  if (event.status === "cancelado") return "cancelado";

  const endsAt = eventEndsAt(event.mainDate).getTime();
  const t = now.getTime();
  if (t >= endsAt + DAYS_VISIBLE_AFTER_EVENT * DAY_MS) return "expirado";
  if (t >= endsAt || event.status === "finalizado") return "finalizado";
  return "activo";
}
