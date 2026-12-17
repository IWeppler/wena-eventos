import type { EventPlan, EventType } from "@/modules/events";
import { parseConfig, requiresCompletePlan, type InvitationConfig } from "@/modules/templates";
import {
  err,
  invalidInput,
  notFound,
  ok,
  toInputIssues,
  type DomainError,
  type DomainEventPublisher,
  type InputIssue,
  type Result,
} from "@/shared/kernel";
import {
  DraftEnvelopeSchema,
  PublishDetailsSchema,
  mainDateFor,
  type InvitationDraft,
  type PublishedDetails,
} from "../domain/draft";

export type EditorRecord = {
  invitationId: string;
  eventId: string;
  slug: string;
  status: "borrador" | "publicada" | "despublicada";
  draftVersion: number;
  eventType: EventType;
  plan: EventPlan;
  draft: InvitationDraft;
  /** Lo que ven hoy los invitados; null si nunca se publicó. */
  published: InvitationDraft | null;
};

export interface InvitationEditorRepository {
  load(invitationId: string): Promise<EditorRecord | null>;
  /** Guarda si la versión del borrador sigue siendo `baseVersion`; devuelve la nueva. */
  saveDraft(invitationId: string, baseVersion: number, draft: InvitationDraft): Promise<{ ok: true; version: number } | { ok: false }>;
  /** Escribe los datos en las tablas y copia la configuración a published_config, en una transacción. */
  publish(invitationId: string, input: { details: PublishedDetails; config: InvitationConfig; mainDate: string; at: string }): Promise<void>;
}

export type EditorDeps = {
  repo: InvitationEditorRepository;
  events: DomainEventPublisher;
  now: () => Date;
};

const MAX_DRAFT_BYTES = 200_000;
const conflict = (): DomainError => ({
  code: "conflict",
  message: "La invitación se editó en otra pestaña o dispositivo.",
});

/** Lo que abre el editor. El repositorio acota la lectura a la sesión actual. */
export async function getInvitationForEditor(invitationId: string, deps: { repo: Pick<InvitationEditorRepository, "load"> }): Promise<Result<EditorRecord>> {
  const record = await deps.repo.load(invitationId);
  return record ? ok(record) : err(notFound());
}

/** Autoguardado. El borrador puede estar incompleto; solo se exige su forma. */
export async function saveDraft(
  input: { invitationId: string; baseVersion: number; draft: unknown },
  deps: { repo: Pick<InvitationEditorRepository, "saveDraft"> },
): Promise<Result<{ version: number }>> {
  const draft = checkDraft(input.draft);
  if (!draft.ok) return draft;

  const saved = await deps.repo.saveDraft(input.invitationId, input.baseVersion, draft.value);
  return saved.ok ? ok({ version: saved.version }) : err(conflict());
}

/**
 * "Publicar" / "Publicar cambios": guarda el borrador, lo valida completo y lo pone al aire.
 * Los invitados nunca ven un estado intermedio.
 */
export async function publishInvitation(
  input: { invitationId: string; baseVersion: number; draft: unknown },
  deps: EditorDeps,
): Promise<Result<{ slug: string; eventId: string; invitationId: string; version: number }>> {
  const record = await deps.repo.load(input.invitationId);
  if (!record) return err(notFound());

  const publication = validatePublication(input.draft);
  if (!publication.ok) return publication;
  const { draft, details, config, mainDate } = publication.value;
  if (record.plan === "gratis" && requiresCompletePlan(config)) return err({ code: "requires_payment" });

  const saved = await deps.repo.saveDraft(input.invitationId, input.baseVersion, draft);
  if (!saved.ok) return err(conflict());

  await deps.repo.publish(input.invitationId, {
    details,
    config,
    mainDate,
    at: deps.now().toISOString(),
  });
  await deps.events.publish({ type: "invitation.published", invitationId: input.invitationId });

  return ok({ slug: record.slug, eventId: record.eventId, invitationId: record.invitationId, version: saved.version });
}

export function validatePublication(raw: unknown) {
  const draft = checkDraft(raw);
  if (!draft.ok) return draft;

  const issues: InputIssue[] = [];
  const details = PublishDetailsSchema.safeParse(draft.value.details);
  if (!details.success) issues.push(...prefix("details", toInputIssues(details.error.issues)));
  const config = parseConfig(draft.value.config, "strict");
  if (!config.ok) issues.push(...prefix("config", config.error.code === "invalid_input" ? config.error.issues : []));
  if (!details.success || !config.ok) return err(invalidInput(issues));

  return ok({ draft: draft.value, details: details.data, config: config.value, mainDate: mainDateFor(details.data.invitation.startsAt) });
}

function checkDraft(raw: unknown): Result<InvitationDraft> {
  if (JSON.stringify(raw ?? null).length > MAX_DRAFT_BYTES) {
    return err(invalidInput([{ path: "draft", message: "La invitación es demasiado grande." }]));
  }
  const parsed = DraftEnvelopeSchema.safeParse(raw);
  if (!parsed.success) return err(invalidInput(prefix("details", toInputIssues(parsed.error.issues))));
  const config = parseConfig(parsed.data.config, "lenient");
  if (!config.ok) return err(invalidInput(prefix("config", config.error.code === "invalid_input" ? config.error.issues : [])));
  return ok({ details: parsed.data.details, config: parsed.data.config });
}

const prefix = (root: string, issues: readonly InputIssue[]) =>
  issues.map((i) => ({ path: i.path.startsWith(`${root}.`) || i.path === root ? i.path : `${root}.${i.path}`, message: i.message }));
