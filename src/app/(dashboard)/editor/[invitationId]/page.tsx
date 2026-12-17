import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { getOrganizerSession } from "@/modules/identity";
import { canonicalJson, getInvitationForEditor, InvitationEditor, organizerDrafts } from "@/modules/invitations";
import { parseConfig } from "@/modules/templates";
import { missingPublicationSettings } from "@/shared/supabase/service";
import { publishAction, saveDraftAction } from "./actions";
import { isDemoEditor } from "./guard";

export const metadata: Metadata = {
  title: "Editor | Wena Eventos",
  robots: { index: false, follow: false },
};

const publicationSetupHelp = {
  NEXT_PUBLIC_SUPABASE_URL: "Copiá la URL de tu proyecto desde el botón Connect de Supabase.",
  SUPABASE_SECRET_KEY: "Copiá la clave secreta (sb_secret_…) en Settings → API Keys de tu proyecto de Supabase.",
  RSVP_EDIT_SECRET: "Generá un secreto aleatorio con el comando de .env.example.",
};

// Siempre dinámico: el id es dato de la request y el borrador cambia con cada guardado.
export default function EditorPage({ params }: PageProps<"/editor/[invitationId]">) {
  return (
    <Suspense fallback={<main className="flex-1 bg-lila/50" aria-busy />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/editor/[invitationId]">["params"] }) {
  const { invitationId } = await params;
  const demo = isDemoEditor(invitationId);
  const result = demo ? await getInvitationForEditor(invitationId) : await loadOrganizerDraft(invitationId);

  if (!result.ok) notFound();
  const record = result.value;

  const draftConfig = parseConfig(record.draft.config, "lenient");
  if (!draftConfig.ok) throw new Error(`Borrador ilegible para ${invitationId}`);
  const publishedConfig = record.published ? parseConfig(record.published.config, "lenient") : null;
  const missingSettings = demo ? [] : missingPublicationSettings();

  return (
    <InvitationEditor
      invitationId={record.invitationId}
      slug={record.slug}
      isPublished={record.status === "publicada"}
      eventType={record.eventType}
      plan={record.plan}
      draftVersion={record.draftVersion}
      initialDoc={{ details: record.draft.details, config: draftConfig.value }}
      publishedKey={
        record.published && publishedConfig?.ok
          ? canonicalJson({ details: record.published.details, config: publishedConfig.value })
          : null
      }
      saveDraft={saveDraftAction}
      publish={missingSettings.length === 0 ? publishAction : undefined}
      publicationSetup={process.env.NODE_ENV === "development"
        ? missingSettings.map((name) => ({ name, help: publicationSetupHelp[name] }))
        : undefined}
      exitHref={demo ? "/" : "/mis-eventos"}
    />
  );
}

async function loadOrganizerDraft(invitationId: string) {
  const session = await getOrganizerSession();
  if (!session) redirect("/ingresar");
  if (!z.uuid().safeParse(invitationId).success) notFound();
  return organizerDrafts(session.supabase).load(invitationId);
}
