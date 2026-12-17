import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export default function SignUpPage({ searchParams }: PageProps<"/registro">) {
  return <Suspense fallback={<main className="flex-1 bg-lila/50" aria-busy />}><SignUp searchParams={searchParams} /></Suspense>;
}

async function SignUp({ searchParams }: Pick<PageProps<"/registro">, "searchParams">) {
  const { plantilla } = await searchParams;
  return <AuthForm register templateId={plantilla} />;
}
