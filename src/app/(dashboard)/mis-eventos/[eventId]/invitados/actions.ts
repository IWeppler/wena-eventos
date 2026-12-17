"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizePhone } from "@/modules/guests";
import { getOrganizerSession } from "@/modules/identity";
import type { FormState } from "@/shared/ui/platform-form";

const guestInput = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30),
});

export async function saveGuest(eventId: string, guestId: string | null, _state: FormState, form: FormData): Promise<FormState> {
  if (!z.uuid().safeParse(eventId).success || (guestId !== null && !z.uuid().safeParse(guestId).success)) {
    return { message: "No encontramos el invitado o el evento." };
  }
  const session = await getOrganizerSession();
  if (!session) return { message: "Volvé a ingresar a Wena para guardar el invitado." };

  const input = guestInput.safeParse({ name: form.get("name"), phone: form.get("phone") });
  if (!input.success) return { message: "Ingresá un nombre de hasta 80 caracteres y revisá el teléfono." };
  const phone = normalizePhone(input.data.phone);
  if (input.data.phone && !phone) return { message: "Ingresá un teléfono con código de área." };

  const guests = session.supabase.from("guests");
  const values = { name: input.data.name, phone };
  const query = guestId
    ? guests.update(values).eq("id", guestId).eq("event_id", eventId)
    : guests.insert({ ...values, event_id: eventId, source: "manual" });
  const { data, error } = await query.select("id").maybeSingle();
  if (error || !data) return { message: "No pudimos guardar el invitado. Volvé a intentarlo." };

  revalidatePath(`/mis-eventos/${eventId}/invitados`);
  return { message: guestId ? "Cambios guardados." : "Invitado agregado.", success: true };
}
