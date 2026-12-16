import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { workspaceSession } from "../session";
import { PageHeader } from "../page-header";

export const metadata = { title: "Overview | ApplyTrack" };

export default async function Dashboard() {
  const { user, fallback } = await workspaceSession();
  if (!user) return fallback;

  return (
    <>
      <PageHeader title="Overview" description={<>Welcome back, {user.first_name}.</>} />
      <section className="relative isolate overflow-hidden rounded-2xl border bg-card p-6 shadow-xs sm:p-10">
        <div className="max-w-sm space-y-4">
          <span className="inline-flex rounded-xl bg-accent p-3 text-primary"><Building2 aria-hidden /></span>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Your company directory</h2>
          <p className="text-sm leading-6 text-muted-foreground">
            Keep the companies you’re interested in together so you can find them when you’re ready to apply.
          </p>
          <Button asChild className="mt-2"><Link href="/companies">View companies <ArrowRight /></Link></Button>
        </div>
        <svg aria-hidden viewBox="0 0 360 250" className="absolute right-5 bottom-0 -z-10 hidden w-[38%] max-w-sm text-indigo-600 md:block">
          <circle cx="190" cy="162" r="136" fill="#eef2ff" />
          <circle cx="252" cy="87" r="28" fill="#fcdca4" />
          <path d="M15 250V155h56v-40h52v135M222 250V135h80v46h38v69" fill="#c7d2fe" />
          <path d="M107 250V68l82-28v210" fill="#6366f1" />
          <path d="M189 40l42 27v183h-42" fill="#4338ca" />
          <path d="M53 250V145h83v105M198 250V123h77v127" fill="white" stroke="currentColor" strokeWidth="2" />
          {[0, 1, 2, 3].map(i => <g key={i} transform={`translate(0 ${i * 20})`}>
            <path d="M68 164h54M212 143h51" stroke="#a5b4fc" strokeWidth="8" strokeDasharray="9 7" />
            <path d="M120 79h58" stroke="white" strokeWidth="5" strokeDasharray="5 8" />
          </g>)}
          <path d="M28 250v-28m270 28v-48" stroke="#312e81" strokeWidth="3" />
          <g fill="#818cf8"><ellipse cx="28" cy="209" rx="15" ry="24"/><ellipse cx="298" cy="191" rx="20" ry="33"/></g>
        </svg>
      </section>
    </>
  );
}
