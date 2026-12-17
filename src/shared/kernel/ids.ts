/** Ids tipados para no mezclar un EventId con un InvitationId. */
type Brand<T, B extends string> = T & { readonly __brand: B };

export type EventId = Brand<string, "EventId">;
export type InvitationId = Brand<string, "InvitationId">;
export type GuestId = Brand<string, "GuestId">;
export type UserId = Brand<string, "UserId">;
