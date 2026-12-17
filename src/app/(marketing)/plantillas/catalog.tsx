"use client";

import { useState, type ReactNode } from "react";

const plans = ["Todos", "Gratis", "Plan Completo"];

type Design = { id: string; premium: boolean; casual: boolean; card: ReactNode };

export function Catalog({ designs }: { designs: Design[] }) {
  const [plan, setPlan] = useState(plans[0]);
  const visible = designs.filter(({ premium }) => plan === "Todos" || premium === (plan === "Plan Completo"));
  const casual = visible.filter((design) => design.casual);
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
      <DesignGrid designs={visible.filter((design) => !design.casual)} />
      {casual.length > 0 && (
        <section id="eventos-casuales" aria-labelledby="casual-heading" className="mt-12 scroll-mt-6 border-t border-lila-borde pt-8">
          <h2 id="casual-heading" className="mb-5 font-display text-3xl font-semibold">Eventos casuales</h2>
          <DesignGrid designs={casual} />
        </section>
      )}
    </>
  );
}

function DesignGrid({ designs }: { designs: Design[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-6 lg:grid-cols-4">
      {designs.map(({ id, card }) => <li key={id} className="min-w-0">{card}</li>)}
    </ul>
  );
}
