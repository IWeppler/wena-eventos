import { blockDefaults, type Block, type BlockType, type InvitationConfig } from "@/modules/templates";
import type { DraftDetails } from "../../domain/draft";

export type EditorDoc = { details: DraftDetails; config: InvitationConfig };

export type EditorState = {
  past: EditorDoc[];
  present: EditorDoc;
  future: EditorDoc[];
  /** Ediciones seguidas sobre el mismo campo se agrupan en un solo paso de deshacer. */
  lastKey: string | null;
  lastAt: number;
};

export type EditorAction =
  | { type: "edit"; key: string; at: number; recipe: (doc: EditorDoc) => EditorDoc }
  | { type: "undo" }
  | { type: "redo" };

const HISTORY_LIMIT = 100;
const COALESCE_MS = 1000;

export function initEditorState(doc: EditorDoc): EditorState {
  return { past: [], present: doc, future: [], lastKey: null, lastAt: 0 };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "edit": {
      const next = action.recipe(state.present);
      if (next === state.present) return state;
      const coalesce = action.key === state.lastKey && action.at - state.lastAt < COALESCE_MS;
      return {
        past: coalesce ? state.past : [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
        lastKey: action.key,
        lastAt: action.at,
      };
    }
    case "undo": {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return { past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future], lastKey: null, lastAt: 0 };
    }
    case "redo": {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return { past: [...state.past, state.present], present: next, future: rest, lastKey: null, lastAt: 0 };
    }
  }
}

// ---------- Recetas: funciones puras que describen cada cambio ----------

type Recipe = (doc: EditorDoc) => EditorDoc;

export const setEvent =
  (patch: Partial<DraftDetails["event"]>): Recipe =>
  (doc) => ({ ...doc, details: { ...doc.details, event: { ...doc.details.event, ...patch } } });

export const setInvitation =
  (patch: Partial<Omit<DraftDetails["invitation"], "rsvp">>): Recipe =>
  (doc) => ({ ...doc, details: { ...doc.details, invitation: { ...doc.details.invitation, ...patch } } });

export const setRsvp =
  (patch: Partial<DraftDetails["invitation"]["rsvp"]>): Recipe =>
  (doc) => ({
    ...doc,
    details: {
      ...doc.details,
      invitation: { ...doc.details.invitation, rsvp: { ...doc.details.invitation.rsvp, ...patch } },
    },
  });

const mapBlocks = (doc: EditorDoc, fn: (blocks: Block[]) => Block[]): EditorDoc => ({
  ...doc,
  config: { ...doc.config, blocks: fn(doc.config.blocks) },
});

/** Cambia un dato propio del bloque. Un texto vacío borra el campo (los opcionales quedan sin valor). */
export const setBlockProp =
  (blockId: string, key: string, value: unknown): Recipe =>
  (doc) =>
    mapBlocks(doc, (blocks) =>
      blocks.map((b) => {
        if (b.id !== blockId) return b;
        const props: Record<string, unknown> = { ...b.props };
        if (value === "" || value === undefined) delete props[key];
        else props[key] = value;
        return { ...b, props } as Block;
      }),
    );

export const toggleBlock =
  (blockId: string, enabled?: boolean): Recipe =>
  (doc) => mapBlocks(doc, (blocks) => blocks.map((b) => (b.id === blockId ? { ...b, enabled: enabled ?? !b.enabled } : b)));

/** Mueve un bloque una posición. La portada queda siempre primera. */
export const moveBlock =
  (blockId: string, direction: -1 | 1): Recipe =>
  (doc) =>
    mapBlocks(doc, (blocks) => {
      const from = blocks.findIndex((b) => b.id === blockId);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= blocks.length) return blocks;
      if (blocks[from].type === "cover" || blocks[to].type === "cover") return blocks;
      const next = [...blocks];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });

/** Agrega una sección con sus datos por defecto, antes del mensaje final si existe. */
export const addBlock =
  (type: BlockType, id: string): Recipe =>
  (doc) =>
    mapBlocks(doc, (blocks) => {
      const block = { id, type, enabled: true, props: structuredClone(blockDefaults[type]) } as Block;
      const closing = blocks.findIndex((b) => b.type === "closing");
      if (closing < 0) return [...blocks, block];
      return [...blocks.slice(0, closing), block, ...blocks.slice(closing)];
    });

export const setTheme =
  (patch: Partial<Pick<InvitationConfig, "templateId" | "paletteId" | "fontPairId">>): Recipe =>
  (doc) => ({ ...doc, config: { ...doc.config, ...patch } });
