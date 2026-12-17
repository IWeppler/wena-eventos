import { createHmac, timingSafeEqual } from "node:crypto";
import type { EditTokens } from "../application/ports";

/**
 * Enlace de edición = "<responseId>.<firma>", con firma HMAC-SHA256 (128 bits) del id.
 * No se guarda nada en la base: el servidor recalcula la firma para verificar.
 * Ver docs/adr/0001-enlace-de-edicion-firmado.md.
 */
export function createHmacEditTokens(secret: string): EditTokens {
  const signature = (responseId: string) =>
    createHmac("sha256", secret).update(`rsvp-edit:${responseId}`).digest("base64url").slice(0, 22);

  return {
    sign(responseId) {
      return `${responseId}.${signature(responseId)}`;
    },
    verify(token) {
      const dot = token.lastIndexOf(".");
      if (dot <= 0) return null;
      const responseId = token.slice(0, dot);
      const given = Buffer.from(token.slice(dot + 1));
      const expected = Buffer.from(signature(responseId));
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
      return responseId;
    },
  };
}

/** Secreto de firma. En desarrollo hay uno fijo; en producción es obligatorio. */
export function editTokenSecret(): string {
  const secret = process.env.RSVP_EDIT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta la variable de entorno RSVP_EDIT_SECRET.");
  }
  return "solo-para-desarrollo-no-usar-en-produccion";
}
