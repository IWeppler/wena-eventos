/**
 * API pública del módulo `identity`: lo único que otros módulos y `src/app` pueden importar.
 * Usuarios, sesión y roles (organizaciones en la etapa Business).
 *
 * Capas: ui → application → domain. `domain` no importa React, Next ni Supabase.
 */
import { cache } from "react";
import { createSupabaseClient } from "@/shared/supabase/server";

export const getOrganizerSession = cache(async () => {
  const supabase = await createSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) return null;
  return { supabase, userId: data.claims.sub };
});
