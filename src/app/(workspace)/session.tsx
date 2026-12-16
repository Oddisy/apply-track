import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { currentUser, refreshToken } from "@/features/auth/server";
import { RestoreSession } from "@/features/auth/restore-session";
import { LogoutButton } from "@/features/auth/logout-button";

// Deduplicate profile lookups only within a single server render.
export const workspaceSession = cache(async () => {
  const user = await currentUser();
  if (!user) {
    if (await refreshToken()) return { fallback: <RestoreSession /> };
    redirect("/login");
  }
  if (user === "unavailable") {
    return { fallback: (
      <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
        <p role="alert">We couldn’t verify your session. Refresh the page to try again.</p>
        <LogoutButton />
      </main>
    ) };
  }
  return { user };
});
