import { z } from "zod";
import { SongSuggestion } from "./song";

/** Forma de lo que manda el formulario. Las reglas de negocio van en rules.ts. */
export const RsvpInputSchema = z.object({
  slug: z.string().min(1).max(120),
  /** Generado por el navegador; hace idempotente el envío (doble clic, reintento). */
  clientToken: z.uuid(),
  /** Presente cuando se modifica una respuesta desde el enlace de edición. */
  editToken: z.string().max(200).optional(),
  name: z.string().trim().min(2, "Escribí tu nombre y apellido.").max(80, "El nombre es muy largo."),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || v.replace(/\D/g, "").length >= 8, "Revisá el teléfono: faltan números."),
  attending: z.boolean(),
  songSuggestion: SongSuggestion.optional(),
  companionsCount: z.number().int().min(0).max(20).default(0),
  companionsNames: z.array(z.string().max(80)).max(20).default([]),
  dietaryNotes: z
    .string()
    .trim()
    .max(200, "Usá menos de 200 caracteres.")
    .optional()
    .transform((v) => (v ? v : undefined)),
  /** Trampa para bots: un campo oculto que una persona deja vacío. */
  website: z.string().max(0).optional(),
});

export type RsvpInput = z.infer<typeof RsvpInputSchema>;
