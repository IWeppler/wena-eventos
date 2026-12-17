import Link from "next/link";
import { Wordmark } from "@/shared/ui/wordmark";

export default function InvitationNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-lila px-6 text-center">
      <h1 className="font-display text-4xl font-semibold">Invitación no encontrada</h1>
      <p className="max-w-sm text-tinta-suave">
        Revisá que el enlace esté completo. Si te lo mandaron por WhatsApp, probá abrirlo de nuevo desde el mensaje.
      </p>
      <Link href="/" className="mt-6" aria-label="Wena Eventos">
        <Wordmark className="text-3xl" />
      </Link>
    </main>
  );
}
