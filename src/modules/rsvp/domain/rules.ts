import { closed, err, invalidInput, limitReached, ok, type Result } from "@/shared/kernel";
import type { EventPhase } from "@/modules/events";
import type { CompanionsMode } from "@/modules/invitations";

export type RsvpSettings = {
  open: boolean;
  deadline: string | null;
  companions: CompanionsMode;
  maxCompanions: number;
};

export type ClosedReason = "cancelado" | "finalizado" | "cerrado" | "vencido";

export type RsvpAvailability = { open: true } | { open: false; reason: ClosedReason };

/** Gratis: hasta 30 respuestas por invitación (ver alcance, "Monetización"). */
export const FREE_PLAN_RESPONSE_LIMIT = 30;

/** ¿Se puede responder ahora? Lo usan la página (para mostrar el formulario) y el servidor. */
export function rsvpAvailability(settings: RsvpSettings, phase: EventPhase, now: Date): RsvpAvailability {
  if (phase === "cancelado") return { open: false, reason: "cancelado" };
  if (phase !== "activo") return { open: false, reason: "finalizado" };
  if (!settings.open) return { open: false, reason: "cerrado" };
  if (settings.deadline && now.getTime() > Date.parse(settings.deadline)) return { open: false, reason: "vencido" };
  return { open: true };
}

export type RsvpAnswer = {
  attending: boolean;
  companionsCount: number;
  companionsNames: string[];
};

/** Deja la respuesta coherente: quien no va no lleva acompañantes; sin nombres si no se piden. */
export function normalizeAnswer(answer: RsvpAnswer, settings: RsvpSettings): RsvpAnswer {
  if (!answer.attending || settings.companions === "no") {
    return { attending: answer.attending, companionsCount: 0, companionsNames: [] };
  }
  if (settings.companions === "cantidad") {
    return { ...answer, companionsNames: [] };
  }
  return { ...answer, companionsNames: answer.companionsNames.map((n) => n.trim()) };
}

/**
 * Reglas que aplica el servidor al recibir una respuesta (ya normalizada).
 * `isNewResponse` es false cuando se modifica una respuesta existente: esas no cuentan para el límite.
 */
export function canAcceptResponse(
  ctx: {
    settings: RsvpSettings;
    phase: EventPhase;
    plan: "gratis" | "completo";
    responsesCount: number;
    isNewResponse: boolean;
    now: Date;
  },
  answer: RsvpAnswer,
): Result<void> {
  const availability = rsvpAvailability(ctx.settings, ctx.phase, ctx.now);
  if (!availability.open) return err(closed(availability.reason));

  if (answer.companionsCount > ctx.settings.maxCompanions) {
    const max = ctx.settings.maxCompanions;
    return err(
      invalidInput([
        { path: "companionsCount", message: max === 0 ? "Esta invitación es solo para vos." : `Podés sumar hasta ${max} ${max === 1 ? "acompañante" : "acompañantes"}.` },
      ]),
    );
  }

  if (ctx.settings.companions === "nombres") {
    const missing = answer.companionsNames.length !== answer.companionsCount || answer.companionsNames.some((n) => n === "");
    if (missing) {
      return err(invalidInput([{ path: "companionsNames", message: "Escribí el nombre de cada acompañante." }]));
    }
  }

  if (ctx.isNewResponse && ctx.plan === "gratis" && ctx.responsesCount >= FREE_PLAN_RESPONSE_LIMIT) {
    return err(limitReached("free_plan_responses"));
  }

  return ok(undefined);
}
