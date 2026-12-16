import { BriefcaseBusiness } from "lucide-react";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        <span className="rounded-xl bg-primary p-2.5 text-primary-foreground">
          <BriefcaseBusiness aria-hidden="true" className="size-6 sm:size-7" />
        </span>
        ApplyTrack
      </h1>
    </main>
  );
}
