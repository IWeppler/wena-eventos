import type { DomainError } from "@/shared/kernel";
import type { ClosedReason } from "../domain/rules";

export const closedMessages: Record<ClosedReason, string> = {
  cancelado: "El evento fue cancelado.",
  finalizado: "La fiesta ya pasó, así que no se reciben más respuestas.",
  cerrado: "Las confirmaciones están cerradas. Si necesitás avisar algo, escribile a quien organiza.",
  vencido: "Ya pasó la fecha límite para confirmar. Si necesitás avisar algo, escribile a quien organiza.",
};

/** Traduce un error del caso de uso a un mensaje para el invitado (y el campo afectado, si hay uno). */
export function describeRsvpError(error: DomainError): { message: string; field?: string } {
  switch (error.code) {
    case "invalid_input": {
      const first = error.issues[0];
      return { message: first?.message ?? "Revisá los datos.", field: first?.path.split(".")[0] };
    }
    case "closed":
      return { message: closedMessages[error.reason as ClosedReason] ?? closedMessages.cerrado };
    case "limit_reached":
      return { message: "Esta invitación ya no recibe más confirmaciones por acá. Avisale directamente a quien organiza." };
    case "forbidden":
      return { message: "El enlace para modificar tu respuesta no es válido. Revisá que esté completo." };
    case "not_found":
      return { message: "Esta invitación ya no está disponible." };
    case "conflict":
      return { message: error.message ?? "La invitación cambió. Recargá la página y volvé a intentar." };
    default:
      return { message: "No se pudo guardar tu respuesta. Probá de nuevo en un rato." };
  }
}
