import type { PublicInvitation } from "@/modules/invitations";
import { err, forbidden, notFound, ok, type Result } from "@/shared/kernel";
import type { RsvpDeps } from "./ports";

export type RsvpForEdit = {
  invitation: PublicInvitation;
  clientToken: string;
  answer: {
    name: string;
    phone: string | null;
    attending: boolean;
    companionsCount: number;
    companionsNames: string[];
    dietaryNotes: string | null;
    songSuggestion: string | null;
  };
};

/** Respuesta existente para mostrar en el formulario de edición. */
export async function getRsvpForEdit(
  input: { slug: string; editToken: string },
  deps: Pick<RsvpDeps, "invitations" | "responses" | "guests" | "tokens">,
): Promise<Result<RsvpForEdit>> {
  const invitation = await deps.invitations.findBySlug(input.slug);
  if (!invitation) return err(notFound());

  const responseId = deps.tokens.verify(input.editToken);
  const response = responseId ? await deps.responses.findById(responseId) : null;
  if (!response || response.invitationId !== invitation.id) return err(forbidden());

  const guest = await deps.guests.findById(response.guestId);
  if (!guest) return err(notFound());

  return ok({
    invitation,
    clientToken: response.clientToken,
    answer: {
      name: guest.name,
      phone: guest.phone,
      attending: response.attending,
      companionsCount: response.companionsCount,
      companionsNames: response.companionsNames,
      dietaryNotes: response.dietaryNotes,
      songSuggestion: response.songSuggestion,
    },
  });
}
