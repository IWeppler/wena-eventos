import { describe, expect, it } from "vitest";
import { eventPhase } from "./lifecycle";

const at = (iso: string) => new Date(iso);

describe("eventPhase", () => {
  const event = { status: "activo" as const, mainDate: "2027-03-13" };

  it("sigue activo durante la trasnoche, de madrugada del día siguiente", () => {
    expect(eventPhase(event, at("2027-03-14T05:00:00-03:00"))).toBe("activo");
  });

  it("pasa a finalizado al mediodía del día siguiente", () => {
    expect(eventPhase(event, at("2027-03-14T12:00:00-03:00"))).toBe("finalizado");
  });

  it("expira 30 días después del fin", () => {
    expect(eventPhase(event, at("2027-04-13T11:59:00-03:00"))).toBe("finalizado");
    expect(eventPhase(event, at("2027-04-13T12:00:00-03:00"))).toBe("expirado");
  });

  it("cancelado gana sobre la fecha", () => {
    expect(eventPhase({ ...event, status: "cancelado" }, at("2027-01-01T00:00:00-03:00"))).toBe("cancelado");
  });

  it("respeta el estado finalizado que marca el cron aunque la fecha no haya llegado", () => {
    expect(eventPhase({ ...event, status: "finalizado" }, at("2027-03-01T00:00:00-03:00"))).toBe("finalizado");
  });
});
