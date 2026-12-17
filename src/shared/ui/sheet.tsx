"use client";

import { useEffect, useRef, type ReactNode } from "react";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
};

/**
 * Hoja que sube desde abajo (en celular) o diálogo centrado (en pantallas grandes).
 * Usa <dialog> nativo: foco atrapado, Escape para cerrar y fondo inerte sin código extra.
 * Los estilos y la animación están en globals.css (.sheet).
 */
export function Sheet({ open, onClose, labelledBy, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className="sheet"
      onClose={onClose}
      // Tocar el fondo oscuro cierra.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div aria-hidden className="mx-auto -mt-2 mb-4 h-1.5 w-10 rounded-full bg-current/15 sm:hidden" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 grid size-10 place-items-center rounded-full text-2xl leading-none hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-current"
        >
          ×
        </button>
        {children}
      </div>
    </dialog>
  );
}
