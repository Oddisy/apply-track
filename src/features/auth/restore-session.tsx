"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { submitAuth } from "./submit";
import { useSessionChange } from "@/app/query-provider";

export function RestoreSession() {
  const client = useQueryClient();
  const changeSession = useSessionChange();
  const pending = useRef<ReturnType<typeof submitAuth> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    client.clear();
    pending.current ??= submitAuth("refresh");
    pending.current.then(({ status, error }) => {
      if (!active) return;
      if (status === 401) changeSession("/login");
      else if (error) setError(error);
      else window.location.replace("/dashboard");
    });
    return () => { active = false; };
  }, [client, changeSession]);

  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <Button onClick={() => window.location.reload()}>Try again</Button>
          <a href="/login" className="text-primary underline">Sign in again</a>
        </>
      ) : <p role="status">Checking your session…</p>}
    </main>
  );
}
