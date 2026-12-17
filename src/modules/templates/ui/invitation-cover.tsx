import Image from "next/image";
import { formatDay, formatTime } from "./format";

type CoverProps = {
  layout: string;
  title: string;
  startsAt: string;
  kicker?: string;
  message?: string;
  thumbnail?: boolean;
  featured?: boolean;
  artwork?: string;
};

export function InvitationCover({ layout, title, startsAt, kicker, message, thumbnail = false, featured = false, artwork }: CoverProps) {
  const date = formatDay(startsAt);
  const time = `${formatTime(startsAt)} h`;
  if (layout === "moderna" && !thumbnail) {
    return (
      <header className="flex min-h-[80svh] flex-col items-center justify-center pt-10 text-center">
        {kicker && <p className="text-lg text-(--inv-accent)">{kicker}</p>}
        <h1 className="inv-display mt-3 text-7xl leading-[0.95] font-semibold text-balance break-words">{title}</h1>
        <p className="mt-8 text-lg font-medium">{date}</p>
        <p className="text-(--inv-muted)">{time}</p>
        {message && <p className="mt-8 max-w-xs text-lg leading-relaxed text-pretty">{message}</p>}
      </header>
    );
  }

  const Frame = thumbnail ? "span" : "header";
  const Title = thumbnail ? "span" : "h1";
  const DateLabel = thumbnail ? "span" : "p";
  return (
    <Frame className="inv-cover" data-cover-layout={layout}>
      {artwork && (
        <span className="inv-cover-artwork">
          <Image src={artwork} alt="" fill sizes={featured ? "(max-width: 423px) calc(100vw - 40px), 416px" : thumbnail ? "(max-width: 639px) 50vw, 340px" : "(max-width: 512px) 100vw, 480px"}
            loading={thumbnail && !featured ? "lazy" : "eager"} className="object-cover" />
        </span>
      )}
      {kicker && !thumbnail && <p className="inv-cover-kicker">{kicker}</p>}
      <Title className="inv-display inv-cover-title">{title}</Title>
      <DateLabel className="inv-cover-date"><span>{date}</span><span>{time}</span></DateLabel>
      {message && !thumbnail && <p className="inv-cover-message">{message}</p>}
    </Frame>
  );
}
