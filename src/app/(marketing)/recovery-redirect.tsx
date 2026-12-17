"use client";

import { useEffect } from "react";

export function RecoveryRedirect() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    if (hash.get("type") === "recovery") window.location.replace(`/recuperar${url.hash}`);
  }, []);

  return null;
}
