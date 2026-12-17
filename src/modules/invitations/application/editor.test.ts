import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryDb, type MemoryDb } from "@/shared/lib/memory-db";
import { seedDevData } from "@/shared/lib/dev-fixtures";
import { mainDateFor, splitLocal } from "../domain/draft";
import { createMemoryEditorRepository } from "../infrastructure/memory-editor-repository";
import { createMemoryInvitationReader } from "../infrastructure/memory-invitation-reader";
import { initialInvitationConfig } from "../infrastructure/supabase-drafts";
import { getInvitationForEditor, publishInvitation, saveDraft, type EditorDeps, type EditorRecord } from "./editor";

let db: MemoryDb;
let deps: EditorDeps;
let published: string[];

beforeEach(() => {
  db = createMemoryDb();
  seedDevData(db);
  published = [];
  deps = {
    repo: createMemoryEditorRepository(db),
    events: { publish: async (e) => void published.push(e.type) },
    now: () => new Date("2027-01-10T10:00:00-03:00"),
  };
});

async function open(id = "inv-sofi-cena"): Promise<EditorRecord> {
  const r = await getInvitationForEditor(id, deps);
  if (!r.ok) throw new Error("no se abrió");
  return r.value;
}

describe("saveDraft", () => {
  it("guarda el borrador sin tocar lo publicado", async () => {
    const rec = await open();
    const draft = { ...rec.draft, details: { ...rec.draft.details, event: { ...rec.draft.details.event, hosts: "Sofi" } } };
    const r = await saveDraft({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft }, deps);
    expect(r.ok && r.value.version).toBe(rec.draftVersion + 1);

    const pub = await createMemoryInvitationReader(db).findBySlug("sofi-15");
    expect(pub?.event.hosts).toBe("Sofía");
    expect((await open()).draft.details.event.hosts).toBe("Sofi");
  });

  it("rechaza un guardado basado en una versión vieja (otra pestaña)", async () => {
    const rec = await open();
    await saveDraft({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft: rec.draft }, deps);
    const stale = await saveDraft({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft: rec.draft }, deps);
    expect(!stale.ok && stale.error.code).toBe("conflict");
  });

  it("acepta borradores incompletos pero no con forma inválida", async () => {
    const rec = await open();
    const incomplete = { ...rec.draft, details: { ...rec.draft.details, event: { title: "", hosts: "" } } };
    expect((await saveDraft({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft: incomplete }, deps)).ok).toBe(true);
    const broken = await saveDraft({ invitationId: rec.invitationId, baseVersion: rec.draftVersion + 1, draft: { details: 1, config: {} } }, deps);
    expect(broken.ok).toBe(false);
  });
});

describe("publishInvitation", () => {
  it.each(["sobremesa", "escapada"])("publica un evento casual con %s en el plan Gratis", async (templateId) => {
    const rec = await open("inv-boda");
    db.events.get(rec.eventId)!.type = "otro";
    const config = initialInvitationConfig(templateId);
    const draft = { ...rec.draft, config };

    const result = await publishInvitation({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft }, deps);
    expect(result.ok).toBe(true);
    expect((await open("inv-boda")).published?.config).toEqual(config);
    expect(config.blocks.find((block) => block.type === "schedule")?.props.items)
      .toEqual(templateId === "escapada" ? [] : undefined);
  });

  it("deja probar una plantilla premium en el borrador y exige plan Completo al publicar", async () => {
    const rec = await open("inv-boda");
    const config = { ...(rec.draft.config as object), templateId: "gala", paletteId: "champagne", fontPairId: "elegante" };
    const draft = { ...rec.draft, config };
    const saved = await saveDraft({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft }, deps);
    if (!saved.ok) throw new Error("No se guardó el borrador de Gala");

    const input = { invitationId: rec.invitationId, baseVersion: saved.value.version, draft };
    expect(await publishInvitation(input, deps)).toEqual({ ok: false, error: { code: "requires_payment" } });
    expect((await open("inv-boda")).published?.config).toEqual(rec.published?.config);

    db.events.get(rec.eventId)!.plan = "completo";
    expect((await publishInvitation(input, deps)).ok).toBe(true);
    expect((await open("inv-boda")).published?.config).toEqual(config);
  });

  it("pone al aire datos y diseño, y deja el borrador igual a lo publicado", async () => {
    const rec = await open();
    const draft = {
      details: {
        ...rec.draft.details,
        event: { title: "Mis 15", hosts: "  Sofi  " },
        invitation: { ...rec.draft.details.invitation, venueName: "Salón Nuevo" },
      },
      config: rec.draft.config,
    };
    const r = await publishInvitation({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft }, deps);
    expect(r.ok).toBe(true);
    expect(published).toEqual(["invitation.published"]);

    const pub = await createMemoryInvitationReader(db).findBySlug("sofi-15");
    expect(pub?.event.hosts).toBe("Sofi");
    expect(pub?.venue.name).toBe("Salón Nuevo");
    const after = await open();
    expect(after.published?.details).toEqual(after.draft.details);
  });

  it("no publica si falta algo y dice qué y dónde", async () => {
    const rec = await open();
    const config = rec.draft.config as { blocks: { type: string; props: Record<string, unknown> }[] };
    const dress = config.blocks.findIndex((b) => b.type === "dressCode");
    config.blocks[dress].props = { code: "" };
    const draft = { details: { ...rec.draft.details, event: { title: "Mis 15", hosts: "" } }, config };

    const r = await publishInvitation({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft }, deps);
    expect(r.ok).toBe(false);
    if (!r.ok && r.error.code === "invalid_input") {
      expect(r.error.issues.map((i) => i.path)).toEqual(["details.event.hosts", `config.blocks.${dress}.props.code`]);
    }
    expect(published).toEqual([]);
  });

  it("exige una fecha límite anterior a la fiesta y acompañantes coherentes", async () => {
    const rec = await open();
    const rsvp = { ...rec.draft.details.invitation.rsvp, deadline: "2099-01-01T23:59:00-03:00", companions: "cantidad" as const, maxCompanions: 0 };
    const draft = { ...rec.draft, details: { ...rec.draft.details, invitation: { ...rec.draft.details.invitation, rsvp } } };
    const r = await publishInvitation({ invitationId: rec.invitationId, baseVersion: rec.draftVersion, draft }, deps);
    expect(!r.ok && r.error.code === "invalid_input" && r.error.issues.map((i) => i.path).sort()).toEqual([
      "details.invitation.rsvp.deadline",
      "details.invitation.rsvp.maxCompanions",
    ]);
  });
});

describe("fechas", () => {
  it("separa fecha y hora en hora argentina", () => {
    expect(splitLocal("2027-03-14T00:30:00-03:00")).toEqual({ date: "2027-03-14", time: "00:30" });
    expect(splitLocal("2027-03-14T03:30:00Z")).toEqual({ date: "2027-03-14", time: "00:30" });
  });

  it("una trasnoche de madrugada pertenece al día anterior", () => {
    expect(mainDateFor("2027-03-14T01:30:00-03:00")).toBe("2027-03-13");
    expect(mainDateFor("2027-03-13T21:30:00-03:00")).toBe("2027-03-13");
  });
});
