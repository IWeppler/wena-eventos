"use client";

import { useActionState, type ReactNode } from "react";
import { platformButton } from "./platform-styles";

export type FormState = { message: string; success?: boolean } | null;

export function PlatformForm({ action, label, children }: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  label: string;
  children: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, null);
  return (
    <form action={submit} className="grid gap-4">
      {children}
      {state && (
        <p role={state.success ? "status" : "alert"} className={state.success ? "text-tinta-suave" : "text-red-700"}>
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={platformButton}>
        {pending ? "Un momento…" : label}
      </button>
    </form>
  );
}
