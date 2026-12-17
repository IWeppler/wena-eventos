"use server";

import { redirect, RedirectType } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { signupTemplateCookie, signupTemplateCookiePath, withTemplate } from "@/app/template-selection";
import { findTemplate } from "@/modules/templates";
import { createSupabaseClient } from "@/shared/supabase/server";
import type { FormState } from "@/shared/ui/platform-form";

const Credentials = z.object({ email: z.email().max(254), password: z.string().min(1).max(72) });
const Registration = Credentials.extend({ fullName: z.string().trim().min(1).max(120), password: z.string().min(8).max(72) });

export async function signIn(_state: FormState, form: FormData): Promise<FormState> {
  const credentials = Credentials.safeParse({ email: String(form.get("email") ?? "").trim(), password: form.get("password") });
  if (!credentials.success) return { message: "Revisá el correo y la contraseña." };
  const supabase = await createSupabaseClient();
  if (!supabase) return { message: "El inicio de sesión todavía no está configurado." };

  const { error } = await supabase.auth.signInWithPassword(credentials.data);
  if (error?.code === "email_not_confirmed") return { message: "Confirmá tu correo antes de iniciar sesión." };
  if (error) return { message: "No pudimos iniciar sesión. Revisá tus datos y volvé a intentar." };
  revalidatePath("/mis-eventos");
  redirect(withTemplate("/mis-eventos", form.get("templateId")), RedirectType.replace);
}

export async function signUp(_state: FormState, form: FormData): Promise<FormState> {
  const input = Registration.safeParse({
    fullName: form.get("fullName"), email: String(form.get("email") ?? "").trim(), password: form.get("password"),
  });
  if (!input.success) return { message: "Revisá tus datos. La contraseña debe tener al menos 8 caracteres." };
  const supabase = await createSupabaseClient();
  if (!supabase) return { message: "El registro todavía no está configurado." };

  const { email, password, fullName } = input.data;
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  if (error) return { message: "No pudimos completar el registro. Revisá los datos o intentá de nuevo en unos minutos." };
  const selected = findTemplate(form.get("templateId"));
  if (data.session) {
    revalidatePath("/mis-eventos");
    redirect(withTemplate("/mis-eventos", selected?.id), RedirectType.replace);
  }

  const jar = await cookies();
  jar.set(signupTemplateCookie, selected?.id ?? "", {
    path: signupTemplateCookiePath, httpOnly: true, sameSite: "lax",
    secure: process.env.NODE_ENV === "production", maxAge: selected ? 86_400 : 0,
  });
  return { success: true, message: "Revisá tu correo y abrí el enlace para confirmar tu cuenta." };
}

export async function signOut() {
  const supabase = await createSupabaseClient();
  const result = await supabase?.auth.signOut({ scope: "local" });
  if (result?.error) redirect("/mis-eventos?error=salir");
  redirect("/ingresar");
}
