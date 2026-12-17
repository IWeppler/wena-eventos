import type { DomainEventPublisher } from "@/shared/kernel";

/** Publicador provisorio: solo registra. Se reemplaza por la tabla outbox. */
export const logDomainEvents: DomainEventPublisher = {
  async publish(event) {
    if (process.env.NODE_ENV !== "production") console.info("[domain-event]", event);
  },
};
