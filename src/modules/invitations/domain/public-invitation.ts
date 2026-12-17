import type { EventPlan, EventStatus, EventType } from "@/modules/events";

export type CompanionsMode = "no" | "cantidad" | "nombres";

/**
 * Lo que ve el público de una invitación publicada: datos de la invitación, del evento
 * y la configuración publicada (sin validar: la valida el módulo templates al dibujar).
 * Todo serializable, para poder cachearlo con 'use cache'.
 */
export type PublicInvitation = {
  id: string;
  slug: string;
  name: string;
  startsAt: string;
  venue: { name: string | null; address: string | null; mapsUrl: string | null };
  rsvp: {
    open: boolean;
    deadline: string | null;
    companions: CompanionsMode;
    maxCompanions: number;
  };
  event: {
    id: string;
    type: EventType;
    title: string;
    hosts: string | null;
    mainDate: string;
    status: EventStatus;
    plan: EventPlan;
  };
  publishedConfig: unknown;
};

/** Puerto de lectura: lo implementa la infraestructura (memoria hoy, Supabase después). */
export interface PublishedInvitationReader {
  findBySlug(slug: string): Promise<PublicInvitation | null>;
}
