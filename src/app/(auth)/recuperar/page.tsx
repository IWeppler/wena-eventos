import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "../account-shell";
import { RecoveryForm } from "./recovery-form";

export const metadata: Metadata = { title: "Recuperar contraseña | Wena Eventos", robots: { index: false, follow: false } };

export default function RecoveryPage() {
  return (
    <AccountShell>
      <RecoveryForm />
      <Link href="/ingresar" className="mt-6 inline-block text-sm font-medium text-violeta underline underline-offset-4">Volver a ingresar</Link>
    </AccountShell>
  );
}
