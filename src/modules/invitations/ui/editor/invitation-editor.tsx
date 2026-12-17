"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useState, useSyncExternalStore, useTransition, useRef, type CSSProperties, type ReactNode } from "react";
import type { EventType } from "@/modules/events";
import { InvitationRenderer, blockCatalog, blockSchemas, type Block } from "@/modules/templates";
import { CopyButton } from "@/shared/ui/copy-button";
import { invPrimaryButton, invSecondaryButton } from "@/shared/ui/invitation-buttons";
import { Sheet } from "@/shared/ui/sheet";
import { PublishDetailsSchema, canonicalJson } from "../../domain/draft";
import { editorReducer, initEditorState, type EditorDoc } from "./editor-store";
import { BlockPanel, DesignPanel, DetailsPanel, SectionsPanel, type Apply } from "./panels";

export type SaveDraftResult = { ok: true; version: number } | { ok: false; conflict: boolean; message: string };
export type PublishResult =
  | { ok: true; version: number; slug: string }
  | { ok: false; conflict: boolean; message: string; issues?: { path: string; message: string }[] };

type DraftInput = { invitationId: string; baseVersion: number; draft: EditorDoc };

export type InvitationEditorProps = {
  invitationId: string;
  slug: string;
  isPublished: boolean;
  eventType: EventType;
  plan: "gratis" | "completo";
  draftVersion: number;
  initialDoc: EditorDoc;
  /** canonicalJson de lo publicado, para saber si hay cambios sin publicar. */
  publishedKey: string | null;
  saveDraft: (input: DraftInput) => Promise<SaveDraftResult>;
  publish?: (input: DraftInput) => Promise<PublishResult>;
  publicationSetup?: { name: string; help: string }[];
  exitHref: string;
};

type Panel = { kind: "details" } | { kind: "design" } | { kind: "sections" } | { kind: "block"; id: string };

type PublishIssue = { path: string; message: string };
type PublicationDialog =
  | { kind: "share"; url: URL; title: string }
  | { kind: "review" }
  | { kind: "error"; message: string };

const AUTOSAVE_MS = 1500;
const RETRY_MS = 5000;

// Los diálogos del editor reutilizan los componentes de la invitación con los colores de la marca.
const platformTheme = {
  "--inv-surface": "#ffffff",
  "--inv-text": "#1a1033",
  "--inv-muted": "#4b3f66",
  "--inv-accent": "#7b2ff7",
  "--inv-accent-text": "#ffffff",
} as CSSProperties;

export function InvitationEditor(props: InvitationEditorProps) {
  const { invitationId, eventType, plan, saveDraft, publish } = props;
  const [state, dispatch] = useReducer(editorReducer, props.initialDoc, initEditorState);
  const doc = state.present;
  const docKey = useMemo(() => canonicalJson(doc), [doc]);
  const apply: Apply = useCallback((key, recipe) => dispatch({ type: "edit", key, at: Date.now(), recipe }), []);

  // ---------- Autoguardado ----------
  const versionRef = useRef(props.draftVersion);
  const [savedKey, setSavedKey] = useState(() => canonicalJson(props.initialDoc));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [publishing, startPublish] = useTransition();
  const dirty = docKey !== savedKey;

  const persist = useCallback(
    async (snapshot: EditorDoc, key: string) => {
      setSaving(true);
      try {
        const r = await saveDraft({ invitationId, baseVersion: versionRef.current, draft: snapshot });
        if (r.ok) {
          versionRef.current = r.version;
          setSavedKey(key);
          setSaveError(null);
        } else if (r.conflict) {
          setConflict(true);
        } else {
          setSaveError(r.message);
        }
      } catch {
        setSaveError("Sin conexión.");
      } finally {
        setSaving(false);
      }
    },
    [invitationId, saveDraft],
  );

  useEffect(() => {
    if (!dirty || saving || conflict || publishing) return;
    const id = setTimeout(() => void persist(doc, docKey), saveError ? RETRY_MS : AUTOSAVE_MS);
    return () => clearTimeout(id);
  }, [doc, docKey, dirty, saving, conflict, publishing, saveError, persist]);

  // Avisar antes de cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!dirty && !saving) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  // Deshacer y rehacer con el teclado, fuera de los campos de texto (que tienen el suyo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable]")) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) dispatch({ type: "undo" });
      else if ((key === "z" && e.shiftKey) || key === "y") dispatch({ type: "redo" });
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---------- Publicar ----------
  const [isPublished, setIsPublished] = useState(props.isPublished);
  const [slug, setSlug] = useState(props.slug);
  const [publishedKey, setPublishedKey] = useState(props.publishedKey);
  const [showErrors, setShowErrors] = useState(false);
  const [serverIssues, setServerIssues] = useState<{ key: string; issues: PublishIssue[] } | null>(null);
  const [publicationDialog, setPublicationDialog] = useState<PublicationDialog | null>(null);
  const hasUnpublished = !isPublished || docKey !== publishedKey;
  const localIssues = useMemo(() => collectIssues(doc), [doc]);
  const issues = serverIssues?.key === docKey ? serverIssues.issues : localIssues;
  const errorFor = useCallback(
    (path: string) => showErrors ? issues.find((i) => i.path === path)?.message ?? null : null,
    [issues, showErrors],
  );

  function reviewPublication() {
    setShowErrors(true);
    setPublicationDialog({ kind: "review" });
  }

  function openShare(publicSlug: string, title = "Compartí tu invitación") {
    setPublicationDialog({ kind: "share", url: new URL(`/e/${publicSlug}`, window.location.origin), title });
  }

  function onPublish() {
    if (!publish || publishing || saving || conflict || issues.length > 0) return;
    startPublish(async () => {
      try {
        const r = await publish({ invitationId, baseVersion: versionRef.current, draft: doc });
        if (r.ok) {
          versionRef.current = r.version;
          setSavedKey(docKey);
          setPublishedKey(docKey);
          setShowErrors(false);
          setServerIssues(null);
          setSlug(r.slug);
          openShare(r.slug, isPublished ? "Cambios publicados" : "¡Tu invitación está publicada!");
          setIsPublished(true);
        } else if (r.conflict) {
          setPublicationDialog(null);
          setConflict(true);
        } else if (r.issues?.length) {
          setServerIssues({ key: docKey, issues: r.issues });
          setPublicationDialog({ kind: "review" });
        } else {
          setPublicationDialog({ kind: "error", message: r.message });
        }
      } catch {
        setPublicationDialog({ kind: "error", message: "Revisá tu conexión y probá de nuevo." });
      }
    });
  }

  // ---------- Paneles y vista previa ----------
  const isDesktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP).matches, () => false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const activePanel: Panel | null = panel ?? (isDesktop ? { kind: "sections" } : null);
  const selectedBlockId = activePanel?.kind === "block" ? activePanel.id : null;
  const previewRef = useRef<HTMLDivElement>(null);

  const openBlock = useCallback((id: string) => setPanel({ kind: "block", id }), []);

  // Al elegir una sección, llevarla a la vista (arriba del panel en el celular).
  useEffect(() => {
    if (!selectedBlockId) return;
    const el = previewRef.current?.querySelector(`[data-block-id="${CSS.escape(selectedBlockId)}"]`);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [selectedBlockId]);

  function goToIssue(path: string) {
    setPublicationDialog(null);
    const issueBlock = blockForIssue(path, doc.config.blocks);
    if (issueBlock) return openBlock(issueBlock.id);
    const rsvpBlock = doc.config.blocks.find((b) => b.type === "rsvp");
    if (path.startsWith("details.invitation.rsvp") && rsvpBlock) return openBlock(rsvpBlock.id);
    setPanel({ kind: "details" });
  }

  const blockIndex = selectedBlockId ? doc.config.blocks.findIndex((b) => b.id === selectedBlockId) : -1;
  const block = blockIndex >= 0 ? doc.config.blocks[blockIndex] : null;

  const panelTitle =
    activePanel?.kind === "details"
      ? "Datos de la fiesta"
      : activePanel?.kind === "design"
        ? "Diseño"
        : activePanel?.kind === "sections"
          ? "Secciones"
          : block
            ? blockCatalog[block.type].label
            : "";

  const panelBody = !activePanel ? null : activePanel.kind === "details" ? (
    <DetailsPanel doc={doc} apply={apply} errorFor={errorFor} eventType={eventType} />
  ) : activePanel.kind === "design" ? (
    <DesignPanel doc={doc} apply={apply} />
  ) : activePanel.kind === "sections" ? (
    <SectionsPanel doc={doc} apply={apply} onEdit={openBlock} newId={() => crypto.randomUUID().slice(0, 8)} />
  ) : block ? (
    <BlockPanel key={block.id} doc={doc} apply={apply} errorFor={errorFor} block={block} index={blockIndex} eventType={eventType} />
  ) : null;

  const status = conflict
    ? "Hay una versión más nueva"
    : saveError
      ? "Sin guardar, reintentando…"
      : dirty || saving
        ? "Guardando…"
        : hasUnpublished
          ? "Borrador guardado"
          : "Cambios guardados";

  const publicationSetup = props.publicationSetup ?? [];
  const publicationTitle = !publish
    ? publicationSetup.length > 0 ? "Configurá la publicación local" : "Publicación no disponible"
    : isPublished
      ? hasUnpublished ? "Cambios sin publicar" : "Invitación publicada"
      : "Publicá para compartir";
  const publicationHint = !publish
    ? publicationSetup.length > 0
      ? "Completá la configuración en .env.local y reiniciá el servidor de desarrollo."
      : "Avisale al equipo de soporte para habilitar la publicación. Podés seguir editando el borrador."
    : !hasUnpublished
      ? "El enlace está listo para tus invitados."
      : issues.length > 0
        ? "Revisá los datos pendientes para poder publicar."
        : isPublished
          ? "Tus invitados siguen viendo la versión anterior."
          : "Al publicar, vas a obtener el enlace para tus invitados.";
  const publishLabel = isPublished ? "Publicar cambios" : "Publicar invitación";
  const publicationButton = "min-h-10 rounded-full bg-tinta px-4 text-sm font-medium text-white hover:bg-violeta-oscuro disabled:opacity-60";

  const preview = (
    <InvitationRenderer
      config={doc.config}
      brandMark={plan === "gratis"}
      data={{
        eventType,
        title: doc.details.event.title,
        hosts: doc.details.event.hosts.trim() || null,
        invitationName: doc.details.invitation.name,
        startsAt: doc.details.invitation.startsAt,
        venueName: doc.details.invitation.venueName,
        venueAddress: doc.details.invitation.venueAddress,
        mapsUrl: doc.details.invitation.mapsUrl,
      }}
      rsvpSlot={<RsvpPreview open={doc.details.invitation.rsvp.open} />}
      wrapBlock={(b, node) => (
        <EditableBlock block={b} selected={b.id === selectedBlockId} onSelect={openBlock}>
          {node}
        </EditableBlock>
      )}
    />
  );

  const historyControls = (
    <>
      <IconButton label="Deshacer" disabled={state.past.length === 0} onClick={() => dispatch({ type: "undo" })}>
        ↶
      </IconButton>
      <IconButton label="Rehacer" disabled={state.future.length === 0} onClick={() => dispatch({ type: "redo" })}>
        ↷
      </IconButton>
    </>
  );

  return (
    <div className="studio flex h-dvh flex-col" style={platformTheme}>
      <header className="flex shrink-0 items-center gap-1 border-b border-lila-borde bg-white px-2 py-2 sm:min-h-16 sm:gap-2 sm:px-4">
        <Link href={props.exitHref} className="grid size-10 place-items-center rounded-full text-xl hover:bg-lila" aria-label="Salir del editor">
          ←
        </Link>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 break-words font-display text-sm leading-tight font-semibold sm:text-lg">{doc.details.invitation.name || "Invitación"}</p>
          <p className="text-xs text-tinta-suave" aria-live="polite">
            {status}
          </p>
        </div>
        <div className="hidden sm:flex">
          {historyControls}
        </div>
      </header>

      <section aria-label="Publicación" className="flex shrink-0 flex-wrap items-center justify-between gap-x-5 gap-y-2.5 border-b border-lila-borde bg-lila px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="font-display text-sm leading-tight font-semibold sm:text-base">{publicationTitle}</p>
          <p className="mt-0.5 text-xs text-tinta-suave sm:text-sm">{publicationHint}</p>
          {!publish && publicationSetup.length > 0 && (
            <ul className="mt-2 space-y-2 border-l-2 border-violeta/40 pl-3 text-xs sm:text-sm">
              {publicationSetup.map(({ name, help }) => (
                <li key={name}>
                  <code className="font-semibold">{name}</code>
                  <span className="block text-tinta-suave">{help}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {publish && (
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {isPublished && (
              <button
                type="button"
                onClick={() => openShare(slug)}
                className={hasUnpublished ? "min-h-10 rounded-full border border-tinta/25 px-3 text-sm font-medium hover:bg-white" : publicationButton}
              >
                Compartir
              </button>
            )}
            {hasUnpublished && (
              <button type="button" onClick={reviewPublication} disabled={publishing || conflict} className={publicationButton}>
                {issues.length ? "Revisar datos" : isPublished ? "Revisar cambios" : "Revisar y publicar"}
              </button>
            )}
          </div>
        )}
      </section>

      {conflict && (
        <div role="alert" className="flex items-center gap-3 bg-tinta px-4 py-3 text-sm text-white">
          <p className="flex-1">Esta invitación se editó en otra pestaña o dispositivo. Recargá para seguir con la última versión.</p>
          <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-white px-3 py-1.5 font-medium text-tinta">
            Recargar
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {isDesktop && activePanel && (
          <aside className="flex w-[400px] shrink-0 flex-col border-r border-lila-borde bg-white">
            <PanelTabs active={activePanel.kind} onChange={(kind) => setPanel({ kind })} />
            <div className="flex-1 overflow-y-auto p-5">
              {activePanel.kind === "block" && (
                <button type="button" onClick={() => setPanel({ kind: "sections" })} className="mb-3 text-sm font-medium text-violeta">
                  ← Secciones
                </button>
              )}
              {activePanel.kind === "block" && <h2 className="mb-4 font-display text-xl font-semibold">{panelTitle}</h2>}
              {panelBody}
            </div>
          </aside>
        )}

        <div ref={previewRef} className="editor-canvas relative min-w-0 flex-1 overflow-y-auto lg:py-8">
          {isDesktop ? (
            <div className="mx-auto w-[400px] overflow-hidden rounded-[2.5rem] border-[10px] border-tinta shadow-[0_30px_60px_-30px_rgba(26,16,51,0.5)]">
              {preview}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center bg-white/70 px-2 text-sm text-tinta-suave">
                <p className="flex-1 text-center">Tocá una sección para editarla</p>
                <div className="flex sm:hidden">
                  {historyControls}
                </div>
              </div>
              {preview}
              {/* Espacio para que el panel no tape el final de la invitación. */}
              <div aria-hidden style={{ height: activePanel ? "60svh" : "4.5rem" }} />
            </>
          )}
        </div>
      </div>

      {!isDesktop && (
        <>
          <nav aria-label="Herramientas" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-1 border-t border-lila-borde bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {(["details", "design", "sections"] as const).map((kind) => (
              <button key={kind} type="button" onClick={() => setPanel({ kind })} className="rounded-xl py-2.5 text-sm font-medium hover:bg-lila active:scale-[0.97]">
                {tabLabels[kind]}
              </button>
            ))}
          </nav>
          <BottomPanel open={activePanel !== null} title={panelTitle} onClose={() => setPanel(null)}>
            {panelBody}
          </BottomPanel>
        </>
      )}

      <Sheet open={publicationDialog !== null} onClose={() => setPublicationDialog(null)} labelledBy="publish-title">
        {publicationDialog?.kind === "share" && (
          <ShareInvitation url={publicationDialog.url} title={publicationDialog.title} />
        )}
        {publicationDialog?.kind === "review" && (
          <div className="pt-2">
            <h2 id="publish-title" className="pr-10 font-display text-2xl leading-tight font-semibold">
              {issues.length ? "Completá estos datos para publicar" : publishLabel}
            </h2>
            {issues.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {issues.map((issue) => (
                  <li key={issue.path}>
                    {issue.path.startsWith("details.") || blockForIssue(issue.path, doc.config.blocks) ? (
                      <button type="button" onClick={() => goToIssue(issue.path)} className="w-full rounded-2xl bg-lila px-4 py-3 text-left hover:bg-lila-borde">
                        <span className="block text-sm text-tinta-suave">{issueSection(issue.path, doc.config.blocks)}</span>
                        <span className="font-medium">{issue.message}</span>
                      </button>
                    ) : <p className="rounded-2xl bg-lila px-4 py-3">{issue.message}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="mt-3 text-tinta-suave">
                  {isPublished
                    ? "Los invitados van a ver estos cambios en el mismo enlace."
                    : "La invitación quedará disponible para quienes tengan el enlace. Vas a poder seguir editándola."}
                </p>
                <button type="button" onClick={onPublish} disabled={publishing || saving || conflict} className={`${invPrimaryButton} mt-5 w-full`}>
                  {publishing ? "Publicando…" : saving ? "Guardando borrador…" : publishLabel}
                </button>
              </>
            )}
          </div>
        )}
        {publicationDialog?.kind === "error" && (
          <div className="pt-2">
            <h2 id="publish-title" className="pr-10 font-display text-2xl font-semibold">
              No se publicó
            </h2>
            <p className="mt-3">{publicationDialog.message}</p>
            <button type="button" onClick={reviewPublication} className={`${invSecondaryButton} mt-5 w-full`}>
              Volver a la revisión
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

// ---------- Validación (las mismas reglas que aplica el servidor al publicar) ----------

function collectIssues(doc: EditorDoc): PublishIssue[] {
  const issues: PublishIssue[] = [];
  const details = PublishDetailsSchema.safeParse(doc.details);
  if (!details.success) {
    for (const i of details.error.issues) issues.push({ path: ["details", ...i.path].join("."), message: i.message });
  }
  doc.config.blocks.forEach((b, index) => {
    const r = blockSchemas[b.type].safeParse(b.props);
    if (!r.success) {
      for (const i of r.error.issues) issues.push({ path: ["config", "blocks", index, "props", ...i.path].join("."), message: i.message });
    }
  });
  // Un mensaje por campo.
  return issues.filter((i, idx) => issues.findIndex((j) => j.path === i.path) === idx);
}

function blockForIssue(path: string, blocks: Block[]) {
  const match = /^config\.blocks\.(\d+)(?:\.|$)/.exec(path);
  return match ? blocks[Number(match[1])] : undefined;
}

function issueSection(path: string, blocks: Block[]): string {
  const block = blockForIssue(path, blocks);
  if (block) return blockCatalog[block.type].label;
  if (path.startsWith("details.invitation.rsvp")) return blockCatalog.rsvp.label;
  return "Datos de la fiesta";
}

// ---------- Piezas ----------

function ShareInvitation({ url, title }: { url: URL; title: string }) {
  const [copyError, setCopyError] = useState(false);
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.hostname.endsWith(".localhost");
  const href = url.toString();

  return (
    <div className="pt-2">
      <h2 id="publish-title" className="pr-10 font-display text-2xl leading-tight font-semibold">{title}</h2>
      {isLocal && <p className="mt-3 text-sm text-tinta-suave">Este enlace sirve para probar en este dispositivo. Para invitar a otras personas, usá el enlace del sitio publicado.</p>}
      <p className="mt-4 rounded-2xl bg-lila p-3 text-sm break-all">{href}</p>
      <div className="mt-4 grid gap-2">
        <CopyButton value={href} label="Copiar enlace" className={invPrimaryButton} onCopyError={() => setCopyError(true)} />
        {!isLocal && (
          <a href={`https://wa.me/?text=${encodeURIComponent(`¡Te invito! ${href}`)}`} target="_blank" rel="noopener noreferrer" className={invSecondaryButton}>
            Compartir por WhatsApp
          </a>
        )}
        <a href={href} target="_blank" rel="noopener noreferrer" className={invSecondaryButton}>
          Ver invitación
        </a>
      </div>
      {copyError && <p role="status" className="mt-3 text-sm text-tinta-suave">Seleccioná el enlace de arriba para copiarlo a mano.</p>}
    </div>
  );
}

const DESKTOP = "(min-width: 1024px)";
function subscribeDesktop(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const tabLabels = { details: "Datos", design: "Diseño", sections: "Secciones" } as const;

function PanelTabs({ active, onChange }: { active: Panel["kind"]; onChange: (kind: "details" | "design" | "sections") => void }) {
  return (
    <div role="tablist" aria-label="Herramientas" className="grid shrink-0 grid-cols-3 gap-1 border-b border-lila-borde p-2">
      {(["details", "design", "sections"] as const).map((kind) => {
        const selected = active === kind || (kind === "sections" && active === "block");
        return (
          <button
            key={kind}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(kind)}
            className={`rounded-full py-3 text-sm font-semibold transition-colors ${selected ? "bg-[#310e38] text-white" : "text-tinta-suave hover:text-tinta"}`}
          >
            {tabLabels[kind]}
          </button>
        );
      })}
    </div>
  );
}

/** Panel inferior del celular: no es modal, así la vista previa sigue a la vista y se actualiza en vivo. */
function BottomPanel({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      aria-hidden={!open}
      inert={!open}
      className={`fixed inset-x-0 bottom-0 z-30 flex h-[58svh] flex-col rounded-t-[1.75rem] bg-white shadow-[0_-12px_40px_-12px_rgba(26,16,51,0.35)] transition-transform duration-[400ms] ease-(--ease-drawer) motion-reduce:transition-none ${
        open ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-lila-borde px-5 py-3">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="rounded-full bg-tinta px-4 py-1.5 text-sm font-medium text-white active:scale-[0.97]">
          Listo
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </section>
  );
}

function EditableBlock({ block, selected, onSelect, children }: { block: Block; selected: boolean; onSelect: (id: string) => void; children: ReactNode }) {
  return (
    <div
      data-block-id={block.id}
      // En el editor nada navega ni copia: tocar cualquier parte de la sección la selecciona.
      onClickCapture={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onSelect(block.id);
      }}
      className={`group relative -mx-3 scroll-mt-4 cursor-pointer rounded-3xl px-3 pb-3 outline-2 -outline-offset-2 transition-[outline-color] duration-150 ${
        selected ? "outline-[#7b2ff7]" : "outline-transparent hover:outline-[#7b2ff7]/40"
      }`}
    >
      <span
        className={`pointer-events-none absolute top-3 left-3 z-[1] rounded-full bg-[#7b2ff7] px-2.5 py-1 font-sans text-xs font-medium text-white transition-opacity duration-150 ${
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {blockCatalog[block.type].label}
      </span>
      {children}
    </div>
  );
}

function RsvpPreview({ open }: { open: boolean }) {
  return open ? (
    <div className={`${invPrimaryButton} w-full py-4 text-lg`}>Confirmar asistencia</div>
  ) : (
    <p className="rounded-3xl bg-(--inv-surface) p-5">Las confirmaciones están cerradas.</p>
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full text-xl hover:bg-lila disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}
