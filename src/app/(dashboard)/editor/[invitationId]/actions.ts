"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getOrganizerSession } from "@/modules/identity";
import {
  organizerDrafts,
  publishInvitation,
  saveInvitationDraft,
  validatePublication,
  type EditorDoc,
  type PublishResult,
  type SaveDraftResult,
} from "@/modules/invitations";
import { requiresCompletePlan } from "@/modules/templates";
import { publishedInvitationsEnabled, supabaseServiceClient } from "@/shared/supabase/service";
import { isDemoEditor } from "./guard";

type Input = { invitationId: string; baseVersion: number; draft: EditorDoc };

const DraftInput = z.object({ invitationId: z.string().min(1).max(80), baseVersion: z.number().int().min(1).max(2_147_483_646), draft: z.unknown() });
const requiresPlan: PublishResult = { ok: false, conflict: false, message: "Para publicar este diseño necesitás el plan Completo." };

export async function saveDraftAction(input: Input): Promise<SaveDraftResult> {
  const parsed = DraftInput.safeParse(input);
  const failed = { ok: false, conflict: false, message: "No se pudo guardar." } as const;
  if (!parsed.success) return failed;

  try {
    const draft = parsed.data;
    if (isDemoEditor(draft.invitationId)) {
      const result = await saveInvitationDraft(draft);
      return result.ok ? { ok: true, version: result.value.version } : { ...failed, conflict: result.error.code === "conflict" };
    }
    const session = await getOrganizerSession();
    if (!session) return { ...failed, message: "Tu sesión terminó. Volvé a ingresar para guardar." };
    if (!z.uuid().safeParse(draft.invitationId).success) return failed;
    const result = await organizerDrafts(session.supabase).save(draft);
    return result.ok ? { ok: true, version: result.value.version } : { ...failed, conflict: result.error.code === "conflict" };
  } catch {
    return failed;
  }
}

export async function publishAction(input: Input): Promise<PublishResult> {
  const parsed = DraftInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, conflict: false, message: "La publicación todavía no está disponible." };
  }
  if (!isDemoEditor(parsed.data.invitationId)) return publishOrganizerInvitation(parsed.data);
  const r = await publishInvitation(parsed.data);
  if (!r.ok) {
    if (r.error.code === "requires_payment") return requiresPlan;
    if (r.error.code === "invalid_input") {
      return { ok: false, conflict: false, message: "Faltan datos para publicar.", issues: [...r.error.issues] };
    }
    return { ok: false, conflict: r.error.code === "conflict", message: "No se pudo publicar. Probá de nuevo en un rato." };
  }

  // La invitación pública se vuelve a generar con lo recién publicado. El tag del evento
  // cubre las otras invitaciones del mismo evento (los nombres y el título son compartidos).
  updateTag(`invitation:${r.value.invitationId}`);
  updateTag(`event:${r.value.eventId}`);
  return { ok: true, version: r.value.version, slug: r.value.slug };
}

async function publishOrganizerInvitation(input: z.infer<typeof DraftInput>): Promise<PublishResult> {
  const unavailable = { ok: false, conflict: false, message: "No se pudo publicar la invitación." } as const;
  if (!publishedInvitationsEnabled() || !z.uuid().safeParse(input.invitationId).success) return unavailable;
  const session = await getOrganizerSession();
  const service = supabaseServiceClient();
  if (!session || !service) return unavailable;

  const invitation = await organizerDrafts(session.supabase).load(input.invitationId);
  if (!invitation.ok) return unavailable;
  const publication = validatePublication(input.draft);
  if (!publication.ok) {
    const issues = publication.error.code === "invalid_input" ? [...publication.error.issues] : undefined;
    return { ...unavailable, message: "Faltan datos para publicar.", issues };
  }
  const { details, config, mainDate } = publication.value;
  if (invitation.value.plan === "gratis" && requiresCompletePlan(config)) return requiresPlan;

  const { data, error } = await service.rpc("publish_invitation", {
    p_invitation_id: input.invitationId, p_base_version: input.baseVersion,
    p_details: details, p_config: config, p_main_date: mainDate,
  }).single().overrideTypes<{ slug: string; event_id: string; draft_version: number }, { merge: false }>();
  if (error) return { ...unavailable, conflict: error.code === "P0001" && error.hint === "draft_version" };
  if (!data) return unavailable;

  updateTag(`invitation-slug:${data.slug}`);
  updateTag(`invitation:${input.invitationId}`);
  updateTag(`event:${data.event_id}`);
  return { ok: true, version: data.draft_version, slug: data.slug };
}
