import type { ReactNode } from "react";
import { BriefcaseBusiness } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md space-y-7">
        <div className="flex items-center justify-center gap-2.5 text-xl font-semibold tracking-tight">
          <span className="rounded-lg bg-primary p-2 text-primary-foreground">
            <BriefcaseBusiness className="size-5" aria-hidden="true" />
          </span>
          ApplyTrack
        </div>
        <Card className="gap-7 sm:pt-8">{children}</Card>
      </div>
    </main>
  );
}
