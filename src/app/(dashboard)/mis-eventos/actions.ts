"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { withTemplate } from "@/app/template-selection";
import { getOrganizerSession } from "@/modules/identity";
import { initialInvitationConfig, joinLocal, mainDateFor } from "@/modules/invitations";
import type { FormState } from "@/shared/ui/platform-form";

const EventInput = z.object({
  title: z.string().trim().min(1).max(60),
  type: z.enum(["quince", "cumpleanos", "casamiento", "otro"]),
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  requestId: z.uuid(),
  templateId: z.string().optional(),
});

export async function createEvent(_state: FormState, form: FormData): Promise<FormState> {
  const session = await getOrganizerSession();
  if (!session) redirect(withTemplate("/ingresar", form.get("templateId")));

  const parsed = EventInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Revisá el título, la fecha y la hora del evento." };

  const { title, type, date, time, requestId, templateId } = parsed.data;
  const startsAt = joinLocal(date, time);
  const config = initialInvitationConfig(templateId);
  const slug = `evento-${requestId.toLowerCase()}`;
  const { data: invitationId, error } = await session.supabase.rpc("create_event_with_draft", {
    p_type: type,
    p_title: title,
    p_main_date: mainDateFor(startsAt),
    p_starts_at: startsAt,
    p_slug: slug,
    p_template_id: config.templateId,
    p_config: config,
  });
  if (invitationId && !error) redirect(`/editor/${invitationId}`);
  if (error?.code === "23505") {
    // La misma solicitud pudo guardarse antes de que llegara la respuesta al navegador.
    const { data: existing } = await session.supabase.from("invitations")
      .select("id").eq("slug", slug).maybeSingle();
    if (existing) redirect(`/editor/${existing.id}`);
  }
  return { message: "No pudimos crear el evento. Volvé a intentar en un momento." };
}
