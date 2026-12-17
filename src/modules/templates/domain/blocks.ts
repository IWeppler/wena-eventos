import { z } from "zod";

/**
 * Bloques (secciones) de una invitación. Cada uno declara el esquema de sus datos propios;
 * los datos del evento (nombres, fecha, lugar) NO van acá: el bloque los lee al renderizar.
 */
const text = (max: number) => z.string().trim().max(max, `Usá hasta ${max} caracteres.`);
const required = (max: number, message: string) => text(max).min(1, message);
const title = text(60).optional();

export const blockSchemas = {
  cover: z.object({ kicker: text(40).optional(), message: text(200).optional() }),
  countdown: z.object({ title }),
  location: z.object({ title, note: text(200).optional() }),
  schedule: z.object({
    title,
    items: z
      .array(
        z.object({
          time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Elegí la hora."),
          label: required(60, "Escribí qué pasa a esa hora."),
        }),
      )
      .max(12, "Usá hasta 12 momentos."),
  }),
  dressCode: z.object({ title, code: required(60, "Escribí el dress code."), note: text(200).optional() }),
  gifts: z.object({
    title,
    message: text(240).optional(),
    alias: text(40).optional(),
    cbu: z.string().regex(/^\d{22}$/, "El CBU o CVU tiene 22 números.").optional(),
    holder: text(80).optional(),
  }),
  rsvp: z.object({ title, message: text(200).optional() }),
  contact: z.object({
    title,
    name: required(60, "Escribí a quién le escriben."),
    phone: z.string().regex(/^[+\d\s()-]{8,20}$/, "Revisá el teléfono: con código de área, por ejemplo 3491 550100."),
  }),
  closing: z.object({ message: required(240, "Escribí un mensaje.") }),
} as const;

export type BlockType = keyof typeof blockSchemas;
export type BlockProps<T extends BlockType> = z.infer<(typeof blockSchemas)[T]>;

export const BLOCK_TYPES = Object.keys(blockSchemas) as [BlockType, ...BlockType[]];

/** Datos de catálogo para el editor: nombre visible y si requiere el plan Completo. */
export const blockCatalog: Record<BlockType, { label: string; premium: boolean }> = {
  cover: { label: "Portada", premium: false },
  countdown: { label: "Cuenta regresiva", premium: false },
  location: { label: "Ubicación", premium: false },
  schedule: { label: "Cronograma", premium: false },
  dressCode: { label: "Dress code", premium: false },
  gifts: { label: "Regalos", premium: false },
  rsvp: { label: "Confirmación de asistencia", premium: false },
  contact: { label: "Contacto", premium: false },
  closing: { label: "Mensaje final", premium: false },
};

/** Datos con los que arranca un bloque nuevo: tienen que pasar su esquema. */
export const blockDefaults: { [K in BlockType]: BlockProps<K> } = {
  cover: {},
  countdown: {},
  location: {},
  schedule: { items: [{ time: "21:30", label: "Recepción" }] },
  dressCode: { code: "Elegante sport" },
  gifts: { message: "Tu presencia es el mejor regalo." },
  rsvp: {},
  contact: { name: "Quien organiza", phone: "3491 000000" },
  closing: { message: "¡Te esperamos!" },
};

/**
 * Formulario de cada bloque, declarado una vez: el editor lo dibuja y valida con el esquema.
 * `schedule` tiene un editor propio (lista de horarios).
 */
export type FieldDef = {
  key: string;
  label: string;
  kind: "text" | "textarea";
  max: number;
  placeholder?: string;
  hint?: string;
  inputMode?: "text" | "tel" | "numeric";
};

const titleField = (placeholder: string): FieldDef => ({ key: "title", label: "Título de la sección", kind: "text", max: 60, placeholder });

export const blockFields: { [K in BlockType]: FieldDef[] } = {
  cover: [
    { key: "kicker", label: "Frase arriba del nombre", kind: "text", max: 40, placeholder: "Mis 15" },
    { key: "message", label: "Mensaje de bienvenida", kind: "textarea", max: 200, placeholder: "Quiero que estés en una noche que voy a recordar siempre." },
  ],
  countdown: [titleField("Falta poco")],
  location: [titleField("Dónde"), { key: "note", label: "Indicaciones", kind: "textarea", max: 200, placeholder: "Hay estacionamiento en el predio." }],
  schedule: [titleField("Cronograma")],
  dressCode: [
    titleField("Dress code"),
    { key: "code", label: "Dress code", kind: "text", max: 60, placeholder: "Elegante sport" },
    { key: "note", label: "Aclaración", kind: "text", max: 200, placeholder: "El blanco queda para la quinceañera." },
  ],
  gifts: [
    titleField("Regalos"),
    { key: "message", label: "Mensaje", kind: "textarea", max: 240 },
    { key: "alias", label: "Alias", kind: "text", max: 40, placeholder: "sofi.mis.quince" },
    { key: "cbu", label: "CBU o CVU", kind: "text", max: 22, inputMode: "numeric", hint: "Opcional. Son 22 números." },
    { key: "holder", label: "Titular de la cuenta", kind: "text", max: 80 },
  ],
  rsvp: [titleField("¿Venís?"), { key: "message", label: "Mensaje", kind: "textarea", max: 200, placeholder: "Contame si venís para guardarte un lugar." }],
  contact: [
    titleField("¿Dudas?"),
    { key: "name", label: "A quién le escriben", kind: "text", max: 60, placeholder: "Laura, mamá de Sofi" },
    { key: "phone", label: "WhatsApp", kind: "text", max: 20, inputMode: "tel", placeholder: "3491 550100" },
  ],
  closing: [{ key: "message", label: "Mensaje final", kind: "textarea", max: 240 }],
};
