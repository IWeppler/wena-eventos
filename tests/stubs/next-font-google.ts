// En los tests no hay compilador de Next: cada fuente devuelve clases vacías.
const font = (options?: { variable?: string }) => ({
  className: "",
  variable: options?.variable ?? "",
  style: { fontFamily: "sans-serif" },
});

export const Fredoka = font;
export const Funnel_Display = font;
export const Instrument_Sans = font;
export const Cormorant_Garamond = font;
export const Archivo_Black = font;
export const DM_Serif_Display = font;
export const Fraunces = font;
export const Space_Grotesk = font;
