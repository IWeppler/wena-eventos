import type { CompanionsMode } from "@/modules/invitations";
import type { ClosedReason } from "../domain/rules";

export type RsvpFormSettings = {
  companions: CompanionsMode;
  maxCompanions: number;
  deadline: string | null;
  allowSongSuggestion?: boolean;
};

export type RsvpPayload = {
  slug: string;
  clientToken: string;
  editToken?: string;
  name: string;
  phone?: string;
  attending: boolean;
  companionsCount: number;
  companionsNames: string[];
  dietaryNotes?: string;
  songSuggestion?: string;
  website?: string;
};

export type SaveRsvpResult =
  | { ok: true; editPath: string; attending: boolean }
  | { ok: false; message: string; field?: string };

/** Server Action que guarda la respuesta. La define src/app y se pasa a las islas. */
export type SaveRsvp = (payload: RsvpPayload) => Promise<SaveRsvpResult>;

export type IslandAvailability = { open: true } | { open: false; reason: ClosedReason };
