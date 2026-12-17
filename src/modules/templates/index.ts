/**
 * API pública del módulo `templates`: lo único que otros módulos y `src/app` pueden importar.
 * Motor de plantillas y bloques: esquemas de bloques, InvitationConfig versionado y renderizador.
 *
 * Capas: ui → application → domain. `domain` no importa React, Next ni Supabase.
 */
export {
  blockSchemas,
  blockCatalog,
  blockDefaults,
  blockFields,
  BLOCK_TYPES,
  type BlockType,
  type BlockProps,
  type FieldDef,
} from "./domain/blocks";
export { parseConfig, migrateConfig, CURRENT_SCHEMA_VERSION, type InvitationConfig, type Block } from "./domain/config";
export { InvitationRenderer, type InvitationRenderData } from "./ui/invitation-renderer";
export { InvitationCover } from "./ui/invitation-cover";
export { templates, findTemplate, resolveTheme, requiresCompletePlan } from "./ui/registry";
export { formatDay, formatTime, formatShortDate, icsFile, googleCalendarUrl } from "./ui/format";
