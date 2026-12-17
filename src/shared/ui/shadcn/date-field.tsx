"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { useId, useState } from "react";
import { platformInput } from "../platform-styles";
import { Calendar } from "./calendar";
import { cn } from "./cn";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

type DateFieldProps = {
  label: string;
  name?: string;
  required?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  error?: string | null;
};

const calendarLabels = {
  labelNext: () => "Mes siguiente",
  labelPrevious: () => "Mes anterior",
  labelMonthDropdown: () => "Mes",
  labelYearDropdown: () => "Año",
};

export function DateField({ label, name, required, value, onChange, error }: DateFieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [localValue, setLocalValue] = useState("");
  const [missing, setMissing] = useState(false);
  const isoDate = value ?? localValue;
  const selected = isoDate ? parseISO(isoDate) : undefined;
  const issue = error ?? (missing && !isoDate ? "Elegí una fecha." : null);

  function choose(next: string) {
    if (value === undefined) setLocalValue(next);
    onChange?.(next);
    if (next) setMissing(false);
  }

  return (
    <div className="min-w-0">
      <label id={`${id}-label`} htmlFor={id} className="text-sm font-medium">{label}</label>
      {name && (
        <input
          type="date"
          name={name}
          required={required}
          value={isoDate}
          aria-hidden="true"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => choose(event.target.value)}
          onInvalid={(event) => {
            event.preventDefault();
            setMissing(true);
            setOpen(true);
          }}
        />
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          type="button"
          aria-labelledby={`${id}-label ${id}-value`}
          aria-invalid={issue ? true : undefined}
          aria-describedby={issue ? `${id}-error` : undefined}
          className={cn(platformInput, "flex h-11 min-w-0 items-center justify-between gap-2 text-left aria-invalid:border-red-600")}
        >
          <span id={`${id}-value`} className={cn("truncate", !selected && "text-tinta-suave")}>{selected ? format(selected, "dd/MM/yyyy") : "Elegí una fecha"}</span>
          <CalendarDays aria-hidden className="size-4 shrink-0 text-tinta-suave" />
        </PopoverTrigger>
        <PopoverContent aria-label={`Calendario de ${label.toLocaleLowerCase("es-AR")}`} onOpenAutoFocus={(event) => event.preventDefault()}>
          <Calendar
            mode="single"
            required
            autoFocus
            captionLayout="dropdown"
            startMonth={selected && selected.getFullYear() < 1900 ? selected : new Date(1900, 0)}
            endMonth={selected && selected.getFullYear() > 2200 ? selected : new Date(2200, 11)}
            locale={es}
            labels={calendarLabels}
            defaultMonth={selected}
            selected={selected}
            onSelect={(day) => {
              choose(format(day, "yyyy-MM-dd"));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {issue && <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">{issue}</p>}
    </div>
  );
}
