/** Errores de dominio esperados; la UI los traduce a mensajes claros. */
export type DomainError =
  | { readonly code: "invalid_input"; readonly issues: readonly InputIssue[] }
  | { readonly code: "not_found" }
  | { readonly code: "forbidden" }
  | { readonly code: "conflict"; readonly message?: string }
  | { readonly code: "closed"; readonly reason: string }
  | { readonly code: "requires_payment"; readonly feature?: string }
  | { readonly code: "limit_reached"; readonly limit: string };

/** Un problema puntual de la entrada; `path` apunta al campo ("name", "companionsNames.0"). */
export type InputIssue = { readonly path: string; readonly message: string };

export const invalidInput = (issues: readonly InputIssue[]): DomainError => ({ code: "invalid_input", issues });
export const notFound = (): DomainError => ({ code: "not_found" });
export const forbidden = (): DomainError => ({ code: "forbidden" });
export const closed = (reason: string): DomainError => ({ code: "closed", reason });
export const limitReached = (limit: string): DomainError => ({ code: "limit_reached", limit });

/** Convierte issues de Zod (o similares) a InputIssue sin depender de Zod en el kernel. */
export function toInputIssues(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): InputIssue[] {
  return issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message }));
}
