import { z } from "zod";
import { err, invalidInput, ok, type Result, type InputIssue } from "@/shared/kernel";
import { BLOCK_TYPES, blockSchemas, type BlockProps, type BlockType } from "./blocks";

export const CURRENT_SCHEMA_VERSION = 3;

export type Block = {
  [K in BlockType]: { id: string; type: K; enabled: boolean; props: BlockProps<K> };
}[BlockType];

/** Lo que se guarda en draft_config / published_config. */
export type InvitationConfig = {
  schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  templateId: string;
  paletteId: string;
  fontPairId: string;
  blocks: Block[];
};

const EnvelopeSchema = z.object({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  templateId: z.string().min(1),
  paletteId: z.string().min(1),
  fontPairId: z.string().min(1),
  blocks: z
    .array(z.object({ id: z.string().min(1), type: z.enum(BLOCK_TYPES), enabled: z.boolean(), props: z.unknown() }))
    .max(30),
});

/**
 * Lleva una configuración vieja a la versión actual (v1 → v2 → v3).
 * Por ahora solo existe la v3; cada cambio de esquema agrega un paso acá.
 */
export function migrateConfig(raw: unknown): unknown {
  return raw;
}

/**
 * - strict: cualquier bloque inválido es un error (guardar y publicar).
 * - lenient: descarta bloques inválidos (renderizar algo ya publicado sin romper la página).
 */
export function parseConfig(raw: unknown, mode: "strict" | "lenient"): Result<InvitationConfig> {
  const envelope = EnvelopeSchema.safeParse(migrateConfig(raw));
  if (!envelope.success) {
    return err(invalidInput(envelope.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))));
  }

  const issues: InputIssue[] = [];
  const blocks: Block[] = [];
  envelope.data.blocks.forEach((b, index) => {
    const props = blockSchemas[b.type].safeParse(b.props ?? {});
    if (props.success) {
      blocks.push({ id: b.id, type: b.type, enabled: b.enabled, props: props.data } as Block);
    } else {
      for (const i of props.error.issues) {
        issues.push({ path: ["blocks", index, "props", ...i.path].join("."), message: i.message });
      }
    }
  });

  if (mode === "strict" && issues.length > 0) return err(invalidInput(issues));
  return ok({ ...envelope.data, schemaVersion: CURRENT_SCHEMA_VERSION, blocks });
}
