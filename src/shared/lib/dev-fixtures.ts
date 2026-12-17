import type { EventRow, InvitationRow, MemoryDb } from "./memory-db";

/**
 * Datos de ejemplo para desarrollo. Las fechas son relativas a hoy para que las
 * invitaciones siempre estén vigentes:
 *   /e/sofi-15             15 años, plan completo, cena (acompañantes por cantidad)
 *   /e/sofi-15-trasnoche   la trasnoche del mismo evento (sin acompañantes)
 *   /e/juli-y-fran         casamiento, plan gratis (acompañantes con nombre)
 *   /e/cumple-40-caro      evento cancelado
 *   /e/fiesta-pasada       pasaron más de 30 días: "Este evento ya pasó"
 */
export function seedDevData(db: MemoryDb) {
  const party = nextSaturdayAfter(45);
  const wedding = nextSaturdayAfter(80);

  const events: EventRow[] = [
    { id: "ev-sofi", owner_id: "user-demo", organization_id: null, type: "quince", title: "Mis 15", hosts: "Sofía", main_date: party, status: "activo", plan: "completo" },
    { id: "ev-boda", owner_id: "user-demo", organization_id: null, type: "casamiento", title: "Nos casamos", hosts: "Juli y Fran", main_date: wedding, status: "activo", plan: "gratis" },
    { id: "ev-caro", owner_id: "user-demo", organization_id: null, type: "cumpleanos", title: "Mis 40", hosts: "Caro", main_date: nextSaturdayAfter(20), status: "cancelado", plan: "gratis" },
    { id: "ev-pasada", owner_id: "user-demo", organization_id: null, type: "cumpleanos", title: "Mis 30", hosts: "Nico", main_date: addDays(today(), -60), status: "finalizado", plan: "gratis" },
  ];

  const invitations: InvitationRow[] = [
    invitation({
      id: "inv-sofi-cena",
      event_id: "ev-sofi",
      name: "Cena",
      slug: "sofi-15",
      starts_at: `${party}T21:30:00-03:00`,
      venue_name: "Salón Los Aromos",
      venue_address: "Ruta 95 km 3, Tostado, Santa Fe",
      rsvp_deadline: `${addDays(party, -10)}T23:59:00-03:00`,
      companions: "cantidad",
      max_companions: 2,
      config: config("noche", "redondeada", [
        block("cover", { kicker: "Mis 15", message: "Quiero que estés en una noche que voy a recordar siempre." }),
        block("countdown", {}),
        block("location", { note: "Hay estacionamiento en el predio." }),
        block("schedule", {
          items: [
            { time: "21:30", label: "Recepción" },
            { time: "22:30", label: "Cena" },
            { time: "00:00", label: "Vals y entrada en calor" },
            { time: "01:30", label: "Trasnoche" },
          ],
        }),
        block("dressCode", { code: "Elegante sport", note: "El blanco queda para la quinceañera." }),
        block("gifts", { message: "Tu presencia es el mejor regalo. Si además querés hacerme un regalo, podés transferir a:", alias: "sofi.mis.quince", holder: "Laura Pérez" }),
        block("rsvp", { message: "Contame si venís para guardarte un lugar." }),
        block("contact", { name: "Laura, mamá de Sofi", phone: "+54 9 3491 55-0100" }),
        block("closing", { message: "¡Te espero para festejar juntos!" }),
      ]),
    }),
    invitation({
      id: "inv-sofi-trasnoche",
      event_id: "ev-sofi",
      name: "Trasnoche",
      slug: "sofi-15-trasnoche",
      starts_at: `${addDays(party, 1)}T01:30:00-03:00`,
      venue_name: "Salón Los Aromos",
      venue_address: "Ruta 95 km 3, Tostado, Santa Fe",
      rsvp_deadline: `${addDays(party, -10)}T23:59:00-03:00`,
      companions: "no",
      max_companions: 0,
      config: config("lila", "redondeada", [
        block("cover", { kicker: "Trasnoche de mis 15", message: "Después de la cena, arranca lo mejor." }),
        block("countdown", {}),
        block("location", {}),
        block("dressCode", { code: "Como quieras, pero con ganas de bailar" }),
        block("rsvp", {}),
        block("closing", { message: "¡Nos vemos en la pista!" }),
      ]),
    }),
    invitation({
      id: "inv-boda",
      event_id: "ev-boda",
      name: "Ceremonia y fiesta",
      slug: "juli-y-fran",
      starts_at: `${wedding}T19:00:00-03:00`,
      venue_name: "Estancia La Celina",
      venue_address: "Camino rural s/n, Tostado, Santa Fe",
      rsvp_deadline: `${addDays(wedding, -21)}T23:59:00-03:00`,
      companions: "nombres",
      max_companions: 1,
      config: config("salvia", "elegante", [
        block("cover", { kicker: "Nos casamos", message: "Después de ocho años, decidimos dar el sí. Queremos que estés." }),
        block("countdown", {}),
        block("location", { note: "La ceremonia es al aire libre: si llueve, se hace en el salón." }),
        block("schedule", { items: [{ time: "19:00", label: "Ceremonia" }, { time: "20:00", label: "Brindis" }, { time: "21:30", label: "Fiesta" }] }),
        block("dressCode", { code: "Formal" }),
        block("gifts", { message: "Si querés hacernos un regalo, nos ayuda mucho para la luna de miel.", alias: "juli.fran.boda", holder: "Julieta Gómez" }),
        block("rsvp", {}),
        block("closing", { message: "Gracias por ser parte." }),
      ]),
    }),
    invitation({
      id: "inv-caro",
      event_id: "ev-caro",
      name: "Fiesta",
      slug: "cumple-40-caro",
      starts_at: `${nextSaturdayAfter(20)}T21:00:00-03:00`,
      venue_name: "Club Atlético Tostado",
      venue_address: "Tostado, Santa Fe",
      config: config("lila", "redondeada", [block("cover", { kicker: "Mis 40" }), block("location", {}), block("rsvp", {})]),
    }),
    invitation({
      id: "inv-pasada",
      event_id: "ev-pasada",
      name: "Fiesta",
      slug: "fiesta-pasada",
      starts_at: `${addDays(today(), -60)}T21:00:00-03:00`,
      config: config("lila", "redondeada", [block("cover", { kicker: "Mis 30" }), block("rsvp", {})]),
    }),
  ];

  for (const e of events) db.events.set(e.id, e);
  for (const i of invitations) db.invitations.set(i.id, i);
}

let blockSeq = 0;
function block(type: string, props: Record<string, unknown>) {
  blockSeq += 1;
  return { id: `b${blockSeq}`, type, enabled: true, props };
}

function config(paletteId: string, fontPairId: string, blocks: unknown[]) {
  return { schemaVersion: 3, templateId: "moderna", paletteId, fontPairId, blocks };
}

function invitation(
  p: Pick<InvitationRow, "id" | "event_id" | "name" | "slug" | "starts_at"> &
    Partial<InvitationRow> & { config: unknown },
): InvitationRow {
  const { config: cfg, ...rest } = p;
  return {
    template_id: "moderna",
    venue_name: null,
    venue_address: null,
    maps_url: null,
    status: "publicada",
    version: 1,
    published_at: null,
    draft_details: null,
    draft_version: 1,
    rsvp_open: true,
    rsvp_deadline: null,
    companions: "no",
    max_companions: 0,
    ...rest,
    draft_config: cfg,
    published_config: cfg,
  };
}

/** Hoy en Argentina (UTC-3, sin horario de verano), como AAAA-MM-DD. */
function today(): string {
  return new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
}

function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function nextSaturdayAfter(days: number): string {
  const d = new Date(`${addDays(today(), days)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7));
  return d.toISOString().slice(0, 10);
}
