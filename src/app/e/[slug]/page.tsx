import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RsvpIsland } from "@/modules/rsvp";
import { InvitationRenderer, formatDay, formatShortDate, formatTime, googleCalendarUrl } from "@/modules/templates";
import { Wordmark } from "@/shared/ui/wordmark";
import { saveRsvp } from "./actions";
import { eventLabel, loadInvitationPage } from "./data";

// Con Cache Components hace falta al menos un slug para validar la ruta en el build.
// Se usa uno que no existe (termina en notFound): si se prerenderiza una invitación real,
// después de publicar cambios la primera visita recibe el HTML viejo del build.
export async function generateStaticParams() {
  return [{ slug: "__validacion__" }];
}

export async function generateMetadata({ params }: PageProps<"/e/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadInvitationPage(slug);
  const robots = { index: false, follow: false };
  if (!data) return { title: "Invitación no encontrada", robots };
  if (data.kind === "expired") return { title: eventLabel(data), robots };

  const { invitation } = data;
  const when = `${formatDay(invitation.startsAt)}, ${formatTime(invitation.startsAt)} h`;
  return {
    title: eventLabel(invitation.event),
    description: [when, invitation.venue.name].filter(Boolean).join(". "),
    robots,
  };
}

export default function InvitationPage({ params }: PageProps<"/e/[slug]">) {
  return (
    <Suspense fallback={<main className="flex-1 bg-lila/50" aria-busy />}>
      <Invitation params={params} />
    </Suspense>
  );
}

async function Invitation({ params }: Pick<PageProps<"/e/[slug]">, "params">) {
  const { slug } = await params;
  const data = await loadInvitationPage(slug);
  if (!data) notFound();
  if (data.kind === "expired") return <ExpiredEvent label={eventLabel(data)} />;

  const { invitation, config, phase, availability } = data;
  const { event, venue } = invitation;
  const location = [venue.name, venue.address].filter(Boolean).join(", ") || null;

  return (
    <InvitationRenderer
      eventPage
      config={config}
      brandMark={event.plan === "gratis"}
      data={{
        eventType: event.type,
        title: event.title,
        hosts: event.hosts,
        invitationName: invitation.name,
        startsAt: invitation.startsAt,
        venueName: venue.name,
        venueAddress: venue.address,
        mapsUrl: venue.mapsUrl,
        icsPath: `/e/${slug}/calendario`,
      }}
      notice={
        phase === "cancelado" ? (
          <p role="status" className="bg-(--inv-accent) px-6 py-4 text-center font-medium text-(--inv-accent-text)">
            Este evento fue cancelado.
          </p>
        ) : null
      }
      rsvpSlot={
        <RsvpIsland
          invitationId={invitation.id}
          slug={slug}
          settings={{
            companions: invitation.rsvp.companions,
            maxCompanions: invitation.rsvp.maxCompanions,
            deadline: invitation.rsvp.deadline,
            allowSongSuggestion: event.type === "casamiento",
          }}
          availability={availability}
          subtitle={`${invitation.name}, ${formatDay(invitation.startsAt).toLowerCase()}`}
          deadlineLabel={invitation.rsvp.deadline ? formatShortDate(invitation.rsvp.deadline) : null}
          calendarUrl={googleCalendarUrl({ title: eventLabel(event), startsAt: invitation.startsAt, location })}
          save={saveRsvp}
        />
      }
    />
  );
}

function ExpiredEvent({ label }: { label: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-lila px-6 text-center">
      <p className="text-tinta-suave">{label}</p>
      <h1 className="font-display text-4xl font-semibold">Este evento ya pasó</h1>
      <p className="max-w-sm text-tinta-suave">La invitación estuvo disponible hasta 30 días después de la fiesta.</p>
      <Link href="/" className="mt-6" aria-label="Wena Eventos">
        <Wordmark className="text-3xl" />
      </Link>
    </main>
  );
}
