/** Eventos de dominio: desacoplan efectos secundarios (caché, emails, métricas) vía outbox. */
export type DomainEvent =
  | { readonly type: "invitation.published"; readonly invitationId: string }
  | { readonly type: "rsvp.submitted"; readonly invitationId: string }
  | { readonly type: "payment.approved"; readonly eventId: string; readonly paymentId: string };

export interface DomainEventPublisher {
  publish(event: DomainEvent): Promise<void>;
}
