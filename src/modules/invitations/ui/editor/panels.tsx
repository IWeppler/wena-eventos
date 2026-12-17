"use client";

import {
  BLOCK_TYPES,
  blockCatalog,
  blockFields,
  InvitationCover,
  resolveTheme,
  templates,
  type Block,
  type BlockProps,
  type BlockType,
} from "@/modules/templates";
import { Segmented, Stepper, Switch, TextField } from "@/shared/ui/form-controls";
import { DateField } from "@/shared/ui/shadcn/date-field";
import { Input } from "@/shared/ui/shadcn/input";
import type { CompanionsMode } from "../../domain/public-invitation";
import { joinLocal, splitLocal } from "../../domain/draft";
import {
  addBlock,
  moveBlock,
  setBlockProp,
  setEvent,
  setInvitation,
  setRsvp,
  setTheme,
  toggleBlock,
  type EditorDoc,
} from "./editor-store";

export type Apply = (key: string, recipe: (doc: EditorDoc) => EditorDoc) => void;
export type ErrorFor = (path: string) => string | null;

type PanelProps = { doc: EditorDoc; apply: Apply; errorFor: ErrorFor };

const hostsPlaceholder: Record<string, string> = {
  quince: "Sofía",
  cumpleanos: "Caro",
  casamiento: "Juli y Fran",
  otro: "Nombre",
};

// ---------- Datos ----------

export function DetailsPanel({ doc, apply, errorFor, eventType }: PanelProps & { eventType: string }) {
  return (
    <div className="space-y-5">
      <HostsFields doc={doc} apply={apply} errorFor={errorFor} eventType={eventType} />
      <TextField
        label="Nombre de esta invitación"
        hint="Lo ven los invitados al confirmar. Por ejemplo: Cena o Trasnoche."
        value={doc.details.invitation.name}
        max={40}
        error={errorFor("details.invitation.name")}
        onChange={(name) => apply("details.name", setInvitation({ name }))}
      />
      <DateTimeFields doc={doc} apply={apply} errorFor={errorFor} />
      <VenueFields doc={doc} apply={apply} errorFor={errorFor} />
    </div>
  );
}

function HostsFields({ doc, apply, errorFor, eventType }: PanelProps & { eventType: string }) {
  return (
    <>
      <TextField
        label={eventType === "otro" ? "¿Quién organiza el evento?" : "¿De quién es la fiesta?"}
        placeholder={hostsPlaceholder[eventType] ?? "Nombre"}
        value={doc.details.event.hosts}
        max={60}
        error={errorFor("details.event.hosts")}
        onChange={(hosts) => apply("details.hosts", setEvent({ hosts }))}
      />
      <TextField
        label="Título del evento"
        hint="Aparece al compartir el enlace por WhatsApp."
        placeholder={eventType === "otro" ? "Asado del domingo" : eventType === "casamiento" ? "Nos casamos" : "Mis 15"}
        value={doc.details.event.title}
        max={60}
        error={errorFor("details.event.title")}
        onChange={(title) => apply("details.title", setEvent({ title }))}
      />
    </>
  );
}

function DateTimeFields({ doc, apply, errorFor }: PanelProps) {
  const { date, time } = splitLocal(doc.details.invitation.startsAt);
  const update = (d: string, t: string) => {
    if (d && t) apply("details.startsAt", setInvitation({ startsAt: joinLocal(d, t) }));
  };
  return (
    <div className="grid grid-cols-[1.4fr_1fr] gap-3">
      <DateField label="Fecha" value={date} onChange={(d) => update(d, time)} error={errorFor("details.invitation.startsAt")} />
      <TextField label="Hora" type="time" value={time} onChange={(t) => update(date, t)} />
    </div>
  );
}

function VenueFields({ doc, apply, errorFor }: PanelProps) {
  const inv = doc.details.invitation;
  const nullable = (v: string) => (v === "" ? null : v);
  return (
    <>
      <TextField
        label="Lugar"
        placeholder="Salón Los Aromos"
        value={inv.venueName ?? ""}
        max={80}
        error={errorFor("details.invitation.venueName")}
        onChange={(v) => apply("details.venueName", setInvitation({ venueName: nullable(v) }))}
      />
      <TextField
        label="Dirección"
        placeholder="Ruta 95 km 3, Tostado"
        value={inv.venueAddress ?? ""}
        max={160}
        error={errorFor("details.invitation.venueAddress")}
        onChange={(v) => apply("details.venueAddress", setInvitation({ venueAddress: nullable(v) }))}
      />
      <TextField
        label="Enlace de Google Maps (opcional)"
        hint="Si no lo ponés, el botón Cómo llegar busca la dirección."
        type="url"
        inputMode="url"
        value={inv.mapsUrl ?? ""}
        error={errorFor("details.invitation.mapsUrl")}
        onChange={(v) => apply("details.mapsUrl", setInvitation({ mapsUrl: nullable(v.trim()) }))}
      />
    </>
  );
}

function RsvpSettings({ doc, apply, errorFor }: PanelProps) {
  const rsvp = doc.details.invitation.rsvp;
  const deadlineDate = rsvp.deadline ? splitLocal(rsvp.deadline).date : "";
  return (
    <div className="space-y-5">
      <Switch
        label="Recibir confirmaciones"
        description="Si lo apagás, la invitación avisa que las confirmaciones están cerradas."
        checked={rsvp.open}
        onChange={(open) => apply("rsvp.open", setRsvp({ open }))}
      />
      <div>
        <DateField
          label="Fecha límite para confirmar (opcional)"
          value={deadlineDate}
          error={errorFor("details.invitation.rsvp.deadline")}
          onChange={(d) => apply("rsvp.deadline", setRsvp({ deadline: d ? joinLocal(d, "23:59") : null }))}
        />
        {rsvp.deadline && (
          <button type="button" className="mt-1.5 text-sm font-medium text-violeta" onClick={() => apply("rsvp.deadline", setRsvp({ deadline: null }))}>
            Quitar fecha límite
          </button>
        )}
      </div>
      <Segmented<CompanionsMode>
        label="¿Pueden ir con acompañantes?"
        value={rsvp.companions}
        options={[
          { value: "no", label: "No" },
          { value: "cantidad", label: "Solo cantidad" },
          { value: "nombres", label: "Con nombres" },
        ]}
        onChange={(companions) =>
          apply("rsvp.companions", setRsvp({ companions, maxCompanions: companions === "no" ? 0 : Math.max(1, rsvp.maxCompanions) }))
        }
      />
      {rsvp.companions !== "no" && (
        <Stepper
          label="Máximo por invitado"
          value={rsvp.maxCompanions}
          min={1}
          max={10}
          error={errorFor("details.invitation.rsvp.maxCompanions")}
          onChange={(maxCompanions) => apply("rsvp.max", setRsvp({ maxCompanions }))}
        />
      )}
    </div>
  );
}

// ---------- Diseño ----------

export function DesignPanel({ doc, apply }: Omit<PanelProps, "errorFor">) {
  const { template } = resolveTheme(doc.config);
  const title = doc.details.event.hosts || doc.details.event.title || "Tu invitación";
  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="text-sm font-medium">Plantillas</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {Object.values(templates).map((entry) => {
            const selected = template.id === entry.id;
            const { fonts, style } = resolveTheme(selected ? doc.config : {
              templateId: entry.id, paletteId: entry.defaultPaletteId, fontPairId: entry.defaultFontPairId,
            });
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  if (!selected) apply(`theme.template.${entry.id}`, setTheme({
                    templateId: entry.id, paletteId: entry.defaultPaletteId, fontPairId: entry.defaultFontPairId,
                  }));
                }}
                className={`min-w-0 rounded-xl border-2 p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-violeta ${
                  selected ? "border-violeta" : "border-lila-borde/70 hover:border-violeta/50"
                }`}
              >
                <span aria-hidden className={`inv inv-template-preview block aspect-[5/6] overflow-hidden rounded-lg ${fonts.className}`} style={style}>
                  <InvitationCover layout={entry.id} artwork={entry.artwork} title={title} startsAt={doc.details.invitation.startsAt} thumbnail />
                </span>
                <span className="block px-1 pt-2 text-sm font-medium">{entry.name}</span>
                <span className="block px-1 pb-1 text-xs text-tinta-suave">{entry.premium ? "Plan Completo" : "Gratis"}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium">Colores</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {Object.entries(template.palettes).map(([id, p]) => {
            const selected = doc.config.paletteId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => apply("theme.palette", setTheme({ paletteId: id }))}
                className={`rounded-2xl border-2 p-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-violeta ${
                  selected ? "border-violeta" : "border-transparent hover:border-lila-borde"
                }`}
              >
                <span className="flex h-14 items-end justify-end rounded-xl p-2" style={{ background: p.bg }}>
                  <span className="size-5 rounded-full" style={{ background: p.accent }} />
                </span>
                <span className="mt-1.5 block">{p.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium">Tipografía</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {Object.entries(template.fontPairs).map(([id, f]) => {
            const selected = doc.config.fontPairId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => apply("theme.font", setTheme({ fontPairId: id }))}
                className={`rounded-2xl border-2 bg-lila/50 p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-violeta ${f.className} ${
                  selected ? "border-violeta" : "border-transparent hover:border-lila-borde"
                }`}
              >
                <span className="block text-3xl" style={{ fontFamily: f.display }}>
                  Aa
                </span>
                <span className="text-sm font-medium">{f.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

// ---------- Secciones ----------

export function SectionsPanel({ doc, apply, onEdit, newId }: Omit<PanelProps, "errorFor"> & { onEdit: (blockId: string) => void; newId: () => string }) {
  const blocks = doc.config.blocks;
  const present = new Set(blocks.map((b) => b.type));
  const missing = BLOCK_TYPES.filter((t) => !present.has(t));
  const iconButton =
    "grid size-9 place-items-center rounded-full text-tinta-suave hover:bg-lila disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-violeta";

  return (
    <div>
      <p className="text-sm text-tinta-suave">Activá, ordená o editá cada sección. También podés tocarla en la vista previa.</p>
      <ul className="mt-4 divide-y divide-lila-borde rounded-2xl border border-lila-borde">
        {blocks.map((b, i) => {
          const isCover = b.type === "cover";
          return (
            <li key={b.id} className="flex items-center gap-1 py-1.5 pr-2 pl-4">
              <button
                type="button"
                onClick={() => onEdit(b.id)}
                className={`flex-1 truncate py-2 text-left font-medium hover:text-violeta ${b.enabled ? "" : "text-tinta-suave line-through decoration-tinta-suave/40"}`}
              >
                {blockCatalog[b.type].label}
              </button>
              {!isCover && (
                <>
                  <button type="button" className={iconButton} aria-label={`Subir ${blockCatalog[b.type].label}`} disabled={i <= 1} onClick={() => apply(`move.${b.id}`, moveBlock(b.id, -1))}>
                    ↑
                  </button>
                  <button type="button" className={iconButton} aria-label={`Bajar ${blockCatalog[b.type].label}`} disabled={i === blocks.length - 1} onClick={() => apply(`move.${b.id}`, moveBlock(b.id, 1))}>
                    ↓
                  </button>
                  <span className="ml-1">
                    <Switch hideLabel label={`Mostrar ${blockCatalog[b.type].label}`} checked={b.enabled} onChange={(on) => apply(`toggle.${b.id}`, toggleBlock(b.id, on))} />
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {missing.length > 0 && (
        <div className="mt-6">
          <p className="text-sm font-medium">Agregar secciones</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {missing.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  const id = newId();
                  apply(`add.${id}`, addBlock(type, id));
                  onEdit(id);
                }}
                className="rounded-full border border-lila-borde px-3.5 py-1.5 text-sm font-medium hover:border-violeta active:scale-[0.97]"
              >
                + {blockCatalog[type].label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Un bloque ----------

export function BlockPanel({ doc, apply, errorFor, block, index, eventType }: PanelProps & { block: Block; index: number; eventType: string }) {
  const propsPath = `config.blocks.${index}.props`;
  const props = block.props as Record<string, unknown>;

  return (
    <div className="space-y-5">
      {block.type === "cover" && <HostsFields doc={doc} apply={apply} errorFor={errorFor} eventType={eventType} />}
      {(block.type === "countdown" || block.type === "location") && <DateTimeFields doc={doc} apply={apply} errorFor={errorFor} />}
      {block.type === "location" && <VenueFields doc={doc} apply={apply} errorFor={errorFor} />}
      {block.type === "rsvp" && <RsvpSettings doc={doc} apply={apply} errorFor={errorFor} />}

      {blockFields[block.type].map((f) => (
        <TextField
          key={f.key}
          label={f.label}
          placeholder={f.placeholder}
          hint={f.hint}
          max={f.max}
          multiline={f.kind === "textarea"}
          inputMode={f.inputMode}
          value={typeof props[f.key] === "string" ? (props[f.key] as string) : ""}
          error={errorFor(`${propsPath}.${f.key}`)}
          onChange={(v) => apply(`${block.id}.${f.key}`, setBlockProp(block.id, f.key, v))}
        />
      ))}

      {block.type === "schedule" && (
        <ScheduleEditor
          items={(block.props as BlockProps<"schedule">).items}
          errorFor={(i, key) => errorFor(`${propsPath}.items.${i}.${key}`)}
          onChange={(items, key) => apply(`${block.id}.items.${key}`, setBlockProp(block.id, "items", items))}
        />
      )}

      {block.type !== "cover" && (
        <button
          type="button"
          onClick={() => apply(`toggle.${block.id}`, toggleBlock(block.id))}
          className="w-full rounded-xl border border-lila-borde py-2.5 text-sm font-medium text-tinta-suave hover:border-violeta hover:text-tinta"
        >
          {block.enabled ? "Ocultar esta sección" : "Mostrar esta sección"}
        </button>
      )}
    </div>
  );
}

type ScheduleItem = BlockProps<"schedule">["items"][number];

function ScheduleEditor({
  items,
  onChange,
  errorFor,
}: {
  items: ScheduleItem[];
  onChange: (items: ScheduleItem[], key: string) => void;
  errorFor: (index: number, key: "time" | "label") => string | null;
}) {
  const update = (i: number, patch: Partial<ScheduleItem>) =>
    onChange(
      items.map((it, j) => (j === i ? { ...it, ...patch } : it)),
      `${i}`,
    );
  return (
    <fieldset>
      <legend className="text-sm font-medium">Horarios</legend>
      <ul className="mt-1.5 space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-2">
            <Input
              type="time"
              aria-label={`Hora ${i + 1}`}
              value={it.time}
              onChange={(e) => update(i, { time: e.target.value })}
              aria-invalid={errorFor(i, "time") ? true : undefined}
              className="mt-0 w-28"
            />
            <div className="flex-1">
              <input
                aria-label={`Qué pasa a las ${it.time || "esa hora"}`}
                value={it.label}
                maxLength={60}
                placeholder="Recepción"
                onChange={(e) => update(i, { label: e.target.value })}
                aria-invalid={errorFor(i, "label") ? true : undefined}
                className="w-full rounded-xl border border-lila-borde px-3 py-2.5 focus:border-violeta focus:ring-4 focus:ring-violeta/15 focus:outline-none aria-invalid:border-red-600"
              />
              {(errorFor(i, "label") || errorFor(i, "time")) && (
                <p className="mt-1 text-sm text-red-700">{errorFor(i, "time") ?? errorFor(i, "label")}</p>
              )}
            </div>
            <button
              type="button"
              aria-label={`Quitar ${it.label || "horario"}`}
              onClick={() => onChange(items.filter((_, j) => j !== i), "remove")}
              className="grid size-10 shrink-0 place-items-center rounded-full text-xl text-tinta-suave hover:bg-lila"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {items.length < 12 && (
        <button
          type="button"
          onClick={() => onChange([...items, { time: items.at(-1)?.time ?? "21:00", label: "" }], "add")}
          className="mt-2 text-sm font-medium text-violeta"
        >
          + Agregar horario
        </button>
      )}
    </fieldset>
  );
}

export function blockTypeLabel(type: BlockType) {
  return blockCatalog[type].label;
}
