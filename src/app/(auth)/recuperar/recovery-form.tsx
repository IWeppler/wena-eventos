"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createSupabaseBrowserClient } from "@/shared/supabase/browser";
import { platformButton, platformInput } from "@/shared/ui/platform-styles";

const expired = "El enlace venció o ya se usó. Pedí uno nuevo para cambiar tu contraseña.";
type RecoveryMode = "loading" | "request" | "update";
type Feedback = { text: string; error?: boolean };

async function openRecoverySession(): Promise<{ mode: RecoveryMode; email?: string; feedback?: Feedback }> {
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("type") === "recovery" ? url.searchParams.get("token_hash") : null;
  const accessToken = hash.get("type") === "recovery" ? hash.get("access_token") : null;
  const refreshToken = accessToken ? hash.get("refresh_token") : null;
  const invalidLink = hash.has("error_code") || url.searchParams.has("error_code");
  if (!code && !tokenHash && !accessToken && !invalidLink) return { mode: "request" };

  // Los tokens de recuperación se consumen una sola vez y salen de la barra de direcciones.
  window.history.replaceState(window.history.state, "", url.pathname);
  const client = createSupabaseBrowserClient();
  const result = client && (code ? await client.auth.exchangeCodeForSession(code)
    : tokenHash ? await client.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })
    : accessToken && refreshToken ? await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
    : null);
  if (result?.data.session && !result.error) return { mode: "update", email: result.data.session.user.email };
  return { mode: "request", feedback: { text: expired, error: true } };
}

export function RecoveryForm() {
  const [mode, setMode] = useState<RecoveryMode>("loading");
  const [recoveryEmail, setRecoveryEmail] = useState<string>();
  const [feedback, setFeedback] = useState<Feedback>();
  const [pending, setPending] = useState(false);
  const recovery = useRef<ReturnType<typeof openRecoverySession> | null>(null);

  useEffect(() => {
    let active = true;
    recovery.current ??= openRecoverySession().catch(() => ({ mode: "request", feedback: { text: expired, error: true } }));
    void recovery.current.then((state) => {
      if (!active) return;
      setMode(state.mode);
      setRecoveryEmail(state.email);
      setFeedback(state.feedback);
    });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const client = createSupabaseBrowserClient();
    if (!client) {
      setFeedback({ text: "La recuperación todavía no está configurada.", error: true });
      return;
    }

    setPending(true);
    setFeedback(undefined);
    try {
      if (mode === "request") {
        const email = String(form.get("email") ?? "").trim();
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: new URL("/recuperar", window.location.origin).href });
        setFeedback(error
          ? { text: "No pudimos enviar el enlace. Volvé a intentar en unos minutos.", error: true }
          : { text: "Si el correo tiene una cuenta, vas a recibir un enlace para cambiar tu contraseña." });
        return;
      }

      const password = String(form.get("password") ?? "");
      if (password !== form.get("confirmPassword")) {
        setFeedback({ text: "Las contraseñas tienen que coincidir.", error: true });
        return;
      }
      const { error } = await client.auth.updateUser({ password });
      if (error) {
        const text = error.code === "same_password" ? "Elegí una contraseña distinta de la anterior."
          : error.code === "weak_password" ? "Elegí una contraseña más segura."
          : "No pudimos cambiar la contraseña. Probá de nuevo o pedí otro enlace.";
        setFeedback({ text, error: true });
        return;
      }
      window.location.replace("/mis-eventos");
    } catch {
      setFeedback({ text: "No pudimos conectar con Wena. Volvé a intentar.", error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="mb-6 mt-5 font-display text-4xl font-semibold">{mode === "update" ? "Elegí una contraseña nueva" : "Recuperá tu contraseña"}</h1>
      {mode === "update" && recoveryEmail && <p className="mb-5 text-sm text-tinta-suave">Vas a cambiar la contraseña de <strong>{recoveryEmail}</strong>.</p>}
      {mode === "loading" ? <p role="status" className="text-sm text-tinta-suave">Abriendo recuperación…</p> : (
        <form key={mode} onSubmit={submit} className="grid gap-4">
          {mode === "request" ? (
            <label className="text-sm font-medium">Correo electrónico
              <input name="email" type="email" autoComplete="email" required maxLength={254} className={platformInput} />
            </label>
          ) : (
            <>
              <label className="text-sm font-medium">Contraseña nueva
                <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={platformInput} />
              </label>
              <label className="text-sm font-medium">Repetí la contraseña
                <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={platformInput} />
              </label>
            </>
          )}
          {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-red-700" : "text-sm text-tinta-suave"}>{feedback.text}</p>}
          <button type="submit" disabled={pending} className={platformButton}>
            {pending ? "Un momento…" : mode === "request" ? "Enviar enlace" : "Guardar contraseña"}
          </button>
        </form>
      )}
    </>
  );
}
