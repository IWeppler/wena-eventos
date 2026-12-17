import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { withTemplate } from "@/app/template-selection";
import { getOrganizerSession } from "@/modules/identity";
import { findTemplate, templates } from "@/modules/templates";
import { TemplateThumbnail } from "../../(marketing)/plantillas/template-thumbnail";
import { Wordmark } from "@/shared/ui/wordmark";
import { signOut } from "../../(auth)/actions";
import { EventForm } from "./event-form";

export const metadata: Metadata = { title: "Mis eventos | Wena Eventos", robots: { index: false, follow: false } };

export default function DashboardPage({ searchParams }: PageProps<"/mis-eventos">) {
  return <Suspense fallback={<main className="flex-1 bg-lila/50" aria-busy />}><Dashboard searchParams={searchParams} /></Suspense>;
}

async function Dashboard({ searchParams }: Pick<PageProps<"/mis-eventos">, "searchParams">) {
  await connection();
  const [session, query] = await Promise.all([getOrganizerSession(), searchParams]);
  const selectedTemplate = findTemplate(query.plantilla);
  if (!session) redirect(withTemplate(selectedTemplate ? "/registro" : "/ingresar", selectedTemplate?.id));

  if (selectedTemplate) {
    return (
      <main className="studio flex-1 px-5 py-8 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <Link href="/mis-eventos" className="mb-5 inline-block text-sm font-medium text-violeta underline underline-offset-4">Volver a Mis eventos</Link>
          <EventForm initialId={selectedTemplate.id} requestId={crypto.randomUUID()} />
        </div>
      </main>
    );
  }

  const [profile, events] = await Promise.all([
    session.supabase.from("profiles").select("full_name").eq("id", session.userId).maybeSingle(),
    session.supabase.from("events").select("id, title, type, invitations(id, name, status, template_id, starts_at)").order("created_at", { ascending: false }),
  ]);

  return (
    <main className="studio flex-1 px-5 py-8 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex items-center justify-between gap-4">
          <Link href="/" aria-label="Wena Eventos, inicio"><Wordmark className="text-4xl" /></Link>
          <form action={signOut}>
            <button type="submit" className="rounded-full border border-lila-borde bg-white px-4 py-2 text-sm font-medium hover:bg-lila">Cerrar sesión</button>
          </form>
        </header>
        {query.error === "salir" && <p role="alert" className="mb-4 text-red-700">No pudimos cerrar la sesión. Volvé a intentar.</p>}
        {profile.data?.full_name && <p className="mb-2 text-tinta-suave">Hola, {profile.data.full_name}</p>}
        <h1 className="studio-title mb-8">Mis eventos</h1>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <section aria-label="Tus eventos" className="grid min-w-0 gap-5">
            {events.error ? (
              <p role="alert" className="py-5 text-red-700">No pudimos cargar tus eventos. Recargá la página para reintentar.</p>
            ) : events.data.length === 0 ? (
              <div className="catalog-banner">
                <h2 className="text-3xl font-bold tracking-tight">Tu primera invitación</h2>
                <p>Elegí una plantilla o completá los datos de tu evento.</p>
                <Link href="/plantillas" className="studio-link mt-5">Explorar diseños</Link>
              </div>
            ) : events.data.map((event) => (
              <article key={event.id} className="studio-paper flex flex-wrap items-center gap-5 p-5">
                {event.invitations[0] && (
                  <Link href={`/editor/${event.invitations[0].id}`} aria-label={`Abrir ${event.title}`} className="w-28 shrink-0">
                    <TemplateThumbnail template={findTemplate(event.invitations[0].template_id) ?? templates.moderna}
                      event={{ title: event.title, startsAt: event.invitations[0].starts_at }} className="aspect-[5/6] rounded-xl" />
                  </Link>
                )}
                <div className="min-w-0 flex-1 basis-48 break-words">
                  <h2 className="font-display text-2xl font-semibold">{event.title}</h2>
                  {event.invitations.length === 0 && <p className="mt-1 text-sm text-tinta-suave">Sin invitaciones</p>}
                  <ul className="mt-1 space-y-2">
                    {event.invitations.map((invitation) => (
                      <li key={invitation.id} className="flex flex-wrap items-baseline gap-x-3 text-sm">
                        <Link href={`/editor/${invitation.id}`} className="font-medium text-violeta underline underline-offset-4">Editar {invitation.name}</Link>
                        <span className="capitalize text-tinta-suave">{invitation.status}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-violeta">
                    <Link href={`/mis-eventos/${event.id}/invitados`} className="underline underline-offset-4">Gestionar invitados</Link>
                    {event.type === "casamiento" && (
                      <Link href={`/mis-eventos/${event.id}/canciones`} className="underline underline-offset-4">Canciones sugeridas</Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>
          <EventForm requestId={crypto.randomUUID()} />
        </div>
      </div>
    </main>
  );
}
