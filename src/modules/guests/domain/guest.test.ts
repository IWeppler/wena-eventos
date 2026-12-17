import { describe, expect, it } from "vitest";
import { matchGuest, normalizeName, normalizePhone, type Guest } from "./guest";

describe("normalizePhone", () => {
  it.each([
    ["+54 9 3491 55-0100", "3491550100"],
    ["03491 550100", "3491550100"],
    ["3491 15 550100", "3491550100"],
    ["+54 9 11 5555-1234", "1155551234"],
    ["011 15 5555-1234", "1155551234"],
  ])("%s → %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it("descarta lo que no es un teléfono", () => {
    expect(normalizePhone("1234")).toBeNull();
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone(undefined)).toBeNull();
  });
});

describe("normalizeName", () => {
  it("ignora mayúsculas, tildes y espacios", () => {
    expect(normalizeName("  María  José PÉREZ ")).toBe("maria jose perez");
  });
});

describe("matchGuest", () => {
  const guest = (p: Partial<Guest>): Guest => ({
    id: "g1",
    eventId: "e1",
    name: "Martina Gómez",
    phone: "3491 550100",
    source: "rsvp",
    possibleDuplicate: false,
    createdAt: "",
    ...p,
  });

  it("mismo teléfono escrito distinto: misma persona", () => {
    expect(matchGuest([guest({})], { name: "Martu", phone: "+54 9 3491 55-0100" }).kind).toBe("same");
  });

  it("mismo nombre sin teléfono: posible duplicado", () => {
    expect(matchGuest([guest({})], { name: "martina gomez" }).kind).toBe("possible_duplicate");
  });

  it("nadie parecido: nuevo", () => {
    expect(matchGuest([guest({})], { name: "Lucas", phone: "3491 000000" }).kind).toBe("new");
  });
});
