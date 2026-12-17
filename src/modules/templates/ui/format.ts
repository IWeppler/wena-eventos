const TZ = "America/Argentina/Buenos_Aires";

const dayFormat = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
const timeFormat = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ });

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Sábado 13 de marzo" */
export function formatDay(iso: string): string {
  return capitalize(dayFormat.format(new Date(iso)).replace(",", ""));
}

/** "21:30" */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** "13 de marzo" */
export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", timeZone: TZ }).format(new Date(iso));
}

export function mapsUrl(venue: { mapsUrl: string | null; name: string | null; address: string | null }): string | null {
  if (venue.mapsUrl) return venue.mapsUrl;
  const query = [venue.name, venue.address].filter(Boolean).join(", ");
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : null;
}

const compactUtc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Enlace "Agregar a Google Calendar". Duración estimada de la fiesta: 5 horas. */
export function googleCalendarUrl(e: { title: string; startsAt: string; location: string | null; details?: string }): string {
  const start = new Date(e.startsAt);
  const end = new Date(start.getTime() + 5 * 3_600_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${compactUtc(start)}/${compactUtc(end)}`,
    ...(e.location ? { location: e.location } : {}),
    ...(e.details ? { details: e.details } : {}),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Archivo .ics para Apple Calendar y otros. */
export function icsFile(e: { uid: string; title: string; startsAt: string; location: string | null; url: string }): string {
  const start = new Date(e.startsAt);
  const end = new Date(start.getTime() + 5 * 3_600_000);
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wena Eventos//ES",
    "BEGIN:VEVENT",
    `UID:${e.uid}@wena`,
    `DTSTAMP:${compactUtc(start)}`,
    `DTSTART:${compactUtc(start)}`,
    `DTEND:${compactUtc(end)}`,
    `SUMMARY:${esc(e.title)}`,
    ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
    `URL:${e.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Solo dígitos, para wa.me. */
export function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}
