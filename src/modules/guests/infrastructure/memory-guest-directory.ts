import type { GuestRow, MemoryDb } from "@/shared/lib/memory-db";
import type { Guest } from "../domain/guest";

export interface GuestDirectory {
  listByEvent(eventId: string): Promise<Guest[]>;
  findById(id: string): Promise<Guest | null>;
  create(guest: Guest): Promise<void>;
  updateContact(id: string, contact: { name: string; phone: string | null }): Promise<void>;
}

const toGuest = (r: GuestRow): Guest => ({
  id: r.id,
  eventId: r.event_id,
  name: r.name,
  phone: r.phone,
  source: r.source,
  possibleDuplicate: r.possible_duplicate,
  createdAt: r.created_at,
});

export function createMemoryGuestDirectory(db: MemoryDb): GuestDirectory {
  return {
    async listByEvent(eventId) {
      return [...db.guests.values()].filter((g) => g.event_id === eventId).map(toGuest);
    },
    async findById(id) {
      const row = db.guests.get(id);
      return row ? toGuest(row) : null;
    },
    async create(g) {
      db.guests.set(g.id, {
        id: g.id,
        event_id: g.eventId,
        name: g.name,
        phone: g.phone,
        source: g.source,
        possible_duplicate: g.possibleDuplicate,
        created_at: g.createdAt,
      });
    },
    async updateContact(id, contact) {
      const row = db.guests.get(id);
      if (row) db.guests.set(id, { ...row, name: contact.name, phone: contact.phone });
    },
  };
}
