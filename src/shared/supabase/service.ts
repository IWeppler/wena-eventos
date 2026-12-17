import "server-only";
import { createClient } from "@supabase/supabase-js";

export function missingPublicationSettings() {
  const settings = [
    ["NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL],
    ["SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY],
    ["RSVP_EDIT_SECRET", process.env.RSVP_EDIT_SECRET],
  ] as const;
  return settings.filter(([, value]) => !value?.trim()).map(([name]) => name);
}

export function publishedInvitationsEnabled() {
  return missingPublicationSettings().length === 0;
}

export function supabaseServiceClient() {
  if (!publishedInvitationsEnabled()) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
