import { Asterisk } from "lucide-react";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center font-display font-extrabold tracking-[-.075em] leading-none ${className}`}>
      <Asterisk className="size-[.95em] text-[#ed559b]" strokeWidth={4} aria-hidden />wena
    </span>
  );
}
