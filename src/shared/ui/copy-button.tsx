"use client";

import { useEffect, useState } from "react";

type CopyButtonProps = {
  value: string;
  label: string;
  className?: string;
  disabled?: boolean;
  onCopyError?: () => void;
};

/** Copia al portapapeles y confirma con "Copiado" durante 2 segundos. */
export function CopyButton({ value, label, className = "", disabled, onCopyError }: CopyButtonProps) {
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const copied = !disabled && copiedValue === value;

  useEffect(() => {
    if (copiedValue === null) return;
    const id = setTimeout(() => setCopiedValue(null), 2000);
    return () => clearTimeout(id);
  }, [copiedValue]);

  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopiedValue(value);
        } catch {
          onCopyError?.();
        }
      }}
    >
      <span aria-live="polite">{copied ? "Copiado" : label}</span>
    </button>
  );
}
