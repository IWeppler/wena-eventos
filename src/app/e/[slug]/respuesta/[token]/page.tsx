import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { closedMessages, getRsvpForEdit, RsvpForm } from "@/modules/rsvp";
import { resolveTheme } from "@/modules/templates";
import { invSecondaryButton } from "@/shared/ui/invitation-buttons";
import { supabaseServiceClient } from "@/shared/supabase/service";
import { saveRsvp } from "../../actions";
import { eventLabel, loadInvitationPage } from "../../data";

export const metadata: Metadata = {
  title: "Modificar mi respuesta",
  robots: { index: false, follow: false },
};

// El token es dato de la request (no hay generateStaticParams): todo se resuelve dentro del Suspense.
export default function EditResponsePage({ params }: PageProps<"/e/[slug]/respuesta/[token]">) {
  return (
    <Suspense fallback={<main className="flex-1" aria-busy />}>
      <EditResponse params={params} />
    </Suspense>
  );
}

async function EditResponse({ params }: { params: PageProps<"/e/[slug]/respuesta/[token]">["params"] }) {
  const { slug, token } = await params;
  const [result, page] = await Promise.all([
    getRsvpForEdit({ slug, editToken: decodeURIComponent(token) }, supabaseServiceClient()),
    loadInvitationPage(slug),
  ]);

  if (!result.ok || !page || page.kind !== "live") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-lila px-6 text-center">
        <h1 className="font-display text-3xl font-semibold">Este enlace no es válido</h1>
        <p className="max-w-sm text-tinta-suave">
          Revisá que esté completo. Si la invitación sigue disponible, podés volver a ella y responder de nuevo.
        </p>
        <Link href={`/e/${slug}`} className="mt-4 font-medium text-violeta underline underline-offset-4">
          Ir a la invitación
        </Link>
      </main>
    );
  }

  const { invitation, answer, clientToken } = result.value;
  const { fonts, style } = resolveTheme(page.config);
  const back = `/e/${slug}`;

  return (
    <div className={`inv flex min-h-svh items-start justify-center px-4 py-10 sm:items-center ${fonts.className}`} style={style}>
      <main className="w-full max-w-[480px] rounded-[1.75rem] bg-(--inv-surface) p-6">
        <p className="text-sm text-(--inv-muted)">
          {eventLabel(invitation.event)}, {invitation.name.toLowerCase()}
        </p>
        {page.availability.open ? (
          <RsvpForm
            slug={slug}
            invitationId={invitation.id}
            settings={{
              companions: invitation.rsvp.companions,
              maxCompanions: invitation.rsvp.maxCompanions,
              deadline: invitation.rsvp.deadline,
              allowSongSuggestion: invitation.event.type === "casamiento",
            }}
            save={saveRsvp}
            subtitle={invitation.name}
            edit={{ initial: answer, editToken: decodeURIComponent(token), clientToken, backHref: back }}
          />
        ) : (
          <div className="pt-2">
            <h1 className="inv-display text-3xl">Tu respuesta</h1>
            <p className="mt-3 text-lg">{answer.attending ? "Confirmaste que vas." : "Avisaste que no vas."}</p>
            <p className="mt-3 text-pretty text-(--inv-muted)">{closedMessages[page.availability.reason]}</p>
            <Link href={back} className={`${invSecondaryButton} mt-6`}>
              Volver a la invitación
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
