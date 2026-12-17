import { describe, expect, it } from "vitest";
import { parseConfig } from "./config";

const base = { schemaVersion: 3, templateId: "moderna", paletteId: "noche", fontPairId: "redondeada" };

describe("parseConfig", () => {
  it("acepta una configuración válida y aplica trim", () => {
    const r = parseConfig({ ...base, blocks: [{ id: "a", type: "cover", enabled: true, props: { kicker: "  Mis 15 " } }] }, "strict");
    expect(r.ok && r.value.blocks[0]).toEqual({ id: "a", type: "cover", enabled: true, props: { kicker: "Mis 15" } });
  });

  it("en modo estricto rechaza un bloque inválido y dice dónde", () => {
    const r = parseConfig({ ...base, blocks: [{ id: "a", type: "dressCode", enabled: true, props: {} }] }, "strict");
    expect(r.ok).toBe(false);
    if (!r.ok && r.error.code === "invalid_input") expect(r.error.issues[0].path).toBe("blocks.0.props.code");
  });

  it("en modo tolerante descarta solo el bloque roto", () => {
    const r = parseConfig(
      { ...base, blocks: [{ id: "a", type: "dressCode", enabled: true, props: {} }, { id: "b", type: "rsvp", enabled: true, props: {} }] },
      "lenient",
    );
    expect(r.ok && r.value.blocks.map((b) => b.id)).toEqual(["b"]);
  });

  it("rechaza tipos de bloque desconocidos y versiones futuras", () => {
    expect(parseConfig({ ...base, blocks: [{ id: "a", type: "karaoke", enabled: true, props: {} }] }, "lenient").ok).toBe(false);
    expect(parseConfig({ ...base, schemaVersion: 4, blocks: [] }, "lenient").ok).toBe(false);
  });
});
