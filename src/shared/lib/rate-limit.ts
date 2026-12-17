/**
 * Límite de intentos por clave en ventana fija, en memoria del proceso.
 * Alcanza para desarrollo y un solo servidor; en Vercel cada instancia tiene su
 * propia memoria, así que antes del lanzamiento se reemplaza por Upstash Redis o
 * una regla de Vercel Firewall (ver doc de arquitectura, "Seguridad").
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function takeToken(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}
