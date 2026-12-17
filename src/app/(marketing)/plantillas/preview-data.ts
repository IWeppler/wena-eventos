import type { InvitationRenderData } from "@/modules/templates";

const samples: Record<string, Pick<InvitationRenderData, "title" | "hosts" | "eventType">> = {
  noche: { title: "Nos casamos", hosts: "Paz y Bruno", eventType: "casamiento" },
  moderna: { title: "Mis 15", hosts: "Sofía", eventType: "quince" },
  ribera: { title: "Nos casamos", hosts: "Lucía y Andrés", eventType: "casamiento" },
  botanica: { title: "Nos casamos", hosts: "Juli y Fran", eventType: "casamiento" },
  editorial: { title: "Fiesta de egresados", hosts: "La última noche", eventType: "otro" },
  postal: { title: "Un año más", hosts: "Nina cumple", eventType: "cumpleanos" },
  medianoche: { title: "Cumpleaños", hosts: "Los 30 de Vera", eventType: "cumpleanos" },
  gala: { title: "Nos casamos", hosts: "Clara y Mateo", eventType: "casamiento" },
};

export function previewData(templateId: string): InvitationRenderData {
  const sample = Object.hasOwn(samples, templateId) ? samples[templateId] : samples.moderna;
  return {
    ...sample,
    invitationName: sample.title,
    startsAt: "2027-11-20T20:30:00-03:00",
    venueName: "Salón Los Aromos",
    venueAddress: "Santa Fe, Argentina",
    mapsUrl: null,
  };
}
