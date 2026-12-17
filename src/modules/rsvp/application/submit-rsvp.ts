import { eventPhase } from "@/modules/events";
import { matchGuest } from "@/modules/guests";
import { err, forbidden, invalidInput, notFound, ok, toInputIssues, type Result } from "@/shared/kernel";
import { canAcceptResponse, normalizeAnswer, type RsvpSettings } from "../domain/rules";
import { RsvpInputSchema } from "../domain/schema";
import type { RsvpDeps, StoredResponse } from "./ports";

export type RsvpReceipt = {
  responseId: string;
  editToken: string;
  attending: boolean;
  slug: string;
};

/**
 * Guarda la respuesta de un invitado (nueva o modificada).
 * Idempotente: repetir el envío con el mismo clientToken actualiza la misma respuesta
 * y devuelve el mismo enlace de edición.
 */
export async function submitRsvp(input: unknown, deps: RsvpDeps): Promise<Result<RsvpReceipt>> {
  // 1. Validar la forma.
  const parsed = RsvpInputSchema.safeParse(input);
  if (!parsed.success) return err(invalidInput(toInputIssues(parsed.error.issues)));
  const data = parsed.data;

  const invitation = await deps.invitations.findBySlug(data.slug);
  if (!invitation) return err(notFound());

  // 2. ¿Es una respuesta nueva o una modificación?
  let existing: StoredResponse | null;
  if (data.editToken) {
    const responseId = deps.tokens.verify(data.editToken);
    existing = responseId ? await deps.responses.findById(responseId) : null;
    if (!existing || existing.invitationId !== invitation.id) return err(forbidden());
  } else {
    existing = await deps.responses.findByClientToken(invitation.id, data.clientToken);
  }

  // 3. Reglas del dominio.
  const now = deps.now();
  const settings: RsvpSettings = invitation.rsvp;
  const answer = normalizeAnswer(
    { attending: data.attending, companionsCount: data.companionsCount, companionsNames: data.companionsNames },
    settings,
  );
  const check = canAcceptResponse(
    {
      settings,
      phase: eventPhase(invitation.event, now),
      plan: invitation.event.plan,
      responsesCount: await deps.responses.countByInvitation(invitation.id),
      isNewResponse: existing === null,
      now,
    },
    answer,
  );
  if (!check.ok) return check;

  // 4. Invitado: el mismo si ya respondió; si no, buscar en la lista del evento.
  const phone = data.phone ?? null;
  const match = existing ? null : matchGuest(await deps.guests.listByEvent(invitation.event.id), { name: data.name, phone });
  const fallbackGuestId = existing?.guestId ?? deps.newId();
  const guestId = match?.kind === "same" ? match.guest.id : fallbackGuestId;

  // 5. Guardar.
  const stamp = now.toISOString();
  const response: StoredResponse = {
    id: existing?.id ?? deps.newId(),
    invitationId: invitation.id,
    guestId,
    ...answer,
    dietaryNotes: answer.attending ? (data.dietaryNotes ?? null) : null,
    songSuggestion: answer.attending && invitation.event.type === "casamiento" ? (data.songSuggestion ?? null) : null,
    clientToken: existing?.clientToken ?? data.clientToken,
    createdAt: existing?.createdAt ?? stamp,
    updatedAt: stamp,
  };
  const stored = await deps.responses.save(response, {
    eventId: invitation.event.id,
    name: data.name,
    phone,
    existingResponse: existing !== null,
    newGuestId: existing ? null : fallbackGuestId,
    possibleDuplicate: match != null && match.kind !== "new",
  });
  if (!stored.ok) return stored;
  await deps.events.publish({ type: "rsvp.submitted", invitationId: invitation.id });

  return ok({
    responseId: stored.value,
    editToken: deps.tokens.sign(stored.value),
    attending: response.attending,
    slug: invitation.slug,
  });
}

