import type { InvitationRenderData } from "@/modules/templates";

type Sample = Pick<InvitationRenderData, "title" | "hosts" | "eventType"> &
  Partial<Pick<InvitationRenderData, "startsAt" | "venueName" | "venueAddress">>;

const samples: Record<string, Sample> = {
  noche: { title: "Nos casamos", hosts: "Paz y Bruno", eventType: "casamiento" },
  moderna: { title: "Mis 15", hosts: "Sofía", eventType: "quince" },
  ribera: { title: "Nos casamos", hosts: "Lucía y Andrés", eventType: "casamiento" },
  botanica: { title: "Nos casamos", hosts: "Juli y Fran", eventType: "casamiento" },
  editorial: { title: "Fiesta de egresados", hosts: "La última noche", eventType: "otro" },
  postal: { title: "Un año más", hosts: "Nina cumple", eventType: "cumpleanos" },
  medianoche: { title: "Cumpleaños", hosts: "Los 30 de Vera", eventType: "cumpleanos" },
  gala: { title: "Nos casamos", hosts: "Clara y Mateo", eventType: "casamiento" },
  sobremesa: {
    title: "Asado del domingo", hosts: null, eventType: "otro",
    startsAt: "2027-11-21T12:30:00-03:00", venueName: "El patio de Agus", venueAddress: "Santa Fe, Argentina",
  },
  escapada: {
    title: "Finde en las sierras", hosts: null, eventType: "otro",
    startsAt: "2027-11-20T08:30:00-03:00", venueName: "Terminal de Córdoba", venueAddress: "Córdoba, Argentina",
  },
};

export function previewData(templateId: string): InvitationRenderData {
  const sample = Object.hasOwn(samples, templateId) ? samples[templateId] : samples.moderna;
  return {
    startsAt: "2027-11-20T20:30:00-03:00",
    venueName: "Salón Los Aromos",
    venueAddress: "Santa Fe, Argentina",
    ...sample,
    invitationName: sample.title,
    mapsUrl: null,
  };
}
