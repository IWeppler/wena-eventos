// Botones dentro de una invitación: toman los colores de la paleta de la plantilla (--inv-*).
const base =
  "inline-flex items-center justify-center rounded-full px-5 py-3 font-medium transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-60 disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--inv-accent)";

export const invPrimaryButton = `${base} bg-(--inv-accent) text-(--inv-accent-text)`;
export const invSecondaryButton = `${base} border border-current/20`;
