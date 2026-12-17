import { icsFile } from "@/modules/templates";
import { eventLabel, loadInvitationPage } from "../data";

/** Archivo .ics para agregar la fiesta al calendario del celular (Apple, Outlook y otros). */
export async function GET(request: Request, ctx: RouteContext<"/e/[slug]/calendario">) {
  const { slug } = await ctx.params;
  const data = await loadInvitationPage(slug);
  if (!data || data.kind !== "live") return new Response("Invitación no encontrada", { status: 404 });

  const { invitation } = data;
  const ics = icsFile({
    uid: invitation.id,
    title: eventLabel(invitation.event),
    startsAt: invitation.startsAt,
    location: [invitation.venue.name, invitation.venue.address].filter(Boolean).join(", ") || null,
    url: new URL(`/e/${slug}`, request.url).toString(),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.ics"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
