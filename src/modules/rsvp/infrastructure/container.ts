import type { SupabaseClient } from "@supabase/supabase-js";
import { createMemoryGuestDirectory } from "@/modules/guests";
import { createMemoryInvitationReader, createSupabaseInvitationReader, isExampleInvitation } from "@/modules/invitations";
import { logDomainEvents } from "@/shared/lib/domain-events";
import { createMemoryDb, memoryDb } from "@/shared/lib/memory-db";
import type { RsvpDeps } from "../application/ports";
import { createHmacEditTokens, editTokenSecret } from "./hmac-edit-tokens";
import { createMemoryRsvpRepository } from "./memory-rsvp-repository";
import { createSupabaseGuestReader, createSupabaseRsvpRepository } from "./supabase-rsvp";

export function rsvpDeps(slug: string, service: SupabaseClient | null): RsvpDeps {
  const example = isExampleInvitation(slug);
  const db = example ? memoryDb() : createMemoryDb();
  const supabase = example ? null : service;
  return {
    invitations: supabase ? createSupabaseInvitationReader(supabase) : createMemoryInvitationReader(db),
    responses: supabase ? createSupabaseRsvpRepository(supabase) : createMemoryRsvpRepository(db),
    guests: supabase ? createSupabaseGuestReader(supabase) : createMemoryGuestDirectory(db),
    tokens: createHmacEditTokens(editTokenSecret()),
    events: logDomainEvents,
    now: () => new Date(),
    newId: () => crypto.randomUUID(),
  };
}
