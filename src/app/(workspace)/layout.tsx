import type { ReactNode } from "react";
import { workspaceSession } from "./session";
import { Navigation } from "./navigation";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { user, fallback } = await workspaceSession();
  if (!user) return fallback;

  return (
    <div className="min-h-dvh bg-slate-50/80 lg:pl-64">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">
        Skip to content
      </a>
      <Navigation name={[user.first_name, user.last_name].filter(Boolean).join(" ")} email={user.email} />
      <main id="content" className="mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-8 sm:py-10 xl:px-12">
        {children}
      </main>
    </div>
  );
}
