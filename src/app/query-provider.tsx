"use client";

import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState, type ReactNode } from "react";

let changes: BroadcastChannel | undefined;

export function useSessionChange() {
  const client = useQueryClient();
  return useCallback((destination: "/dashboard" | "/login") => {
    client.clear();
    changes?.postMessage("changed");
    window.location.replace(destination);
  }, [client]);
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient());

  useEffect(() => {
    function reset() {
      client.clear();
      window.location.reload();
    }
    function restored(event: PageTransitionEvent) {
      if (event.persisted) reset();
    }
    if ("BroadcastChannel" in window) {
      changes = new BroadcastChannel("applytrack-session");
      changes.onmessage = reset;
    }
    window.addEventListener("pageshow", restored);
    return () => {
      changes?.close();
      changes = undefined;
      window.removeEventListener("pageshow", restored);
    };
  }, [client]);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
