import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { Block, InvitationConfig } from "../domain/config";
import { blockCatalog } from "../domain/blocks";
import { CopyButton } from "@/shared/ui/copy-button";
import { invPrimaryButton as primaryButton, invSecondaryButton as secondaryButton } from "@/shared/ui/invitation-buttons";
import { Countdown } from "./countdown";
import { formatDay, formatTime, googleCalendarUrl, mapsUrl, whatsappUrl } from "./format";
import { resolveTheme, type TemplateDefinition } from "./registry";
import { InvitationCover } from "./invitation-cover";

/** Datos del evento y la invitación que los bloques leen al dibujarse (no viven en la configuración). */
export type InvitationRenderData = {
  eventType: "quince" | "cumpleanos" | "casamiento" | "otro";
  title: string;
  hosts: string | null;
  invitationName: string;
  startsAt: string;
  venueName: string | null;
  venueAddress: string | null;
  mapsUrl: string | null;
  /** Ruta del archivo .ics, si existe. */
  icsPath?: string;
};

type RendererProps = {
  data: InvitationRenderData;
  config: InvitationConfig;
  /** Lo que se dibuja dentro del bloque RSVP (isla de cliente del módulo rsvp). */
  rsvpSlot?: ReactNode;
  /** Aviso arriba de todo (por ejemplo, evento cancelado). */
  notice?: ReactNode;
  /** Marca "Hecho con Wena" del plan gratis. */
  brandMark?: boolean;
  /** La galería usa datos ilustrativos y omite las acciones para invitados. */
  preview?: boolean;
  eventPage?: boolean;
  /** Solo en el editor: envuelve cada bloque (para seleccionarlo al tocarlo). */
  wrapBlock?: (block: Block, node: ReactNode) => ReactNode;
};

/**
 * Dibuja una invitación completa. Es el mismo componente para la página pública,
 * la previsualización del editor y (más adelante) la imagen para WhatsApp.
 */
export function InvitationRenderer({ data, config, rsvpSlot, notice, brandMark, preview = false, eventPage, wrapBlock }: RendererProps) {
  const { fonts, style, template } = resolveTheme(config);
  const blocks = config.blocks.filter((b) => b.enabled);
  const split = eventPage && blocks[0]?.type === "cover" && blocks.some((block) =>
    block.type !== "cover" && (block.type !== "rsvp" || rsvpSlot) && (block.type !== "schedule" || block.props.items.length > 0)
  );

  return (
    <div className={`inv min-h-svh ${fonts.className}`} style={style}>
      {notice}
      <div className={split ? "event-layout" : "mx-auto max-w-[480px] px-6 pb-36"}>
        {split && (
          <div className="event-poster">
            <BlockView block={blocks[0]} data={data} template={template} preview={preview} />
          </div>
        )}
        <div className={split ? "event-details" : undefined}>
          {(split ? blocks.slice(1) : blocks).map((block) => {
            const node = <BlockView block={block} data={data} rsvpSlot={rsvpSlot} template={template} preview={preview} />;
            return <Fragment key={block.id}>{wrapBlock ? wrapBlock(block, node) : node}</Fragment>;
          })}
          {brandMark && (
            <footer className="pt-16 text-center text-sm text-(--inv-muted)">
              <Link href="/" className="underline-offset-4 hover:underline">
                Hecho con Wena
              </Link>
            </footer>
          )}
        </div>
      </div>
    </div>
  );
}

function BlockView({ block, data, rsvpSlot, template, preview }: { block: Block; data: InvitationRenderData; rsvpSlot?: ReactNode; template: TemplateDefinition; preview: boolean }) {
  switch (block.type) {
    case "cover":
      return (
        <InvitationCover layout={template.id} artwork={template.artwork} title={template.occasion === "casual" ? data.title : data.hosts ?? data.title}
          startsAt={data.startsAt} kicker={block.props.kicker} message={block.props.message} />
      );

    case "countdown":
      return (
        <Section title={block.props.title ?? "Falta poco"}>
          <Countdown target={data.startsAt} />
        </Section>
      );

    case "location": {
      const maps = mapsUrl({ mapsUrl: data.mapsUrl, name: data.venueName, address: data.venueAddress });
      const location = [data.venueName, data.venueAddress].filter(Boolean).join(", ") || null;
      return (
        <Section title={block.props.title ?? "Dónde"}>
          {data.venueName && <p className="text-xl font-semibold">{data.venueName}</p>}
          {data.venueAddress && <p className="mt-1 text-(--inv-muted)">{data.venueAddress}</p>}
          <p className="mt-1 text-(--inv-muted)">
            {formatDay(data.startsAt)}, {formatTime(data.startsAt)} h
          </p>
          {block.props.note && <p className="mt-4 text-pretty">{block.props.note}</p>}
          {!preview && <div className="mt-6 flex flex-wrap justify-center gap-2">
            {maps && (
              <a href={maps} target="_blank" rel="noopener noreferrer" className={primaryButton}>
                Cómo llegar
              </a>
            )}
            <a
              href={googleCalendarUrl({ title: `${data.title} ${data.hosts ?? ""}`.trim(), startsAt: data.startsAt, location })}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              Google Calendar
            </a>
            {data.icsPath && (
              <a href={data.icsPath} className={secondaryButton}>
                Calendario del celular
              </a>
            )}
          </div>}
        </Section>
      );
    }

    case "schedule":
      if (block.props.items.length === 0) return null;
      return (
        <Section title={block.props.title ?? "Cronograma"}>
          <ol className="mx-auto max-w-xs space-y-3 text-left">
            {block.props.items.map((item, i) => (
              <li key={i} className="flex items-baseline gap-4">
                <span className="inv-display w-14 shrink-0 text-right text-xl tabular-nums text-(--inv-accent)">
                  {item.time}
                </span>
                <span className="text-lg">{item.label}</span>
              </li>
            ))}
          </ol>
        </Section>
      );

    case "dressCode":
      return (
        <Section title={block.props.title ?? "Dress code"}>
          <p className="inv-display text-3xl">{block.props.code}</p>
          {block.props.note && <p className="mt-3 text-(--inv-muted)">{block.props.note}</p>}
        </Section>
      );

    case "gifts":
      return (
        <Section title={block.props.title ?? "Regalos"}>
          {block.props.message && <p className="text-pretty">{block.props.message}</p>}
          {(block.props.alias || block.props.cbu) && (
            <dl className="mt-5 space-y-3 rounded-3xl bg-(--inv-surface) p-5">
              {block.props.alias && <CopyRow label="Alias" value={block.props.alias} />}
              {block.props.cbu && <CopyRow label="CBU / CVU" value={block.props.cbu} />}
              {block.props.holder && (
                <div>
                  <dt className="text-sm text-(--inv-muted)">Titular</dt>
                  <dd className="font-medium">{block.props.holder}</dd>
                </div>
              )}
            </dl>
          )}
        </Section>
      );

    case "rsvp":
      if (!rsvpSlot) return null;
      return (
        <Section title={block.props.title ?? "¿Venís?"} id="confirmar">
          {block.props.message && <p className="mb-5 text-pretty">{block.props.message}</p>}
          {rsvpSlot}
        </Section>
      );

    case "contact":
      return (
        <Section title={block.props.title ?? "¿Dudas?"}>
          <p>Escribile a {block.props.name}</p>
          <a href={whatsappUrl(block.props.phone)} target="_blank" rel="noopener noreferrer" className={`${secondaryButton} mt-4`}>
            Mandar WhatsApp
          </a>
        </Section>
      );

    case "closing":
      return (
        <section className="pt-20 text-center">
          <p className="inv-display text-3xl leading-tight text-balance">{block.props.message}</p>
        </section>
      );

    default: {
      const unknown: never = block;
      console.warn("Bloque sin componente", unknown, Object.keys(blockCatalog));
      return null;
    }
  }
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 pt-20 text-center">
      <h2 className="inv-display mb-6 text-4xl">{title}</h2>
      {children}
    </section>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-left">
      <div className="min-w-0">
        <dt className="text-sm text-(--inv-muted)">{label}</dt>
        <dd className="font-medium break-all">{value}</dd>
      </div>
      <CopyButton value={value} label="Copiar" className={`${secondaryButton} shrink-0 px-4 py-2 text-sm`} />
    </div>
  );
}

