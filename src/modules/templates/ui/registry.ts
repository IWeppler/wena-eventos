import type { CSSProperties } from "react";
import { archivo, cormorant, dmSerif, fraunces, fredoka, instrument, spaceGrotesk } from "@/shared/ui/fonts";
import { blockCatalog } from "../domain/blocks";
import type { InvitationConfig } from "../domain/config";

export type Palette = {
  label: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
};

export type FontPair = { label: string; className: string; display: string; body: string };

export type TemplateDefinition = {
  id: string;
  name: string;
  premium?: boolean;
  artwork?: string;
  occasion?: "casual";
  palettes: Record<string, Palette>;
  fontPairs: Record<string, FontPair>;
  defaultPaletteId: string;
  defaultFontPairId: string;
};

const fontPairs: Record<string, FontPair> = {
  redondeada: {
    label: "Redondeada",
    className: `${fredoka.variable} ${instrument.variable}`,
    display: "var(--font-fredoka)",
    body: "var(--font-instrument)",
  },
  elegante: {
    label: "Elegante",
    className: `${cormorant.variable} ${instrument.variable}`,
    display: "var(--font-cormorant)",
    body: "var(--font-instrument)",
  },
  botanica: { label: "Fraunces", className: `${fraunces.variable} ${instrument.variable}`, display: "var(--font-fraunces)", body: "var(--font-instrument)" },
  editorial: { label: "Archivo Black", className: `${archivo.variable} ${spaceGrotesk.variable}`, display: "var(--font-archivo)", body: "var(--font-space-grotesk)" },
  geometrica: { label: "Space Grotesk", className: spaceGrotesk.variable, display: "var(--font-space-grotesk)", body: "var(--font-space-grotesk)" },
  clasica: { label: "DM Serif Display", className: `${dmSerif.variable} ${instrument.variable}`, display: "var(--font-dm-serif)", body: "var(--font-instrument)" },
};

const moderna: TemplateDefinition = {
  id: "moderna",
  name: "Moderna",
  defaultPaletteId: "lila",
  defaultFontPairId: "redondeada",
  fontPairs,
  palettes: {
    noche: { label: "Noche", bg: "#22103d", surface: "#2f1a52", text: "#fbf3ff", muted: "#cdb9e6", accent: "#ff9fd0", accentText: "#22103d" },
    lila: { label: "Lila", bg: "#f6efff", surface: "#ffffff", text: "#2a1446", muted: "#65508a", accent: "#7b2ff7", accentText: "#ffffff" },
    salvia: { label: "Salvia", bg: "#eef2ec", surface: "#ffffff", text: "#233127", muted: "#55665a", accent: "#4a654d", accentText: "#ffffff" },
  },
};

const botanica: TemplateDefinition = {
  id: "botanica", name: "Botánica", defaultPaletteId: "oliva", defaultFontPairId: "botanica", fontPairs,
  palettes: {
    oliva: { label: "Oliva", bg: "#e8eedb", surface: "#f8faef", text: "#203327", muted: "#4b5d49", accent: "#3e654c", accentText: "#ffffff" },
    petalo: { label: "Pétalo", bg: "#f6e2e7", surface: "#fff6f8", text: "#452836", muted: "#67505a", accent: "#8a3e65", accentText: "#ffffff" },
    menta: { label: "Menta", bg: "#ddf1ea", surface: "#f4fffb", text: "#193a37", muted: "#41615d", accent: "#216858", accentText: "#ffffff" },
  },
};

const editorial: TemplateDefinition = {
  id: "editorial", name: "Editorial", defaultPaletteId: "tinta", defaultFontPairId: "editorial", fontPairs,
  palettes: {
    tinta: { label: "Tinta", bg: "#e1eaf6", surface: "#f5f8fe", text: "#161e48", muted: "#4a5474", accent: "#304696", accentText: "#ffffff" },
    amapola: { label: "Amapola", bg: "#fff1e9", surface: "#fffcf8", text: "#361e1b", muted: "#69504b", accent: "#a62e26", accentText: "#ffffff" },
    pera: { label: "Pera", bg: "#e8edaf", surface: "#f7f8dc", text: "#242a15", muted: "#505637", accent: "#4a5923", accentText: "#ffffff" },
  },
};

const postal: TemplateDefinition = {
  id: "postal", name: "Postal", defaultPaletteId: "durazno", defaultFontPairId: "clasica", fontPairs,
  palettes: {
    durazno: { label: "Durazno", bg: "#f9e1d1", surface: "#fff8ed", text: "#432725", muted: "#6d514a", accent: "#9b423f", accentText: "#ffffff" },
    mar: { label: "Mar", bg: "#cde5ef", surface: "#f4fcff", text: "#153641", muted: "#48616b", accent: "#1b617c", accentText: "#ffffff" },
    uva: { label: "Uva", bg: "#e5def7", surface: "#faf7ff", text: "#392c52", muted: "#574b6d", accent: "#5c3796", accentText: "#ffffff" },
  },
};

const medianoche: TemplateDefinition = {
  id: "medianoche", name: "Medianoche", premium: true, defaultPaletteId: "orbita", defaultFontPairId: "geometrica", fontPairs,
  palettes: {
    orbita: { label: "Órbita", bg: "#151d45", surface: "#222c58", text: "#f3f5ff", muted: "#bbc7ef", accent: "#a1cbff", accentText: "#152543" },
    ciruela: { label: "Ciruela", bg: "#321b40", surface: "#442651", text: "#fff2fa", muted: "#e5b9d9", accent: "#ffc0dc", accentText: "#3d1735" },
    jade: { label: "Jade", bg: "#142f31", surface: "#1d4141", text: "#e7fff4", muted: "#b5d8cb", accent: "#8fe6c9", accentText: "#123c33" },
  },
};

const gala: TemplateDefinition = {
  id: "gala", name: "Gala", premium: true, defaultPaletteId: "champagne", defaultFontPairId: "elegante", fontPairs,
  palettes: {
    champagne: { label: "Champagne", bg: "#301f1b", surface: "#422e28", text: "#fff4e2", muted: "#e3cbb4", accent: "#f0c780", accentText: "#38271e" },
    perla: { label: "Perla", bg: "#eee9e1", surface: "#fffcf5", text: "#342c29", muted: "#655b58", accent: "#795439", accentText: "#ffffff" },
    rubi: { label: "Rubí", bg: "#411e30", surface: "#5a2941", text: "#fff2f0", muted: "#e9beca", accent: "#f4b68c", accentText: "#4a2033" },
  },
};

const ribera: TemplateDefinition = {
  id: "ribera",
  name: "Ribera",
  premium: true,
  artwork: "/assets/plantillas/ribera.webp",
  defaultPaletteId: "bruma",
  defaultFontPairId: "botanica",
  fontPairs,
  palettes: {
    bruma: { label: "Bruma", bg: "#e7eeee", surface: "#f6faf8", text: "#1f3439", muted: "#4d6264", accent: "#275b60", accentText: "#ffffff" },
    terracota: { label: "Terracota", bg: "#f5e4d7", surface: "#fff9f1", text: "#43291f", muted: "#6f5144", accent: "#913e31", accentText: "#ffffff" },
    junco: { label: "Junco", bg: "#ebead7", surface: "#faf8ee", text: "#353727", muted: "#575945", accent: "#525e3b", accentText: "#ffffff" },
  },
};

const noche: TemplateDefinition = {
  id: "noche", name: "Noche", artwork: "/assets/noche.webp",
  defaultPaletteId: "brindis", defaultFontPairId: "elegante", fontPairs,
  palettes: {
    brindis: { label: "Brindis", bg: "#171322", surface: "#292234", text: "#fff8ef", muted: "#d6c9dc", accent: "#ffbad7", accentText: "#34152a" },
    ...moderna.palettes,
  },
};

const sobremesa: TemplateDefinition = {
  id: "sobremesa", name: "Sobremesa", occasion: "casual", artwork: "/assets/plantillas/sobremesa.webp",
  defaultPaletteId: "limon", defaultFontPairId: "botanica", fontPairs,
  palettes: {
    limon: { label: "Limón", bg: "#f7e6ad", surface: "#fff6d6", text: "#382a17", muted: "#624e2e", accent: "#714326", accentText: "#ffffff" },
    tomate: { label: "Tomate", bg: "#f7d5c8", surface: "#fff4e9", text: "#472820", muted: "#714b3f", accent: "#a2362c", accentText: "#ffffff" },
  },
};

const escapada: TemplateDefinition = {
  id: "escapada", name: "Escapada", occasion: "casual", artwork: "/assets/plantillas/escapada.webp",
  defaultPaletteId: "aire", defaultFontPairId: "geometrica", fontPairs,
  palettes: {
    aire: { label: "Aire libre", bg: "#dce5f7", surface: "#f4f6ff", text: "#202e47", muted: "#465672", accent: "#2d4c75", accentText: "#ffffff" },
    sendero: { label: "Sendero", bg: "#e3ead6", surface: "#f7f8ed", text: "#263729", muted: "#52614a", accent: "#3c6046", accentText: "#ffffff" },
  },
};

export const templates: Record<string, TemplateDefinition> = { moderna, noche, ribera, botanica, editorial, postal, medianoche, gala, sobremesa, escapada };

export function findTemplate(id: unknown): TemplateDefinition | undefined {
  return typeof id === "string" && Object.hasOwn(templates, id) ? templates[id] : undefined;
}

export function requiresCompletePlan(config: InvitationConfig): boolean {
  return findTemplate(config.templateId)?.premium === true ||
    config.blocks.some((block) => block.enabled && blockCatalog[block.type].premium);
}

/** Resuelve plantilla, paleta y fuentes; si un id ya no existe, usa el de por defecto. */
export function resolveTheme(config: { templateId: string; paletteId: string; fontPairId: string }) {
  const template = findTemplate(config.templateId) ?? moderna;
  const palette = template.palettes[Object.hasOwn(template.palettes, config.paletteId) ? config.paletteId : template.defaultPaletteId];
  const fonts = template.fontPairs[Object.hasOwn(template.fontPairs, config.fontPairId) ? config.fontPairId : template.defaultFontPairId];

  const style = {
    "--inv-bg": palette.bg,
    "--inv-surface": palette.surface,
    "--inv-text": palette.text,
    "--inv-muted": palette.muted,
    "--inv-accent": palette.accent,
    "--inv-accent-text": palette.accentText,
    "--inv-display": fonts.display,
    "--inv-body": fonts.body,
  } as CSSProperties;

  return { template, palette, fonts, style };
}
