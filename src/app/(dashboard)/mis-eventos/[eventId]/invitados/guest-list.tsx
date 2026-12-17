"use client";

import { useId, useState } from "react";
import { normalizeName } from "@/modules/guests";
import { PlatformForm } from "@/shared/ui/platform-form";
import { platformInput } from "@/shared/ui/platform-styles";
import { saveGuest } from "./actions";

type Reply = {
  invitation_id: string;
  attending: boolean;
  companions_count: number;
  companions_names: string[];
  dietary_notes: string | null;
};

export type GuestRow = {
  id: string;
  name: string;
  phone: string | null;
  possible_duplicate: boolean;
  responses: Reply[];
};

const statuses = {
  confirmed: { label: "Confirmados", singular: "Confirmó", color: "bg-green-100 text-green-900" },
  declined: { label: "Rechazados", singular: "No asiste", color: "bg-red-100 text-red-900" },
  pending: { label: "Pendientes", singular: "Sin respuesta", color: "bg-amber-100 text-amber-900" },
  mixed: { label: "Respuestas mixtas", singular: "Respuestas mixtas", color: "bg-lila text-tinta" },
};

type Status = keyof typeof statuses;

function statusOf(replies: Reply[]): Status {
  if (replies.length === 0) return "pending";
  if (replies.every((reply) => reply.attending)) return "confirmed";
  if (replies.every((reply) => !reply.attending)) return "declined";
  return "mixed";
}

export function GuestForm({ action, label, guest }: {
  action: Parameters<typeof PlatformForm>[0]["action"];
  label: string;
  guest?: GuestRow;
}) {
  return (
    <PlatformForm action={action} label={label}>
      <label className="text-sm font-medium">Nombre y apellido
        <input name="name" className={platformInput} defaultValue={guest?.name} maxLength={80} required />
      </label>
      <label className="text-sm font-medium">Teléfono (opcional)
        <input name="phone" type="tel" className={platformInput} defaultValue={guest?.phone ?? ""} maxLength={30} />
      </label>
    </PlatformForm>
  );
}

export function GuestList({ eventId, guests, invitations }: {
  eventId: string;
  guests: GuestRow[];
  invitations: { id: string; name: string }[];
}) {
  const searchId = useId();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Status | "all">("all");
  const counts = { confirmed: 0, declined: 0, pending: 0, mixed: 0 };
  const rows = guests.map((guest) => ({ guest, status: statusOf(guest.responses) }));
  for (const { status } of rows) counts[status]++;

  if (guests.length === 0) {
    return <p className="rounded-2xl border border-lila-borde bg-white p-5 text-tinta-suave">Agregá a tu primer invitado. Las respuestas que lleguen desde tus invitaciones también van a aparecer acá.</p>;
  }

  const nameQuery = normalizeName(search);
  const phoneQuery = search.replace(/\D/g, "");
  const visible = rows.filter(({ guest, status }) => {
    if (filter !== "all" && filter !== status) return false;
    if (!search.trim()) return true;
    return (nameQuery && normalizeName(guest.name).includes(nameQuery)) || (phoneQuery && guest.phone?.includes(phoneQuery));
  }).sort((a, b) => a.guest.name.localeCompare(b.guest.name, "es-AR"));
  const availableStatuses = (Object.keys(statuses) as Status[]).filter((status) => status !== "mixed" || counts.mixed > 0 || filter === "mixed");
  const filters = [{ key: "all" as const, label: "Todos", count: guests.length }, ...availableStatuses.map((key) => ({
    key, label: statuses[key].label, count: counts[key],
  }))];
  const invitationNames = new Map(invitations.map(({ id, name }) => [id, name]));

  return (
    <section aria-label="Lista de invitados" className="min-w-0">
      <div role="group" aria-label="Filtrar por respuesta" className="flex flex-wrap gap-2">
        {filters.map(({ key, label, count }) => (
          <button key={key} type="button" aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className="min-h-11 rounded-full border border-lila-borde bg-white px-3 text-sm font-medium hover:border-violeta aria-pressed:border-[#310e38] aria-pressed:bg-[#310e38] aria-pressed:text-white">
            {label} <span className="font-semibold">{count}</span>
          </button>
        ))}
      </div>
      <label htmlFor={searchId} className="mt-5 block text-sm font-medium">Buscar por nombre o teléfono</label>
      <input id={searchId} type="search" value={search} onChange={(event) => setSearch(event.target.value)} className={platformInput} />
      {visible.length === 0 ? (
        <p role="status" className="mt-5 text-tinta-suave">No hay invitados que coincidan con la búsqueda y el filtro.</p>
      ) : (
        <ul className="studio-paper mt-5 divide-y divide-lila-borde px-4 sm:px-5">
          {visible.map(({ guest, status }) => (
            <li key={guest.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="min-w-0 break-words text-lg font-semibold">{guest.name}</h2>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statuses[status].color}`}>{statuses[status].singular}</span>
              </div>
              {guest.phone && <p className="mt-1 text-sm text-tinta-suave">{guest.phone}</p>}
              {guest.possible_duplicate && <p className="mt-1 text-sm text-amber-900">Posible duplicado</p>}
              {guest.responses.length > 0 && (
                <ul className="mt-3 space-y-2 border-l-2 border-lila-borde pl-3 text-sm text-tinta-suave">
                  {guest.responses.map((reply) => (
                    <li key={reply.invitation_id}>
                      <p><strong>{invitationNames.get(reply.invitation_id) ?? "Invitación"}</strong> · {reply.attending ? "Asiste" : "No asiste"}</p>
                      {reply.companions_count > 0 && (
                        <p>{reply.companions_count} {reply.companions_count === 1 ? "acompañante" : "acompañantes"}{reply.companions_names.length > 0 && ` · ${reply.companions_names.join(", ")}`}</p>
                      )}
                      {reply.dietary_notes && <p className="break-words">Comida: {reply.dietary_notes}</p>}
                    </li>
                  ))}
                </ul>
              )}
              <details className="mt-3">
                <summary className="w-fit cursor-pointer text-sm font-medium text-violeta underline underline-offset-4">Editar contacto</summary>
                <div className="mt-4 max-w-sm">
                  <GuestForm action={saveGuest.bind(null, eventId, guest.id)} label="Guardar cambios" guest={guest} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
