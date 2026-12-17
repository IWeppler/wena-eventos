import { z } from "zod";
import type { CompanionsMode } from "./public-invitation";

/**
 * Lo que el organizador edita además del diseño: datos del evento y de la invitación.
 * Mientras edita viven en el borrador; al publicar se escriben en las tablas.
 */
export type DraftDetails = {
  event: { title: string; hosts: string };
  invitation: {
    name: string;
    startsAt: string; // ISO con -03:00
    venueName: string | null;
    venueAddress: string | null;
    mapsUrl: string | null;
    rsvp: { open: boolean; deadline: string | null; companions: CompanionsMode; maxCompanions: number };
  };
};

/** Borrador completo: datos + configuración visual (la valida el módulo templates). */
export type InvitationDraft = { details: DraftDetails; config: unknown };

/** Datos de las tablas con la forma que usa el editor. */
export function detailsFromRows(
  event: { title: string; hosts: string | null },
  invitation: {
    name: string;
    starts_at: string;
    venue_name: string | null;
    venue_address: string | null;
    maps_url: string | null;
    rsvp_open: boolean;
    rsvp_deadline: string | null;
    companions: CompanionsMode;
    max_companions: number;
  },
): DraftDetails {
  return {
    event: { title: event.title, hosts: event.hosts ?? "" },
    invitation: {
      name: invitation.name,
      startsAt: invitation.starts_at,
      venueName: invitation.venue_name,
      venueAddress: invitation.venue_address,
      mapsUrl: invitation.maps_url,
      rsvp: {
        open: invitation.rsvp_open,
        deadline: invitation.rsvp_deadline,
        companions: invitation.companions,
        maxCompanions: invitation.max_companions,
      },
    },
  };
}

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Usá hasta ${max} caracteres.`)
    .nullable()
    .transform((v) => (v ? v : null));

const isoDate = z.iso.datetime({ offset: true, error: "Elegí fecha y hora." });

/** Forma del borrador: se exige siempre, también al autoguardar (puede estar incompleto). */
const DraftShape = z.object({
  event: z.object({ title: z.string().max(200), hosts: z.string().max(200) }),
  invitation: z.object({
    name: z.string().max(200),
    startsAt: isoDate,
    venueName: z.string().max(400).nullable(),
    venueAddress: z.string().max(400).nullable(),
    mapsUrl: z.string().max(2000).nullable(),
    rsvp: z.object({
      open: z.boolean(),
      deadline: isoDate.nullable(),
      companions: z.enum(["no", "cantidad", "nombres"]),
      maxCompanions: z.number().int().min(0).max(10),
    }),
  }),
});

export const DraftEnvelopeSchema = z.object({ details: DraftShape, config: z.unknown() });

/** Reglas para publicar: todo completo y coherente. */
export const PublishDetailsSchema = z
  .object({
    event: z.object({
      title: z.string().trim().min(1, "Escribí el título del evento.").max(60, "Usá hasta 60 caracteres."),
      hosts: z.string().trim().min(1, "Escribí el nombre de quien organiza el evento.").max(60, "Usá hasta 60 caracteres."),
    }),
    invitation: z.object({
      name: z.string().trim().min(1, "Poné un nombre a la invitación, por ejemplo Cena.").max(40, "Usá hasta 40 caracteres."),
      startsAt: isoDate,
      venueName: nullableText(80),
      venueAddress: nullableText(160),
      mapsUrl: z
        .string()
        .trim()
        .nullable()
        .transform((v) => (v ? v : null))
        .refine((v) => v === null || /^https:\/\/\S+$/.test(v), "Pegá el enlace completo, empieza con https://"),
      rsvp: z.object({
        open: z.boolean(),
        deadline: isoDate.nullable(),
        companions: z.enum(["no", "cantidad", "nombres"]),
        maxCompanions: z.number().int().min(0).max(10),
      }),
    }),
  })
  .superRefine((d, ctx) => {
    const { rsvp, startsAt } = d.invitation;
    if (rsvp.companions !== "no" && rsvp.maxCompanions < 1) {
      ctx.addIssue({ code: "custom", path: ["invitation", "rsvp", "maxCompanions"], message: "Elegí cuántos acompañantes puede llevar cada invitado." });
    }
    if (rsvp.deadline && Date.parse(rsvp.deadline) >= Date.parse(startsAt)) {
      ctx.addIssue({ code: "custom", path: ["invitation", "rsvp", "deadline"], message: "La fecha límite tiene que ser antes de la fiesta." });
    }
  })
  .transform((d) => ({
    ...d,
    invitation: {
      ...d.invitation,
      rsvp: { ...d.invitation.rsvp, maxCompanions: d.invitation.rsvp.companions === "no" ? 0 : d.invitation.rsvp.maxCompanions },
    },
  }));

export type PublishedDetails = z.output<typeof PublishDetailsSchema>;

// ---------- Fechas: Argentina es UTC-3 todo el año ----------

const AR_OFFSET_MS = 3 * 3_600_000;

/** "2027-03-13T21:30:00-03:00" → { date: "2027-03-13", time: "21:30" } en hora argentina. */
export function splitLocal(iso: string): { date: string; time: string } {
  const local = new Date(Date.parse(iso) - AR_OFFSET_MS).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

export function joinLocal(date: string, time: string): string {
  return `${date}T${time}:00-03:00`;
}

/**
 * Fecha "del evento" a partir del inicio de una invitación: una trasnoche que arranca
 * a la 1:30 pertenece a la fiesta del día anterior.
 */
export function mainDateFor(startsAt: string): string {
  const { date, time } = splitLocal(startsAt);
  if (time >= "06:00") return date;
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** JSON con claves ordenadas: para comparar borrador y publicado sin falsos cambios. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}
