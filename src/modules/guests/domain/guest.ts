export type Guest = {
  id: string;
  eventId: string;
  name: string;
  phone: string | null;
  source: "manual" | "rsvp";
  possibleDuplicate: boolean;
  createdAt: string;
};

/** "  María  José PÉREZ " → "maria jose perez" */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Clave de comparación para teléfonos argentinos: los últimos 10 dígitos
 * (código de área + número), sin +54, sin el 9 de celulares, sin 0 ni 15.
 * "+54 9 3491 15-55-0100" y "03491 550100" dan lo mismo.
 * Devuelve null si no parece un teléfono.
 */
export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("54")) digits = digits.slice(2);
  if (digits.startsWith("9") && digits.length === 11) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = digits.slice(1);
  // Celular escrito a la antigua: área + 15 + número (12 dígitos). Áreas de 2 a 4 dígitos.
  if (digits.length === 12) {
    for (const areaLength of [2, 3, 4]) {
      if (digits.slice(areaLength, areaLength + 2) === "15") {
        digits = digits.slice(0, areaLength) + digits.slice(areaLength + 2);
        break;
      }
    }
  }
  if (digits.length < 8) return null;
  return digits.slice(-10);
}

export type GuestMatch =
  | { kind: "same"; guest: Guest }
  | { kind: "possible_duplicate"; guest: Guest }
  | { kind: "new" };

/**
 * Busca si quien confirma ya está en la lista del evento.
 * - Mismo teléfono: es la misma persona.
 * - Mismo nombre sin coincidencia de teléfono: podría ser otra persona; se marca para revisar.
 */
export function matchGuest(existing: readonly Guest[], who: { name: string; phone?: string | null }): GuestMatch {
  const phoneKey = normalizePhone(who.phone);
  if (phoneKey) {
    const byPhone = existing.find((g) => normalizePhone(g.phone) === phoneKey);
    if (byPhone) return { kind: "same", guest: byPhone };
  }
  const nameKey = normalizeName(who.name);
  const byName = existing.find((g) => normalizeName(g.name) === nameKey);
  if (byName) return { kind: "possible_duplicate", guest: byName };
  return { kind: "new" };
}
