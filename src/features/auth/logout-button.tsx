"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitAuth } from "./submit";
import { useSessionChange } from "@/app/query-provider";

export function LogoutButton() {
  const changeSession = useSessionChange();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setBusy(true);
    setError("");
    const result = await submitAuth("logout");
    if (result.error) {
      setError(result.error);
      setBusy(false);
      return;
    }
    changeSession("/login");
  }

  return (
    <div className="space-y-2">
      <Button variant="outline" disabled={busy} onClick={logout}>
        <LogOut />{busy ? "Signing out…" : "Sign out"}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
