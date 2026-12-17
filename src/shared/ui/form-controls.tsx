"use client";

import { useId, type HTMLInputTypeAttribute } from "react";
import { Input } from "./shadcn/input";

// Controles de formulario de la plataforma (editor, dashboard). Estilo de marca, no de plantilla.

const inputClass =
  "mt-1.5 w-full rounded-xl border border-lila-borde bg-white px-3.5 py-2.5 text-base text-tinta outline-none placeholder:text-tinta-suave/50 focus:border-violeta focus:ring-4 focus:ring-violeta/15 aria-invalid:border-red-600";

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
  max?: number;
  multiline?: boolean;
  type?: HTMLInputTypeAttribute;
  inputMode?: "text" | "tel" | "numeric" | "url";
};

export function TextField({ label, value, onChange, error, hint, placeholder, max, multiline, type = "text", inputMode }: TextFieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const nearLimit = max !== undefined && value.length > max * 0.8;
  const common = {
    id,
    value,
    placeholder,
    maxLength: max,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: inputClass,
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {nearLimit && (
          <span className="text-xs text-tinta-suave tabular-nums">
            {value.length}/{max}
          </span>
        )}
      </div>
      {multiline ? (
        <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} className={`${inputClass} resize-y`} />
      ) : type === "time" ? (
        <Input {...common} type="time" onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type={type} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
      )}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-tinta-suave">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type SwitchProps = {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** El texto queda solo para lectores de pantalla (cuando el contexto ya lo dice). */
  hideLabel?: boolean;
};

export function Switch({ label, description, checked, onChange, hideLabel }: SwitchProps) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className={hideLabel ? "sr-only" : undefined}>
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {description && <p className="text-sm text-tinta-suave">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violeta ${
          checked ? "bg-violeta" : "bg-tinta/20"
        }`}
      >
        <span
          className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform duration-200 ease-out ${checked ? "translate-x-5" : ""}`}
        />
      </button>
    </div>
  );
}

type SegmentedProps<T extends string> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <div role="radiogroup" aria-label={label} className="mt-1.5 grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-lila p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-2 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-violeta ${
              o.value === value ? "bg-white text-tinta shadow-sm" : "text-tinta-suave hover:text-tinta"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

type StepperProps = { label: string; value: number; min: number; max: number; onChange: (value: number) => void; error?: string | null };

export function Stepper({ label, value, min, max, onChange, error }: StepperProps) {
  const id = useId();
  const button =
    "grid size-10 place-items-center rounded-full border border-lila-borde text-lg active:scale-[0.97] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-violeta";
  return (
    <div>
      <p id={id} className="text-sm font-medium">
        {label}
      </p>
      <div role="group" aria-labelledby={id} className="mt-1.5 flex items-center gap-3">
        <button type="button" className={button} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="Uno menos">
          −
        </button>
        <output aria-live="polite" className="w-8 text-center text-xl font-semibold tabular-nums">
          {value}
        </output>
        <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Uno más">
          +
        </button>
      </div>
      {error && <p className="mt-1.5 text-sm text-red-700">{error}</p>}
    </div>
  );
}
