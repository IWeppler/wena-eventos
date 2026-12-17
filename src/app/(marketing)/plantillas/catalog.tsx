"use client";

import { useState, type ReactNode } from "react";

const plans = ["Todos", "Gratis", "Plan Completo"];

export function Catalog({ designs }: { designs: { id: string; premium: boolean; card: ReactNode }[] }) {
  const [plan, setPlan] = useState(plans[0]);
  const visible = designs.filter(({ premium }) => plan === "Todos" || premium === (plan === "Plan Completo"));
  return (
    <>
      <div role="group" aria-label="Filtrar por plan" className="mb-8 flex flex-wrap gap-2">
        {plans.map((label) => (
          <button key={label} type="button" aria-pressed={plan === label} onClick={() => setPlan(label)}
            className="rounded-full border border-[#310e38]/15 px-4 py-3 text-sm font-semibold transition-colors hover:bg-[#ffdeee] aria-pressed:bg-[#310e38] aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-6 lg:grid-cols-4">
        {visible.map(({ id, card }) => <li key={id} className="min-w-0">{card}</li>)}
      </ul>
    </>
  );
}
