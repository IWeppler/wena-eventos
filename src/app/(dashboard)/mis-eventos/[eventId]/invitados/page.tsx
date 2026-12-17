import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { getOrganizerSession } from "@/modules/identity";
import { GuestForm, GuestList, type GuestRow } from "./guest-list";
import { saveGuest } from "./actions";

export const metadata: Metadata = { title: "Invitados | Wena Eventos", robots: { index: false, follow: false } };

export default function GuestsPage({ params }: PageProps<"/mis-eventos/[eventId]/invitados">) {
  return <Suspense fallback={<main className="flex-1 bg-lila/50" aria-busy />}><Guests params={params} /></Suspense>;
}

async function Guests({ params }: Pick<PageProps<"/mis-eventos/[eventId]/invitados">, "params">) {
  const [session, { eventId }] = await Promise.all([getOrganizerSession(), params]);
  if (!session) redirect("/ingresar");
  if (!z.uuid().safeParse(eventId).success) notFound();

  const { data: event, error: eventError } = await session.supabase.from("events")
    .select("title, invitations(id, name)").eq("id", eventId).maybeSingle();
  if (eventError) throw new Error("No se pudo cargar el evento.", { cause: eventError });
  if (!event) notFound();

  const guests: GuestRow[] = [];
  const pageSize = 250;
  let failed = false;
  for (let lastId: string | undefined; ;) {
    const base = session.supabase.from("guests")
      .select("id, name, phone, possible_duplicate, responses!responses_guest_fkey(invitation_id, attending, companions_count, companions_names, dietary_notes)")
      .eq("event_id", eventId).order("id").limit(pageSize);
    const { data, error } = await (lastId ? base.gt("id", lastId) : base).overrideTypes<GuestRow[], { merge: false }>();
    if (error) {
      failed = true;
      break;
    }
    guests.push(...data);
    if (data.length < pageSize) break;
    lastId = data[data.length - 1].id;
  }

  return (
    <main className="studio flex-1 px-5 py-10 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/mis-eventos" className="studio-link">← Mis eventos</Link>
        <p className="mt-6 text-tinta-suave">{event.title}</p>
        <h1 className="studio-title mt-1">Invitados</h1>
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          {failed ? (
            <p role="alert" className="text-red-700">No pudimos cargar la lista. Recargá la página para reintentar.</p>
          ) : (
            <GuestList eventId={eventId} guests={guests} invitations={event.invitations} />
          )}
          <section className="studio-paper p-6">
            <h2 className="mb-3 text-xl font-semibold">Agregar invitado</h2>
            <p className="mb-4 text-sm text-tinta-suave">Usá el mismo teléfono que tu invitado va a ingresar al confirmar, así su respuesta se vincula con esta ficha.</p>
            <GuestForm action={saveGuest.bind(null, eventId, null)} label="Agregar invitado" />
          </section>
        </div>
      </div>
    </main>
  );
}
