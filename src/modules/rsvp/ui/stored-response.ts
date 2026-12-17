"use client";

import { useSyncExternalStore } from "react";

/** Lo que el navegador recuerda de la respuesta a una invitación. */
export type StoredRsvp = { clientToken: string; editPath?: string; attending?: boolean };

const key = (invitationId: string) => `wena:rsvp:${invitationId}`;
const CHANGE_EVENT = "wena:rsvp-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function read(invitationId: string): string | null {
  try {
    return localStorage.getItem(key(invitationId));
  } catch {
    return null;
  }
}

function parse(raw: string | null): StoredRsvp | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as StoredRsvp;
    return typeof value.clientToken === "string" ? value : null;
  } catch {
    return null;
  }
}

/** Respuesta guardada en este navegador; null en el servidor y si no respondió. */
export function useStoredRsvp(invitationId: string): StoredRsvp | null {
  const raw = useSyncExternalStore(subscribe, () => read(invitationId), () => null);
  return parse(raw);
}

export function saveStoredRsvp(invitationId: string, value: StoredRsvp) {
  try {
    localStorage.setItem(key(invitationId), JSON.stringify(value));
  } catch {
    // Modo privado o almacenamiento lleno: la respuesta igual quedó guardada en el servidor.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Token de idempotencia de este navegador para esta invitación (se crea la primera vez). */
export function ensureClientToken(invitationId: string): string {
  const existing = parse(read(invitationId));
  if (existing) return existing.clientToken;
  const clientToken = crypto.randomUUID();
  saveStoredRsvp(invitationId, { clientToken });
  return clientToken;
}
