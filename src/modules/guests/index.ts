/**
 * API pública del módulo `guests`: lo único que otros módulos y `src/app` pueden importar.
 * Lista de invitados: alta, deduplicación por teléfono/nombre normalizado, exportación.
 *
 * Capas: ui → application → domain. `domain` no importa React, Next ni Supabase.
 */
export { matchGuest, normalizeName, normalizePhone, type Guest, type GuestMatch } from "./domain/guest";
export { createMemoryGuestDirectory, type GuestDirectory } from "./infrastructure/memory-guest-directory";
