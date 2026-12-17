/**
 * Base de datos en memoria con la forma de las tablas de Supabase (snake_case).
 * Sirve para desarrollar sin Supabase y para los tests: los repositorios de cada
 * módulo tienen una versión en memoria sobre esto y, más adelante, una sobre Supabase.
 *
 * En `next dev` los datos viven mientras corre el proceso. No usar en producción.
 */
import { seedDevData } from "./dev-fixtures";

export type EventRow = {
  id: string;
  owner_id: string;
  organization_id: string | null;
  type: "quince" | "cumpleanos" | "casamiento" | "otro";
  title: string;
  hosts: string | null;
  main_date: string; // AAAA-MM-DD, fecha local de Argentina
  status: "activo" | "finalizado" | "cancelado" | "archivado";
  plan: "gratis" | "completo";
};

export type InvitationRow = {
  id: string;
  event_id: string;
  name: string;
  slug: string;
  template_id: string;
  starts_at: string; // ISO con zona
  venue_name: string | null;
  venue_address: string | null;
  maps_url: string | null;
  /** Datos del evento y la invitación en edición; null = iguales a los publicados. */
  draft_details: unknown | null;
  draft_config: unknown;
  /** Sube con cada guardado del borrador (control de concurrencia optimista). */
  draft_version: number;
  published_config: unknown | null;
  status: "borrador" | "publicada" | "despublicada";
  version: number;
  published_at: string | null;
  rsvp_open: boolean;
  rsvp_deadline: string | null;
  companions: "no" | "cantidad" | "nombres";
  max_companions: number;
};

export type GuestRow = {
  id: string;
  event_id: string;
  name: string;
  phone: string | null;
  source: "manual" | "rsvp";
  possible_duplicate: boolean;
  created_at: string;
};

export type ResponseRow = {
  id: string;
  invitation_id: string;
  guest_id: string;
  attending: boolean;
  companions_count: number;
  companions_names: string[];
  dietary_notes: string | null;
  song_suggestion?: string | null;
  client_token: string;
  created_at: string;
  updated_at: string;
};

export type MemoryDb = {
  events: Map<string, EventRow>;
  invitations: Map<string, InvitationRow>;
  guests: Map<string, GuestRow>;
  responses: Map<string, ResponseRow>;
};

export function createMemoryDb(): MemoryDb {
  return { events: new Map(), invitations: new Map(), guests: new Map(), responses: new Map() };
}

const globalForDb = globalThis as unknown as { __wenaMemoryDb?: MemoryDb };

/** Instancia compartida del proceso, con datos de ejemplo. */
export function memoryDb(): MemoryDb {
  if (!globalForDb.__wenaMemoryDb) {
    const db = createMemoryDb();
    seedDevData(db);
    globalForDb.__wenaMemoryDb = db;
  }
  return globalForDb.__wenaMemoryDb;
}
