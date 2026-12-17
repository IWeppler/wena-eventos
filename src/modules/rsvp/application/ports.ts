import type { GuestDirectory } from "@/modules/guests";
import type { PublishedInvitationReader } from "@/modules/invitations";
import type { DomainEventPublisher, Result } from "@/shared/kernel";

export type StoredResponse = {
  id: string;
  invitationId: string;
  guestId: string;
  attending: boolean;
  companionsCount: number;
  companionsNames: string[];
  dietaryNotes: string | null;
  songSuggestion: string | null;
  clientToken: string;
  createdAt: string;
  updatedAt: string;
};

export interface RsvpRepository {
  countByInvitation(invitationId: string): Promise<number>;
  findById(id: string): Promise<StoredResponse | null>;
  findByClientToken(invitationId: string, clientToken: string): Promise<StoredResponse | null>;
  save(response: StoredResponse, contact: ResponseContact): Promise<Result<string>>;
}

export type ResponseContact = {
  eventId: string;
  name: string;
  phone: string | null;
  existingResponse: boolean;
  newGuestId: string | null;
  possibleDuplicate: boolean;
};

/** Firma y verifica el enlace de edición de una respuesta. */
export interface EditTokens {
  sign(responseId: string): string;
  /** Devuelve el id de la respuesta si el token es válido. */
  verify(token: string): string | null;
}

export type RsvpDeps = {
  invitations: PublishedInvitationReader;
  responses: RsvpRepository;
  guests: Pick<GuestDirectory, "findById" | "listByEvent">;
  tokens: EditTokens;
  events: DomainEventPublisher;
  now: () => Date;
  newId: () => string;
};
