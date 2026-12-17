import Link from "next/link";
import { withTemplate } from "@/app/template-selection";
import { findTemplate } from "@/modules/templates";
import { PlatformForm } from "@/shared/ui/platform-form";
import { platformInput } from "@/shared/ui/platform-styles";
import { AccountShell } from "./account-shell";
import { signIn, signUp } from "./actions";

export function AuthForm({ register = false, confirmationFailed = false, templateId }: {
  register?: boolean; confirmationFailed?: boolean; templateId?: unknown;
}) {
  const title = register ? "Creá tu cuenta" : "Ingresá a Wena";
  const template = findTemplate(templateId);
  return (
    <AccountShell templateId={template?.id}>
      <h1 className="mb-6 mt-5 font-display text-4xl font-semibold">{title}</h1>
      {template && <p className="mb-5 text-sm text-tinta-suave">Vas a crear tu invitación con <strong>{template.name}</strong>.</p>}
      {confirmationFailed && <p role="alert" className="mb-5 text-red-700">El enlace de confirmación venció o ya se usó. Intentá ingresar o registrarte de nuevo.</p>}
      <PlatformForm action={register ? signUp : signIn} label={register ? "Crear cuenta" : "Ingresar"}>
        {template && <input type="hidden" name="templateId" value={template.id} />}
        {register && (
          <label className="block text-sm font-medium">Nombre
            <input name="fullName" autoComplete="name" required maxLength={120} className={platformInput} />
          </label>
        )}
        <label className="block text-sm font-medium">Correo electrónico
          <input type="email" name="email" autoComplete="email" required maxLength={254} className={platformInput} />
        </label>
        <label className="block text-sm font-medium">Contraseña {register && <span className="font-normal text-tinta-suave">(mínimo 8 caracteres)</span>}
          <input type="password" name="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : undefined} maxLength={72} className={platformInput} />
        </label>
        {!register && <Link href="/recuperar" className="text-sm font-medium text-violeta underline underline-offset-4">¿Olvidaste la contraseña?</Link>}
      </PlatformForm>
      <p className="mt-6 text-sm text-tinta-suave">
        {register ? "¿Ya tenés cuenta?" : "¿Todavía no tenés cuenta?"}{" "}
        <Link href={withTemplate(register ? "/ingresar" : "/registro", template?.id)} className="font-medium text-violeta underline underline-offset-4">
          {register ? "Ingresá" : "Creá una"}
        </Link>
      </p>
    </AccountShell>
  );
}
