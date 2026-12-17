/** Los ejemplos en memoria se pueden editar únicamente en desarrollo. */
export function isDemoEditor(invitationId: string): boolean {
  return process.env.NODE_ENV === "development" && invitationId.startsWith("inv-");
}
