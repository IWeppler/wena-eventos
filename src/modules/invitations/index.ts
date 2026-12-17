/**
 * API pública del módulo `invitations`: lo único que otros módulos y `src/app` pueden importar.
 * Invitaciones: borrador/publicada (snapshots), edición, publicación, slug y redirecciones.
 *
 * Capas: ui → application → domain. `domain` no importa React, Next ni Supabase.
 */
import { logDomainEvents } from "@/shared/lib/domain-events";
import { memoryDb } from "@/shared/lib/memory-db";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getInvitationForEditor as getForEditorUseCase,
  publishInvitation as publishUseCase,
  saveDraft as saveDraftUseCase,
  type EditorDeps,
} from "./application/editor";
import { createMemoryEditorRepository } from "./infrastructure/memory-editor-repository";
import { createMemoryInvitationReader } from "./infrastructure/memory-invitation-reader";
import { createSupabaseInvitationReader } from "./infrastructure/supabase-invitation-reader";

export type {
  PublicInvitation,
  PublishedInvitationReader,
  CompanionsMode,
} from "./domain/public-invitation";
export { canonicalJson, joinLocal, mainDateFor, type DraftDetails, type InvitationDraft } from "./domain/draft";
export { initialInvitationConfig, organizerDrafts } from "./infrastructure/supabase-drafts";
export { validatePublication, type EditorRecord } from "./application/editor";
export { createMemoryInvitationReader } from "./infrastructure/memory-invitation-reader";
export { createSupabaseInvitationReader } from "./infrastructure/supabase-invitation-reader";
export {
  InvitationEditor,
  type InvitationEditorProps,
  type SaveDraftResult,
  type PublishResult,
} from "./ui/editor/invitation-editor";
export type { EditorDoc } from "./ui/editor/editor-store";

// El editor de desarrollo usa los ejemplos en memoria.
const editorDeps = (): EditorDeps => ({
  repo: createMemoryEditorRepository(memoryDb()),
  events: logDomainEvents,
  now: () => new Date(),
});

/** Invitación publicada por su slug, o null. Sin caché: la cachea quien la llama. */
export function isExampleInvitation(slug: string) {
  return process.env.NODE_ENV === "development" &&
    [...memoryDb().invitations.values()].some((invitation) => invitation.slug === slug);
}

export async function findPublishedInvitation(slug: string, service: SupabaseClient | null) {
  if (isExampleInvitation(slug)) return createMemoryInvitationReader(memoryDb()).findBySlug(slug);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 60) return null;
  return service ? createSupabaseInvitationReader(service).findBySlug(slug) : null;
}

export function getInvitationForEditor(invitationId: string) {
  return getForEditorUseCase(invitationId, editorDeps());
}

export function saveInvitationDraft(input: { invitationId: string; baseVersion: number; draft: unknown }) {
  return saveDraftUseCase(input, editorDeps());
}

export function publishInvitation(input: { invitationId: string; baseVersion: number; draft: unknown }) {
  return publishUseCase(input, editorDeps());
}
