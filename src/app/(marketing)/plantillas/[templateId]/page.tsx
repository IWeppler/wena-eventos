import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { withTemplate } from "@/app/template-selection";
import { initialInvitationConfig } from "@/modules/invitations";
import { findTemplate, InvitationRenderer, templates } from "@/modules/templates";
import { platformButton } from "@/shared/ui/platform-styles";
import { previewData } from "../preview-data";

export function generateStaticParams() {
  return Object.keys(templates).map((templateId) => ({ templateId }));
}

export async function generateMetadata({ params }: PageProps<"/plantillas/[templateId]">): Promise<Metadata> {
  const { templateId } = await params;
  const template = findTemplate(templateId);
  return { title: template ? `${template.name} | Plantillas de Wena` : "Plantillas | Wena Eventos" };
}

export default function TemplatePreviewPage({ params }: PageProps<"/plantillas/[templateId]">) {
  return <Suspense fallback={<main className="flex-1 bg-lila/35" aria-busy />}><Preview params={params} /></Suspense>;
}

async function Preview({ params }: Pick<PageProps<"/plantillas/[templateId]">, "params">) {
  const { templateId } = await params;
  const template = findTemplate(templateId);
  if (!template) notFound();
  const config = initialInvitationConfig(template.id);
  const itinerary = config.blocks.find((block) => block.type === "schedule");
  if (itinerary) {
    itinerary.props.items = [
      { time: "08:30", label: "Nos encontramos en la terminal" },
      { time: "11:00", label: "Llegada a las sierras" },
      { time: "13:00", label: "Almuerzo en el pueblo" },
    ];
  }

  return (
    <main className="flex-1 bg-lila/35">
      <header className="sticky top-0 z-10 border-b border-[#310e38]/10 bg-[#fff8f4]/95 px-4 py-4 backdrop-blur-md sm:px-7">
        <div className="mx-auto grid max-w-5xl grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[1fr_auto_1fr]">
          <Link href={template.occasion === "casual" ? "/plantillas#eventos-casuales" : "/plantillas"} className="text-sm font-semibold text-[#310e38] hover:text-violeta">← Plantillas</Link>
          <p className="col-start-1 row-start-2 text-sm font-semibold text-[#310e38] sm:col-start-2 sm:row-start-1">{template.name} · {template.premium ? "Plan Completo" : "Gratis"}</p>
          <Link href={withTemplate("/mis-eventos", template.id)} className={`${platformButton} col-start-2 row-span-2 row-start-1 justify-self-end text-sm sm:col-start-3 sm:row-span-1`}>Usar este diseño</Link>
          {template.premium && (
            <p className="col-span-2 text-sm text-tinta-suave sm:col-span-3 sm:text-center">
              Podés editar este diseño. Para publicarlo necesitás el plan Completo.{" "}
              <Link href="/plantillas/botanica" className="font-medium text-violeta-oscuro underline underline-offset-4">Ver un diseño gratis</Link>
            </p>
          )}
        </div>
      </header>
      <InvitationRenderer
        config={config}
        data={previewData(template.id)}
        preview
        eventPage
        rsvpSlot={
          <details className="rounded-2xl bg-(--inv-surface) p-5">
            <summary className="cursor-pointer font-semibold text-(--inv-accent)">Cómo se confirma la asistencia</summary>
            <p className="mt-3">En tu invitación publicada, cada persona puede indicar si va a asistir y dejar sus datos. Las respuestas aparecen en Mis eventos.</p>
          </details>
        }
      />
    </main>
  );
}
