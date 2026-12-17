"use client";

import Link from "next/link";
import { useState } from "react";
import { templates } from "@/modules/templates";
import { TemplateThumbnail } from "../../(marketing)/plantillas/template-thumbnail";
import { PlatformForm } from "@/shared/ui/platform-form";
import { platformInput } from "@/shared/ui/platform-styles";
import { DateField } from "@/shared/ui/shadcn/date-field";
import { Input } from "@/shared/ui/shadcn/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/shadcn/select";
import { createEvent } from "./actions";

export function EventForm({ initialId, requestId }: { initialId?: string; requestId: string }) {
  const [templateId, setTemplateId] = useState(initialId ?? "moderna");
  const selectedTemplate = initialId ? templates[templateId] : undefined;
  const titlePlaceholder = selectedTemplate?.id === "escapada"
    ? "Ej. Finde en las sierras"
    : selectedTemplate?.occasion === "casual" ? "Ej. Asado del domingo" : undefined;
  const form = (
    <section id="nuevo-evento" className="studio-paper scroll-mt-6 p-5 sm:p-7">
      {selectedTemplate ? (
        <>
          <h1 className="font-display text-3xl font-semibold">Personalizá tu invitación</h1>
          <p className="mb-5 mt-2 text-sm text-tinta-suave">
            Elegiste <strong>{selectedTemplate.name}</strong>. Completá los datos de tu evento para abrir el editor.
          </p>
        </>
      ) : <h2 className="mb-4 font-display text-3xl font-semibold">Nuevo evento</h2>}
      <PlatformForm action={createEvent} label={selectedTemplate ? "Crear borrador" : "Crear evento"}>
        <input type="hidden" name="requestId" value={requestId} />
        <label className="text-sm font-medium">Nombre del evento
          <input name="title" className={platformInput} placeholder={titlePlaceholder} maxLength={60} required />
        </label>
        <div>
          <label htmlFor="new-event-type" className="text-sm font-medium">Tipo de evento</label>
          <Select name="type" defaultValue="otro" required>
            <SelectTrigger id="new-event-type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="otro">Casual u otro</SelectItem>
              <SelectItem value="quince">Quince años</SelectItem>
              <SelectItem value="cumpleanos">Cumpleaños</SelectItem>
              <SelectItem value="casamiento">Casamiento</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="new-event-template" className="text-sm font-medium">Plantilla</label>
            <Link href="/plantillas" className="text-sm font-medium text-violeta underline underline-offset-4">Ver galería</Link>
          </div>
          <Select name="templateId" value={templateId} onValueChange={setTemplateId} required>
            <SelectTrigger id="new-event-template"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.values(templates).map((template) => (
                <SelectItem key={template.id} value={template.id}>{template.name}{template.premium ? " (Plan Completo)" : ""}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DateField name="date" label="Fecha" required />
          <label className="min-w-0 text-sm font-medium">Hora argentina
            <Input name="time" type="time" required />
          </label>
        </div>
      </PlatformForm>
    </section>
  );
  if (!selectedTemplate) return form;

  return (
    <div className="grid items-center gap-6 lg:grid-cols-2">
      <div className="account-design grid rounded-[2rem] max-lg:hidden">
        <Link href={`/plantillas/${templateId}`} className="design-card" aria-label={`Ver ${selectedTemplate.name}`}>
          <TemplateThumbnail template={selectedTemplate} className="aspect-[5/6] rounded-xl" featured />
        </Link>
      </div>
      {form}
    </div>
  );
}
