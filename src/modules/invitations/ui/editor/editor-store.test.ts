import { describe, expect, it } from "vitest";
import type { InvitationConfig } from "@/modules/templates";
import { addBlock, editorReducer, initEditorState, moveBlock, setBlockProp, setEvent, type EditorDoc } from "./editor-store";

const doc: EditorDoc = {
  details: {
    event: { title: "Mis 15", hosts: "Sofía" },
    invitation: {
      name: "Cena",
      startsAt: "2027-03-13T21:30:00-03:00",
      venueName: null,
      venueAddress: null,
      mapsUrl: null,
      rsvp: { open: true, deadline: null, companions: "no", maxCompanions: 0 },
    },
  },
  config: {
    schemaVersion: 3,
    templateId: "moderna",
    paletteId: "lila",
    fontPairId: "redondeada",
    blocks: [
      { id: "c", type: "cover", enabled: true, props: {} },
      { id: "d", type: "dressCode", enabled: true, props: { code: "Formal" } },
      { id: "z", type: "closing", enabled: true, props: { message: "Chau" } },
    ],
  } satisfies InvitationConfig,
};

const edit = (key: string, at: number, recipe: (d: EditorDoc) => EditorDoc) => ({ type: "edit" as const, key, at, recipe });

describe("editorReducer", () => {
  it("agrupa lo que se escribe seguido en el mismo campo en un solo paso de deshacer", () => {
    let s = initEditorState(doc);
    s = editorReducer(s, edit("hosts", 1000, setEvent({ hosts: "S" })));
    s = editorReducer(s, edit("hosts", 1500, setEvent({ hosts: "So" })));
    s = editorReducer(s, edit("hosts", 1900, setEvent({ hosts: "Sof" })));
    expect(s.past).toHaveLength(1);
    s = editorReducer(s, { type: "undo" });
    expect(s.present.details.event.hosts).toBe("Sofía");
    s = editorReducer(s, { type: "redo" });
    expect(s.present.details.event.hosts).toBe("Sof");
  });

  it("separa pasos tras una pausa o al cambiar de campo", () => {
    let s = initEditorState(doc);
    s = editorReducer(s, edit("hosts", 1000, setEvent({ hosts: "A" })));
    s = editorReducer(s, edit("hosts", 3000, setEvent({ hosts: "AB" })));
    s = editorReducer(s, edit("title", 3100, setEvent({ title: "X" })));
    expect(s.past).toHaveLength(3);
  });
});

describe("recetas", () => {
  it("un texto vacío borra el campo opcional", () => {
    const next = setBlockProp("d", "note", "")(setBlockProp("d", "note", "Sin blanco")(doc));
    expect(next.config.blocks[1].props).toEqual({ code: "Formal" });
  });

  it("la portada no se mueve ni se puede pasar por encima", () => {
    expect(moveBlock("c", 1)(doc).config.blocks.map((b) => b.id)).toEqual(["c", "d", "z"]);
    expect(moveBlock("d", -1)(doc).config.blocks.map((b) => b.id)).toEqual(["c", "d", "z"]);
    expect(moveBlock("d", 1)(doc).config.blocks.map((b) => b.id)).toEqual(["c", "z", "d"]);
  });

  it("agrega secciones antes del mensaje final", () => {
    expect(addBlock("gifts", "g")(doc).config.blocks.map((b) => b.id)).toEqual(["c", "d", "g", "z"]);
  });
});
