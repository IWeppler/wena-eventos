import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { templates } from "@/modules/templates";
import { Wordmark } from "@/shared/ui/wordmark";
import { TemplateThumbnail } from "./template-thumbnail";
import { Catalog } from "./catalog";

export const metadata: Metadata = { title: "Plantillas de invitación | Wena Eventos" };

export default function TemplatesPage() {
  const designs = Object.values(templates).map((entry) => ({
    id: entry.id,
    premium: Boolean(entry.premium),
    casual: entry.occasion === "casual",
    card: (
      <Link href={`/plantillas/${entry.id}`} className="design-card">
        <TemplateThumbnail template={entry} className="aspect-[5/6] rounded-xl" />
        <div className="flex items-center justify-between gap-1 px-1 pt-3">
          {entry.occasion === "casual"
            ? <h3 className="text-lg font-bold tracking-tight sm:text-2xl">{entry.name}</h3>
            : <h2 className="text-lg font-bold tracking-tight sm:text-2xl">{entry.name}</h2>}
          <ArrowUpRight size={18} aria-hidden />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1 pt-1">
          <span className="text-sm text-tinta-suave">{entry.premium ? "Plan Completo" : "Gratis"}</span>
          <span className="flex -space-x-1" aria-hidden>
            {Object.entries(entry.palettes).map(([id, palette]) => (
              <span key={id} className="size-4 rounded-full border border-white" style={{ backgroundColor: palette.accent }} />
            ))}
          </span>
        </div>
      </Link>
    ),
  }));

  return (
    <main className="studio flex-1">
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-10">
        <header className="flex items-center justify-between py-6">
          <Link href="/" aria-label="Wena Eventos, inicio"><Wordmark className="text-4xl" /></Link>
          <Link href="/mis-eventos" className="studio-link">Mis eventos</Link>
        </header>
        <div className="catalog-banner">
          <h1>Elegí tu estilo</h1>
          <p>Probá un diseño y hacelo tuyo con tus colores, textos y horarios.</p>
        </div>
        <Catalog designs={designs} />
      </div>
    </main>
  );
}
