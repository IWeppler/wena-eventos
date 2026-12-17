"use client";

import Link from "next/link";
import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { CopyButton } from "@/shared/ui/copy-button";
import { invPrimaryButton, invSecondaryButton } from "@/shared/ui/invitation-buttons";
import { MAX_SONG_LENGTH } from "../domain/song";
import { ensureClientToken, saveStoredRsvp } from "./stored-response";
import type { RsvpFormSettings, SaveRsvp } from "./types";

type Initial = {
  name: string;
  phone: string | null;
  attending: boolean;
  companionsCount: number;
  companionsNames: string[];
  dietaryNotes: string | null;
  songSuggestion: string | null;
};

type RsvpFormProps = {
  slug: string;
  invitationId: string;
  settings: RsvpFormSettings;
  save: SaveRsvp;
  /** Encabezado del primer paso, por ejemplo "Cena del sábado 13 de marzo". */
  subtitle: string;
  titleId?: string;
  calendarUrl?: string;
  /** Modo edición: datos actuales, enlace y token de la respuesta. */
  edit?: { initial: Initial; editToken: string; clientToken: string; backHref: string };
};

type Step = "ask" | "details" | "done";

/**
 * Formulario de confirmación en dos pasos: primero "¿venís?", después los datos.
 * Quien no va solo deja su nombre. Al terminar muestra el enlace para cambiar la respuesta.
 */
export function RsvpForm({ slug, invitationId, settings, save, subtitle, titleId, calendarUrl, edit }: RsvpFormProps) {
  const ids = useId();
  const [step, setStep] = useState<Step>(edit ? "details" : "ask");
  const [attending, setAttending] = useState<boolean | null>(edit?.initial.attending ?? null);
  const [name, setName] = useState(edit?.initial.name ?? "");
  const [phone, setPhone] = useState(edit?.initial.phone ?? "");
  const [count, setCount] = useState(edit?.initial.companionsCount ?? 0);
  const [names, setNames] = useState<string[]>(edit?.initial.companionsNames ?? []);
  const [diet, setDiet] = useState(edit?.initial.dietaryNotes ?? "");
  const [song, setSong] = useState(edit?.initial.songSuggestion ?? "");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [editUrl, setEditUrl] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const allowsCompanions = attending === true && settings.companions !== "no" && settings.maxCompanions > 0;
  const allowsSong = attending === true && settings.allowSongSuggestion;

  function choose(value: boolean) {
    setAttending(value);
    setError(null);
    setStep("details");
  }

  function changeCount(next: number) {
    const clamped = Math.max(0, Math.min(settings.maxCompanions, next));
    setCount(clamped);
    setNames((prev) => Array.from({ length: clamped }, (_, i) => prev[i] ?? ""));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (attending === null) return;
    const clientToken = edit?.clientToken ?? ensureClientToken(invitationId);

    startTransition(async () => {
      try {
        const result = await save({
          slug,
          clientToken,
          editToken: edit?.editToken,
          name,
          phone: phone || undefined,
          attending,
          companionsCount: allowsCompanions ? count : 0,
          companionsNames: allowsCompanions && settings.companions === "nombres" ? names : [],
          dietaryNotes: attending ? diet || undefined : undefined,
          songSuggestion: allowsSong ? song : undefined,
          website: website || undefined,
        });
        if (!result.ok) {
          setError({ message: result.message, field: result.field });
          return;
        }
        saveStoredRsvp(invitationId, { clientToken, editPath: result.editPath, attending: result.attending });
        setEditUrl(new URL(result.editPath, window.location.href).toString());
        setError(null);
        setStep("done");
      } catch {
        setError({ message: "No se pudo enviar. Revisá tu conexión y probá de nuevo." });
      }
    });
  }

  if (step === "ask") {
    return (
      <div className="pt-2 text-center">
        <h2 id={titleId} className="inv-display text-3xl">
          ¿Venís?
        </h2>
        <p className="mt-1 text-(--inv-muted)">{subtitle}</p>
        <div className="mt-7 grid gap-3">
          <button type="button" className={`${invPrimaryButton} py-4 text-lg`} onClick={() => choose(true)}>
            Sí, voy
          </button>
          <button type="button" className={`${invSecondaryButton} py-4 text-lg`} onClick={() => choose(false)}>
            No puedo ir
          </button>
        </div>
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="pt-2 text-center" role="status">
        <div aria-hidden className="mx-auto grid size-14 place-items-center rounded-full bg-(--inv-accent) text-2xl text-(--inv-accent-text)">
          ✓
        </div>
        <h2 id={titleId} className="inv-display mt-4 text-3xl">
          {attending ? "¡Listo, te esperamos!" : "Gracias por avisar"}
        </h2>
        <p className="mt-3 text-pretty text-(--inv-muted)">
          Si cambiás de idea, modificá tu respuesta desde este enlace. Guardalo: es solo tuyo.
        </p>
        {editUrl && (
          <div className="mt-4 rounded-2xl bg-current/5 p-3 text-left text-sm break-all">{editUrl}</div>
        )}
        <div className="mt-4 grid gap-2">
          {editUrl && <CopyButton value={editUrl} label="Copiar enlace" className={invSecondaryButton} />}
          {attending && calendarUrl && (
            <a href={calendarUrl} target="_blank" rel="noopener noreferrer" className={invSecondaryButton}>
              Agendar en Google Calendar
            </a>
          )}
          {edit && (
            <Link href={edit.backHref} className={invPrimaryButton}>
              Volver a la invitación
            </Link>
          )}
        </div>
      </div>
    );
  }

  const fieldError = (field: string) => (error?.field === field ? error.message : null);
  const inputClass =
    "mt-1.5 w-full rounded-2xl border border-current/20 bg-transparent px-4 py-3 text-base outline-none placeholder:text-current/40 focus:border-(--inv-accent) focus:ring-4 focus:ring-(--inv-accent)/20 aria-invalid:border-red-500";

  return (
    <form onSubmit={submit} noValidate className="pt-2">
      <h2 id={titleId} className="inv-display text-3xl">
        {edit ? "Tu respuesta" : attending ? "¡Qué bueno!" : "Qué lástima"}
      </h2>

      {edit ? (
        <div role="radiogroup" aria-label="¿Vas a ir?" className="mt-4 grid grid-cols-2 gap-2">
          {[true, false].map((value) => (
            <button
              key={String(value)}
              type="button"
              role="radio"
              aria-checked={attending === value}
              onClick={() => setAttending(value)}
              className={attending === value ? invPrimaryButton : invSecondaryButton}
            >
              {value ? "Voy" : "No voy"}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-1 text-(--inv-muted)">
          {attending ? "Completá tus datos para confirmar." : "Dejá tu nombre para que sepan que no vas."}{" "}
          <button type="button" onClick={() => setStep("ask")} className="underline underline-offset-4">
            Cambiar
          </button>
        </p>
      )}

      <div className="mt-6 space-y-5">
        <Field id={`${ids}-name`} label="Nombre y apellido" error={fieldError("name")}>
          <input
            id={`${ids}-name`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={80}
            required
            aria-invalid={!!fieldError("name")}
            aria-describedby={fieldError("name") ? `${ids}-name-error` : undefined}
            className={inputClass}
          />
        </Field>

        <Field id={`${ids}-phone`} label="Teléfono (opcional)" hint="Ayuda a que te reconozcan si hay dos personas con el mismo nombre." error={fieldError("phone")}>
          <input
            id={`${ids}-phone`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={30}
            aria-invalid={!!fieldError("phone")}
            aria-describedby={`${ids}-phone-hint`}
            className={inputClass}
          />
        </Field>

        {allowsCompanions && (
          <div>
            <p id={`${ids}-companions`} className="font-medium">
              ¿Cuántos van con vos?
            </p>
            <p className="text-sm text-(--inv-muted)">
              Podés sumar hasta {settings.maxCompanions} {settings.maxCompanions === 1 ? "persona" : "personas"}.
            </p>
            <div role="group" aria-labelledby={`${ids}-companions`} className="mt-2 flex items-center gap-4">
              <button type="button" className={`${invSecondaryButton} size-12 p-0 text-xl`} onClick={() => changeCount(count - 1)} disabled={count === 0} aria-label="Uno menos">
                −
              </button>
              <output aria-live="polite" className="inv-display w-8 text-center text-3xl tabular-nums">
                {count}
              </output>
              <button type="button" className={`${invSecondaryButton} size-12 p-0 text-xl`} onClick={() => changeCount(count + 1)} disabled={count >= settings.maxCompanions} aria-label="Uno más">
                +
              </button>
            </div>
            {settings.companions === "nombres" && count > 0 && (
              <div className="mt-4 space-y-3">
                {names.map((n, i) => (
                  <Field key={i} id={`${ids}-companion-${i}`} label={`Nombre del acompañante ${count > 1 ? i + 1 : ""}`.trim()} error={i === 0 ? fieldError("companionsNames") : null}>
                    <input
                      id={`${ids}-companion-${i}`}
                      value={n}
                      maxLength={80}
                      onChange={(e) => setNames((prev) => prev.map((p, j) => (j === i ? e.target.value : p)))}
                      aria-invalid={i === 0 && !!fieldError("companionsNames")}
                      className={inputClass}
                    />
                  </Field>
                ))}
              </div>
            )}
            {fieldError("companionsCount") && <p className="mt-2 text-sm text-red-500">{fieldError("companionsCount")}</p>}
          </div>
        )}

        {attending && (
          <Field id={`${ids}-diet`} label="¿Alguna restricción con la comida? (opcional)" error={fieldError("dietaryNotes")}>
            <input
              id={`${ids}-diet`}
              value={diet}
              onChange={(e) => setDiet(e.target.value)}
              maxLength={200}
              placeholder={count > 0 ? "Por ejemplo: yo celíaca, mi acompañante vegetariano" : "Vegetariano, celíaco, alergias…"}
              className={inputClass}
            />
          </Field>
        )}

        {allowsSong && (
          <Field
            id={`${ids}-song`}
            label="¿Qué canción no puede faltar en la fiesta? (opcional)"
            hint="Escribí la canción y el artista o pegá el enlace de la canción en Spotify."
            error={fieldError("songSuggestion")}
          >
            <input
              id={`${ids}-song`}
              value={song}
              onChange={(e) => setSong(e.target.value)}
              maxLength={MAX_SONG_LENGTH}
              aria-invalid={!!fieldError("songSuggestion")}
              aria-describedby={`${ids}-song-${fieldError("songSuggestion") ? "error" : "hint"}`}
              className={inputClass}
            />
          </Field>
        )}

        {/* Trampa para bots: oculta para personas y lectores de pantalla. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          aria-hidden
          className="absolute -left-[9999px] h-px w-px opacity-0"
        />
      </div>

      {error && !["name", "phone", "companionsNames", "companionsCount", "dietaryNotes", "songSuggestion"].includes(error.field ?? "") && (
        <p role="alert" className="mt-5 rounded-2xl bg-red-500/10 p-3 text-sm">
          {error.message}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${invPrimaryButton} mt-7 w-full py-4 text-lg`}>
        {pending ? "Enviando…" : edit ? "Guardar cambios" : attending ? "Confirmar asistencia" : "Avisar que no voy"}
      </button>
      <p className="mt-3 text-center text-xs text-(--inv-muted)">
        Tus datos solo los ve quien organiza el evento.{" "}
        <Link href="/privacidad" className="underline underline-offset-2">
          Privacidad
        </Link>
      </p>
    </form>
  );
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error: string | null; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-(--inv-muted)">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}
