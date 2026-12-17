import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { signupTemplateCookie, signupTemplateCookiePath, withTemplate } from "@/app/template-selection";
import { createSupabaseClient } from "@/shared/supabase/server";

export async function GET(request: NextRequest) {
  const token_hash = request.nextUrl.searchParams.get("token_hash");
  if (token_hash && request.nextUrl.searchParams.get("type") === "email") {
    const supabase = await createSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.verifyOtp({ token_hash, type: "email" });
      if (!error) {
        const jar = await cookies();
        const selected = jar.get(signupTemplateCookie);
        if (selected) jar.set(signupTemplateCookie, "", { path: signupTemplateCookiePath, maxAge: 0 });
        redirect(withTemplate("/mis-eventos", selected?.value));
      }
    }
  }
  redirect("/ingresar?error=confirmacion");
}
