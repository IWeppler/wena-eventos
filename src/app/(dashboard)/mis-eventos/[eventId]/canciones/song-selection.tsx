"use client";

import { useId, useState } from "react";
import { CopyButton } from "@/shared/ui/copy-button";
import { platformButton, platformInput } from "@/shared/ui/platform-styles";

export type SongGroup = { id: string; text: string; link: string | null; guests: string[] };

export function SongSelection({ songs }: { songs: SongGroup[] }) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [manualCopy, setManualCopy] = useState(false);
  const copyFieldId = useId();
  const selection = songs.filter(({ id }) => selected.has(id));
  const allSelected = selection.length === songs.length;
  const copyText = selection.map(({ text, link }) => (link ?? text).replace(/\s+/g, " ")).join("\n");

  function toggleSong(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <div className="studio-paper mt-7 p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p role="status" className="text-sm text-tinta-suave tabular-nums">
            {selection.length === 1 ? "1 canción elegida" : `${selection.length} canciones elegidas`}
          </p>
          <button
            type="button"
            className="rounded text-sm font-medium text-violeta underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violeta"
            onClick={() => setSelected(new Set(allSelected ? [] : songs.map(({ id }) => id)))}
          >
            {allSelected ? "Quitar selección" : "Seleccionar todas"}
          </button>
        </div>
        <CopyButton value={copyText} label="Copiar selección" disabled={!copyText} className={`${platformButton} text-sm`}
          onCopyError={() => setManualCopy(true)} />
      </div>

      {manualCopy && copyText && (
        <div className="mb-5 rounded-xl border border-lila-borde bg-white p-4">
          <label htmlFor={copyFieldId} className="text-sm font-medium">Copiá la selección desde este campo.</label>
          <textarea id={copyFieldId} value={copyText} readOnly rows={Math.min(selection.length + 1, 6)}
            onFocus={(event) => event.currentTarget.select()} className={`${platformInput} resize-y`} />
        </div>
      )}

      <ul className="divide-y divide-lila-borde border-t border-lila-borde">
        {songs.map(({ id, text, link, guests }) => (
          <li key={id} className="grid items-start gap-x-6 gap-y-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
            <label className="flex min-w-0 cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 cursor-pointer accent-violeta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violeta"
                checked={selected.has(id)}
                onChange={(event) => toggleSong(id, event.target.checked)}
              />
              <span className="min-w-0">
                <span className="block break-words font-medium">{link ?? text}</span>
                <span className="mt-1 block text-sm text-tinta-suave">
                  {guests.length > 1 && `${guests.length} sugerencias · `}{guests.join(", ")}
                </span>
              </span>
            </label>
            <a href={link ?? `https://open.spotify.com/search/${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"
              className="ml-8 w-fit rounded text-sm font-medium text-violeta underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violeta sm:ml-0">
              {link ? "Abrir en Spotify" : "Buscar en Spotify"}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
