"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { invPrimaryButton, invSecondaryButton } from "@/shared/ui/invitation-buttons";
import { Sheet } from "@/shared/ui/sheet";
import { closedMessages } from "./messages";
import { RsvpForm } from "./rsvp-form";
import { useStoredRsvp } from "./stored-response";
import type { IslandAvailability, RsvpFormSettings, SaveRsvp } from "./types";

type RsvpIslandProps = {
  invitationId: string;
  slug: string;
  settings: RsvpFormSettings;
  /** Calculada al renderizar la página (puede estar cacheada); el navegador revisa la fecha límite de nuevo. */
  availability: IslandAvailability;
  subtitle: string;
  deadlineLabel: string | null;
  calendarUrl?: string;
  save: SaveRsvp;
};

function subscribeMinute(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}

/** Contenido del bloque RSVP: botón para confirmar, aviso de cierre o "ya respondiste". */
export function RsvpIsland({ invitationId, slug, settings, availability, subtitle, deadlineLabel, calendarUrl, save }: RsvpIslandProps) {
  const titleId = useId();
  const stored = useStoredRsvp(invitationId);
  const [open, setOpen] = useState(false);
  // La página puede venir de la caché: la fecha límite se vuelve a chequear con el reloj del navegador.
  const deadlinePassed = useSyncExternalStore(
    subscribeMinute,
    () => (settings.deadline ? Date.now() > Date.parse(settings.deadline) : false),
    () => false,
  );

  const closedReason = !availability.open ? availability.reason : deadlinePassed ? "vencido" : null;
  const answered = Boolean(stored?.editPath);

  // Barra fija abajo mientras el botón del bloque no está a la vista.
  const inlineRef = useRef<HTMLDivElement>(null);
  const [inlineVisible, setInlineVisible] = useState(true);
  useEffect(() => {
    const el = inlineRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInlineVisible(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const showBar = !closedReason && !answered && !inlineVisible && !open;

  return (
    <>
      <div ref={inlineRef}>
        {answered && stored ? (
          <div className="rounded-3xl bg-(--inv-surface) p-5">
            <p className="text-lg font-medium">{stored.attending ? "Ya confirmaste que vas." : "Ya avisaste que no vas."}</p>
            {!closedReason && (
              <Link href={stored.editPath!} className={`${invSecondaryButton} mt-4`}>
                Cambiar mi respuesta
              </Link>
            )}
          </div>
        ) : closedReason ? (
          <p className="rounded-3xl bg-(--inv-surface) p-5 text-pretty">{closedMessages[closedReason]}</p>
        ) : (
          <>
            <button type="button" className={`${invPrimaryButton} w-full py-4 text-lg`} onClick={() => setOpen(true)}>
              Confirmar asistencia
            </button>
            {deadlineLabel && <p className="mt-3 text-sm text-(--inv-muted)">Confirmá antes del {deadlineLabel}</p>}
          </>
        )}
      </div>

      <div
        aria-hidden={!showBar}
        inert={!showBar}
        className={`fixed inset-x-0 bottom-0 z-10 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 ease-out motion-reduce:transition-none ${
          showBar ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <button type="button" className={`${invPrimaryButton} mx-auto flex w-full max-w-[448px] py-4 text-lg shadow-lg`} onClick={() => setOpen(true)}>
          Confirmar asistencia
        </button>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} labelledBy={titleId}>
        {/* key: al volver a abrir, el formulario arranca de cero salvo que ya haya respondido. */}
        <RsvpForm
          key={String(open)}
          slug={slug}
          invitationId={invitationId}
          settings={settings}
          save={save}
          subtitle={subtitle}
          titleId={titleId}
          calendarUrl={calendarUrl}
        />
      </Sheet>
    </>
  );
}
