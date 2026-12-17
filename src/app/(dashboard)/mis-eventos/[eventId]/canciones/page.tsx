import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { getOrganizerSession } from "@/modules/identity";
import { spotifyTrackLink } from "@/modules/rsvp";
import { SongSelection, type SongGroup } from "./song-selection";

export const metadata: Metadata = { title: "Canciones sugeridas | Wena Eventos", robots: { index: false, follow: false } };

export default function SongSuggestionsPage({ params }: PageProps<"/mis-eventos/[eventId]/canciones">) {
  return <Suspense fallback={<main className="flex-1 bg-lila/50" aria-busy />}><SongSuggestions params={params} /></Suspense>;
}

type Suggestion = { id: string; song_suggestion: string; guests: { name: string } | null };

function groupSongs(suggestions: Suggestion[]): SongGroup[] {
  const groups = new Map<string, SongGroup>();
  for (const suggestion of suggestions) {
    const text = suggestion.song_suggestion;
    const link = spotifyTrackLink(text);
    const key = link ?? text.normalize("NFKC").replace(/\s+/g, " ").toLocaleLowerCase("es-AR");
    const group = groups.get(key) ?? { id: key, text, link, guests: [] };
    group.guests.push(suggestion.guests?.name ?? "Invitado");
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.guests.length - a.guests.length || a.text.localeCompare(b.text, "es-AR"));
}

async function SongSuggestions({ params }: Pick<PageProps<"/mis-eventos/[eventId]/canciones">, "params">) {
  const [session, { eventId }] = await Promise.all([getOrganizerSession(), params]);
  if (!session) redirect("/ingresar");
  if (!z.uuid().safeParse(eventId).success) notFound();

  const { data: event, error: eventError } = await session.supabase.from("events").select("title")
    .eq("id", eventId).eq("type", "casamiento").maybeSingle();
  if (eventError) throw new Error("No se pudo cargar el evento.", { cause: eventError });
  if (!event) notFound();

  const suggestions: Suggestion[] = [];
  let hasError = false;
  const pageSize = 500;
  for (let lastId: string | undefined; ;) {
    const base = session.supabase.from("responses").select("id, song_suggestion, guests!responses_guest_fkey(name)")
      .eq("event_id", eventId).eq("attending", true).not("song_suggestion", "is", null).order("id").limit(pageSize);
    const { data, error } = await (lastId ? base.gt("id", lastId) : base).overrideTypes<Suggestion[], { merge: false }>();
    if (error) {
      hasError = true;
      break;
    }
    suggestions.push(...data);
    if (data.length < pageSize) break;
    lastId = data[data.length - 1].id;
  }
  const songs = hasError ? [] : groupSongs(suggestions);

  return (
    <main className="studio flex-1 px-5 py-10 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <Link href="/mis-eventos" className="studio-link">← Mis eventos</Link>
        <p className="mt-7 text-tinta-suave">{event.title}</p>
        <h1 className="studio-title mt-1">Canciones sugeridas</h1>
        {hasError ? (
          <p role="alert" className="mt-6 text-red-700">No pudimos cargar las sugerencias. Recargá la página para reintentar.</p>
        ) : songs.length === 0 ? (
          <p className="mt-6 text-tinta-suave">Las canciones van a aparecer acá cuando tus invitados las sugieran al confirmar asistencia.</p>
        ) : (
          <SongSelection key={eventId} songs={songs} />
        )}
      </div>
    </main>
  );
}
