import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryGuestDirectory } from "@/modules/guests";
import { createMemoryInvitationReader } from "@/modules/invitations";
import { createMemoryDb, type InvitationRow, type MemoryDb } from "@/shared/lib/memory-db";
import { FREE_PLAN_RESPONSE_LIMIT } from "../domain/rules";
import { createHmacEditTokens } from "../infrastructure/hmac-edit-tokens";
import { createMemoryRsvpRepository } from "../infrastructure/memory-rsvp-repository";
import { getRsvpForEdit } from "./get-rsvp-for-edit";
import type { RsvpDeps } from "./ports";
import { submitRsvp } from "./submit-rsvp";

const NOW = new Date("2027-02-01T12:00:00-03:00");
let db: MemoryDb;
let deps: RsvpDeps;
let seq = 0;

function setup(invitation: Partial<InvitationRow> = {}, plan: "gratis" | "completo" = "completo") {
  db = createMemoryDb();
  db.events.set("ev", {
    id: "ev", owner_id: "u", organization_id: null, type: "quince", title: "Mis 15", hosts: "Sofía",
    main_date: "2027-03-13", status: "activo", plan,
  });
  db.invitations.set("inv", {
    id: "inv", event_id: "ev", name: "Cena", slug: "sofi-15", template_id: "moderna",
    starts_at: "2027-03-13T21:30:00-03:00", venue_name: null, venue_address: null, maps_url: null,
    draft_details: null, draft_config: {}, draft_version: 1, published_config: {}, status: "publicada", version: 1, published_at: null,
    rsvp_open: true, rsvp_deadline: "2027-03-01T23:59:00-03:00", companions: "cantidad", max_companions: 2,
    ...invitation,
  });
  deps = {
    invitations: createMemoryInvitationReader(db),
    responses: createMemoryRsvpRepository(db),
    guests: createMemoryGuestDirectory(db),
    tokens: createHmacEditTokens("test-secret"),
    events: { publish: async () => {} },
    now: () => NOW,
    newId: () => `id-${++seq}`,
  };
}

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const input = (over: Record<string, unknown> = {}) => ({
  slug: "sofi-15",
  clientToken: uuid(1),
  name: "Martina Gómez",
  phone: "3491 550100",
  attending: true,
  companionsCount: 1,
  companionsNames: [],
  ...over,
});

beforeEach(() => setup());

describe("submitRsvp", () => {
  it("guarda un tema opcional del casamiento, lo muestra al editar y lo quita si el invitado no va", async () => {
    db.events.get("ev")!.type = "casamiento";
    const slug = "sofi-15";
    const songSuggestion = "https://open.spotify.com/track/11dFghVXANMlKmJXsNCbNl";
    const sent = await submitRsvp(input({ songSuggestion: `${songSuggestion}?si=123` }), deps);
    if (!sent.ok) throw new Error("No se guardó la confirmación");
    const { editToken } = sent.value;
    const editing = await getRsvpForEdit({ slug, editToken }, deps);
    expect(editing.ok && editing.value.answer.songSuggestion).toBe(songSuggestion);

    await submitRsvp(input({ editToken, songSuggestion: "  September — Earth, Wind & Fire  " }), deps);
    expect(db.responses.get(sent.value.responseId)?.song_suggestion).toBe("September — Earth, Wind & Fire");
    await submitRsvp(input({ editToken, attending: false, songSuggestion }), deps);
    expect(db.responses.get(sent.value.responseId)?.song_suggestion).toBeNull();
  });

  it("solo acepta enlaces de pistas de Spotify y guarda la sugerencia solo en casamientos", async () => {
    const invalid = await submitRsvp(input({ songSuggestion: "https://example.com/track" }), deps);
    expect(invalid.ok || invalid.error).toMatchObject({ code: "invalid_input", issues: [{ path: "songSuggestion" }] });
    const valid = await submitRsvp(input({ songSuggestion: "September — Earth, Wind & Fire" }), deps);
    expect(valid.ok && db.responses.get(valid.value.responseId)?.song_suggestion).toBeNull();
  });

  it("guarda la respuesta, crea al invitado y devuelve un enlace de edición válido", async () => {
    const r = await submitRsvp(input(), deps);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(db.responses.size).toBe(1);
    expect(db.guests.size).toBe(1);
    expect(deps.tokens.verify(r.value.editToken)).toBe(r.value.responseId);
  });

  it("es idempotente: el mismo clientToken actualiza y devuelve el mismo enlace", async () => {
    const a = await submitRsvp(input(), deps);
    const b = await submitRsvp(input({ companionsCount: 2 }), deps);
    expect(a.ok && b.ok && a.value.editToken === b.value.editToken).toBe(true);
    expect(db.responses.size).toBe(1);
    expect([...db.responses.values()][0].companions_count).toBe(2);
  });

  it("modifica la respuesta con el enlace de edición, incluso desde otro navegador", async () => {
    const a = await submitRsvp(input(), deps);
    if (!a.ok) throw new Error();
    const b = await submitRsvp(input({ clientToken: uuid(9), editToken: a.value.editToken, attending: false }), deps);
    expect(b.ok).toBe(true);
    expect(db.responses.size).toBe(1);
    const saved = [...db.responses.values()][0];
    expect(saved.attending).toBe(false);
    expect(saved.companions_count).toBe(0);
  });

  it("rechaza un enlace de edición falsificado", async () => {
    await submitRsvp(input(), deps);
    const r = await submitRsvp(input({ editToken: "id-1.firmafalsa" }), deps);
    expect(!r.ok && r.error.code).toBe("forbidden");
  });

  it("no deja superar el máximo de acompañantes", async () => {
    const r = await submitRsvp(input({ companionsCount: 3 }), deps);
    expect(!r.ok && r.error.code).toBe("invalid_input");
  });

  it("pide los nombres de los acompañantes cuando la invitación los requiere", async () => {
    setup({ companions: "nombres", max_companions: 1 });
    const sinNombre = await submitRsvp(input({ companionsCount: 1, companionsNames: [""] }), deps);
    expect(!sinNombre.ok && sinNombre.error.code).toBe("invalid_input");
    const conNombre = await submitRsvp(input({ companionsCount: 1, companionsNames: ["Lucas"] }), deps);
    expect(conNombre.ok).toBe(true);
  });

  it("cierra después de la fecha límite", async () => {
    setup({ rsvp_deadline: "2027-01-31T23:59:00-03:00" });
    const r = await submitRsvp(input(), deps);
    expect(!r.ok && r.error.code === "closed" && r.error.reason).toBe("vencido");
  });

  it("en el plan gratis corta en 30 respuestas, pero deja modificar las existentes", async () => {
    setup({}, "gratis");
    const first = await submitRsvp(input({ clientToken: uuid(100), name: "Invitado 0", phone: undefined }), deps);
    for (let i = 1; i < FREE_PLAN_RESPONSE_LIMIT; i++) {
      await submitRsvp(input({ clientToken: uuid(100 + i), name: `Invitado ${i}`, phone: undefined }), deps);
    }
    expect(db.responses.size).toBe(FREE_PLAN_RESPONSE_LIMIT);

    const extra = await submitRsvp(input({ clientToken: uuid(999), name: "Uno más" }), deps);
    expect(!extra.ok && extra.error.code).toBe("limit_reached");

    if (!first.ok) throw new Error();
    const edit = await submitRsvp(input({ clientToken: uuid(100), editToken: first.value.editToken, name: "Invitado 0", attending: false }), deps);
    expect(edit.ok).toBe(true);
  });

  it("reutiliza al invitado con el mismo teléfono en otra invitación del evento", async () => {
    await submitRsvp(input(), deps);
    db.invitations.set("inv2", { ...db.invitations.get("inv")!, id: "inv2", slug: "sofi-15-trasnoche" });
    await submitRsvp(input({ slug: "sofi-15-trasnoche", clientToken: uuid(2), phone: "+54 9 3491 55-0100" }), deps);
    expect(db.guests.size).toBe(1);
    expect(db.responses.size).toBe(2);
  });

  it("no pisa la respuesta de otro: mismo teléfono desde otro navegador crea un posible duplicado", async () => {
    await submitRsvp(input(), deps);
    const r = await submitRsvp(input({ clientToken: uuid(2), attending: false }), deps);
    expect(r.ok).toBe(true);
    expect(db.responses.size).toBe(2);
    expect([...db.guests.values()].filter((g) => g.possible_duplicate)).toHaveLength(1);
    expect([...db.responses.values()][0].attending).toBe(true);
  });

  it("ignora envíos con la trampa para bots completada", async () => {
    const r = await submitRsvp(input({ website: "http://spam" }), deps);
    expect(r.ok).toBe(false);
    expect(db.responses.size).toBe(0);
  });
});

describe("getRsvpForEdit", () => {
  it("devuelve la respuesta para precargar el formulario", async () => {
    const a = await submitRsvp(input({ dietaryNotes: "Celíaca" }), deps);
    if (!a.ok) throw new Error();
    const r = await getRsvpForEdit({ slug: "sofi-15", editToken: a.value.editToken }, deps);
    expect(r.ok && r.value.answer).toMatchObject({ name: "Martina Gómez", attending: true, companionsCount: 1, dietaryNotes: "Celíaca" });
  });

  it("no muestra una respuesta de otra invitación", async () => {
    const a = await submitRsvp(input(), deps);
    if (!a.ok) throw new Error();
    db.invitations.set("inv2", { ...db.invitations.get("inv")!, id: "inv2", slug: "otra" });
    const r = await getRsvpForEdit({ slug: "otra", editToken: a.value.editToken }, deps);
    expect(!r.ok && r.error.code).toBe("forbidden");
  });
});
