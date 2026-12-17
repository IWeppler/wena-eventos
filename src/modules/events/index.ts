/**
 * API pública del módulo `events`: lo único que otros módulos y `src/app` pueden importar.
 * Eventos: ciclo de vida (activo → finalizado → expirado, o cancelado), datos del agasajado, fecha.
 *
 * Capas: ui → application → domain. `domain` no importa React, Next ni Supabase.
 */
export {
  eventPhase,
  eventEndsAt,
  DAYS_VISIBLE_AFTER_EVENT,
  type EventPhase,
  type EventType,
  type EventStatus,
  type EventPlan,
} from "./domain/lifecycle";
