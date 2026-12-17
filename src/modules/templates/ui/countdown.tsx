"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}
const nowInSeconds = () => Math.floor(Date.now() / 1000);
// En el servidor (y en la caché) no hay "ahora": se muestra el molde y el navegador lo completa.
const serverSnapshot = () => null;

export function Countdown({ target }: { target: string }) {
  const now = useSyncExternalStore(subscribe, nowInSeconds, serverSnapshot);
  const left = now === null ? null : Math.max(0, Math.floor(Date.parse(target) / 1000) - now);

  if (left === 0) {
    return <p className="inv-display text-center text-2xl">¡Es hoy!</p>;
  }

  const parts: [string, number | null][] = [
    ["días", left === null ? null : Math.floor(left / 86400)],
    ["horas", left === null ? null : Math.floor((left % 86400) / 3600)],
    ["min", left === null ? null : Math.floor((left % 3600) / 60)],
    ["seg", left === null ? null : left % 60],
  ];

  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label="Tiempo que falta para la fiesta">
      {parts.map(([label, value]) => (
        <div key={label} className="rounded-2xl bg-(--inv-surface) py-3 text-center">
          <div className="inv-display text-3xl leading-none tabular-nums">
            {value === null ? "–" : String(value).padStart(2, "0")}
          </div>
          <div className="mt-1.5 text-xs text-(--inv-muted)">{label}</div>
        </div>
      ))}
    </div>
  );
}
