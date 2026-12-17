import { findTemplate } from "@/modules/templates";

export const signupTemplateCookie = "wena_signup_template";
export const signupTemplateCookiePath = "/auth/confirm";

export function withTemplate(path: "/mis-eventos" | "/ingresar" | "/registro", value: unknown): string {
  const template = findTemplate(value);
  return template ? `${path}?plantilla=${encodeURIComponent(template.id)}` : path;
}
