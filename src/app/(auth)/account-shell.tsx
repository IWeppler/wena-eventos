import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/shared/ui/wordmark";
import { findTemplate } from "@/modules/templates";
import { TemplateThumbnail } from "../(marketing)/plantillas/template-thumbnail";

export function AccountShell({ children, templateId }: { children: ReactNode; templateId?: string }) {
  const template = findTemplate(templateId);
  return (
    <main className="studio account">
      <section>
        <Link href="/" aria-label="Wena Eventos, inicio"><Wordmark className="text-4xl" /></Link>
        {children}
      </section>
      <aside className={template ? "account-design" : "account-photo"}>
        {template ? (
          <Link href={`/plantillas/${template.id}`} className="design-card">
            <TemplateThumbnail template={template} className="aspect-[5/6] rounded-xl" featured />
            <span className="block px-2 py-3 font-semibold">{template.name} · {template.premium ? "Plan Completo" : "Gratis"}</span>
          </Link>
        ) : (
          <Link href="/plantillas/noche">Paz y Bruno <span>Ver diseño Noche ↗</span></Link>
        )}
      </aside>
    </main>
  );
}
