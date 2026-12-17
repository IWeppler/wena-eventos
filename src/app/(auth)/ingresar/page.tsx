import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export default function SignInPage({ searchParams }: PageProps<"/ingresar">) {
  return <Suspense fallback={<main className="flex-1 bg-lila/50" aria-busy />}><SignIn searchParams={searchParams} /></Suspense>;
}

async function SignIn({ searchParams }: Pick<PageProps<"/ingresar">, "searchParams">) {
  const { error, plantilla } = await searchParams;
  return <AuthForm confirmationFailed={error === "confirmacion"} templateId={plantilla} />;
}
