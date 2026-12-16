"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight, BriefcaseBusiness, Building2, CalendarClock, CircleX, Clock3,
  Gift, MessagesSquare, type LucideIcon,
} from "lucide-react";
import { useSessionChange } from "@/app/query-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { applicationOptions } from "@/features/applications/client";
import type { Application } from "@/features/applications/schema";
import { companyOptions } from "@/features/companies/client";
import { localDay, stages, summarize, type RangeDays } from "./analytics";

type Summary = ReturnType<typeof summarize>;
const panel = "min-w-0 rounded-xl border bg-card shadow-xs";
const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const calendar = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const displayDate = (date: string) => calendar.format(new Date(date));

function Metrics({ data, companies }: { data: Summary; companies: number }) {
  const cards: [string, number, LucideIcon, string][] = [
    ["Total applications", data.total, BriefcaseBusiness, "bg-indigo-50 text-primary"],
    ["Awaiting response", data.waiting, Clock3, "bg-amber-50 text-amber-800"],
    ["Interviews", data.interviews, MessagesSquare, "bg-sky-50 text-sky-700"],
    ["Offers received", data.offers, Gift, "bg-emerald-50 text-emerald-700"],
    ["Rejected", data.rejected, CircleX, "bg-rose-50 text-rose-700"],
    ["Total companies", companies, Building2, "bg-violet-50 text-violet-700"],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {cards.map(([label, count, Icon, color]) => (
        <div key={label} className={panel + " flex flex-col justify-between gap-2 p-4"}>
          <dt className="flex flex-col items-start gap-3 text-sm font-medium text-muted-foreground">
            <span className={"rounded-lg p-2 " + color}><Icon aria-hidden className="size-4" /></span>{label}
          </dt>
          <dd className="text-2xl font-semibold tracking-tight tabular-nums">{count.toLocaleString()}</dd>
        </div>
      ))}
    </dl>
  );
}

function Activity({ data }: { data: Summary }) {
  const bars = data.activity;
  const peak = Math.max(1, ...bars.map(bar => bar.count));
  return (
    <section className={panel + " p-5"}>
      <h2 className="font-semibold">Application activity</h2>
      {bars.length ? (
        <>
          <p className="mt-1 text-xs text-muted-foreground">
            {displayDate(bars[0].start)} – {displayDate(bars[bars.length - 1].end)}
          </p>
          <ol className="mt-5 flex gap-1 sm:gap-3" aria-label="Applications by date applied">
            {bars.map(({ start, end, count }) => {
              const label = displayDate(start) + (start === end ? "" : " – " + displayDate(end));
              return (
                <li key={start} className="min-w-0 flex-1 text-center text-xs" title={label + " · " + count}>
                  <span className="sr-only">{label}, {count} applications</span>
                  <div aria-hidden className="flex h-36 flex-col items-center justify-end gap-1 border-b bg-linear-to-t from-indigo-50/60 to-transparent">
                    <span className="font-semibold tabular-nums">{count}</span>
                    <div className="w-3/5 max-w-11 rounded-t-md bg-indigo-600"
                      style={{ height: count ? Math.max(2, 116 * count / peak) : 0 }} />
                  </div>
                  <span aria-hidden className="mt-2 block text-muted-foreground">
                    {displayDate(start).slice(0, -5)}
                  </span>
                </li>
              );
            })}
          </ol>
          {bars[0].start !== bars[0].end && (
            <p className="mt-2 text-xs text-muted-foreground">Labels show the start of each period.</p>
          )}
        </>
      ) : <p className="py-8 text-sm text-muted-foreground">Add application dates to see activity.</p>}
      <dl className="mt-5 grid grid-cols-2 gap-4 border-t pt-4">
        {([["Interview", data.interviewRate], ["Offer", data.offerRate]] as const).map(([label, rate]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label} conversion</dt>
            <dd className="mt-1 text-xl font-semibold">{rate === null ? "—" : percent.format(rate)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Each rate divides the current stage count by all applications in the selected period. Previous stages aren’t recorded.
      </p>
    </section>
  );
}

function Breakdown({ data }: { data: Summary }) {
  return (
    <section className={panel + " flex flex-col gap-5 p-5"}>
      <h2 className="font-semibold">Status breakdown</h2>
      <ul className="max-h-64 space-y-4 overflow-y-auto">
        {data.breakdown.map(([status, count]) => (
          <li key={status}>
            <div className="flex justify-between gap-3 text-sm">
              <span className="wrap-anywhere">{status}</span>
              <span className="shrink-0 font-medium tabular-nums">{count}
                <span className="ml-2 text-xs text-muted-foreground">{percent.format(count / data.total)}</span>
              </span>
            </div>
            <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-indigo-600" style={{ width: percent.format(count / data.total) }} />
            </div>
          </li>
        ))}
      </ul>
      <details className="mt-auto border-t pt-4 text-xs leading-5 text-muted-foreground">
        <summary className="cursor-pointer font-medium text-primary">How statuses are counted</summary>
        <p className="mt-2">Stage totals match these labels regardless of case, spacing, hyphens or underscores.</p>
        <p>Awaiting response includes {stages.waiting.join(", ")}.</p>
        <p>Interviews include {stages.interviews.join(", ")}.</p>
        <p>Offers include {stages.offers.join(", ")}.</p>
        <p>Rejections include {stages.rejected.join(", ")}.</p>
        <p>All other labels and missing statuses still count toward total applications.</p>
      </details>
    </section>
  );
}

function ApplicationRow({ entry, names, timing }: {
  entry: Application; names: Map<number, string>; timing?: string;
}) {
  const date = timing ? entry.follow_up_date : entry.applied_date;
  return (
    <li>
      <Link href={"/applications?edit=" + entry.id} prefetch={false}
        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm hover:bg-accent focus-visible:-outline-offset-2">
        <div className="min-w-0 flex-1 basis-32 wrap-anywhere">
          <p className="font-medium">{entry.job_title || "Untitled application"}</p>
          <p className="mt-1 text-xs text-muted-foreground">{names.get(entry.company ?? 0) ?? "Company unavailable"}</p>
        </div>
        <div className="flex max-w-full flex-col items-end gap-1 text-xs">
          <span className="rounded-md bg-accent px-2 py-1 wrap-anywhere text-accent-foreground">{entry.status?.trim() || "No status"}</span>
          <span className={timing === "Overdue" ? "font-medium text-destructive" : "text-muted-foreground"}>
            {timing && timing + " · "}{date ? <time dateTime={date}>{displayDate(date)}</time> : "No date"}
          </span>
        </div>
      </Link>
    </li>
  );
}

export function DashboardAnalytics({ userId }: { userId: number }) {
  const changeSession = useSessionChange();
  const endSession = () => changeSession("/login");
  const applications = useQuery(applicationOptions(userId, endSession));
  const companies = useQuery(companyOptions(userId, endSession));
  const [range, setRange] = useState<RangeDays>("all");
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(localDay(new Date())), 60_000);
    return () => clearInterval(timer);
  }, []);
  const data = useMemo(() => applications.data && summarize(applications.data, range, today),
    [applications.data, range, today]);

  if (applications.isError || companies.isError) {
    return <section role="alert" className={panel + " space-y-3 p-8 text-center"}>
      <h2 className="font-semibold">Couldn’t load your overview</h2>
      <Button variant="outline" onClick={() => {
        if (applications.isError) void applications.refetch();
        if (companies.isError) void companies.refetch();
      }}>Try again</Button>
    </section>;
  }
  if (!data || !companies.data) return (
    <div role="status" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      <span className="sr-only">Loading overview</span>
      {Array.from({ length: 6 }, (_, i) => <Skeleton className="h-32" key={i} />)}
      <Skeleton className="col-span-full h-72" />
    </div>
  );

  const names = new Map(companies.data.map(company => [company.id, company.name]));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Applications by date applied</h2>
          <p className="mt-1 text-xs text-muted-foreground">Companies and follow-ups always cover all time.</p>
        </div>
        <div role="group" aria-label="Application date range" className="flex flex-wrap rounded-lg border bg-card p-1">
          {([7, 30, 90, "all"] as const).map(days => (
            <Button key={days} size="sm" variant={range === days ? "secondary" : "ghost"} aria-pressed={range === days}
              className="px-2 text-xs aria-pressed:bg-accent aria-pressed:text-primary sm:px-3" onClick={() => setRange(days)}>
              {days === "all" ? "All time" : <><span className="sr-only sm:not-sr-only">Last </span>{days} days</>}
            </Button>
          ))}
        </div>
      </div>
      <Metrics data={data} companies={companies.data.length} />
      {data.undated > 0 && <p className="text-xs text-muted-foreground">
        Without an application date ({data.undated}) · Included in all-time totals only, outside the activity chart.
      </p>}
      {data.total ? (
        <div className="grid gap-5 md:grid-cols-[1.35fr_1fr]">
          <Activity data={data} />
          <Breakdown data={data} />
        </div>
      ) : (
        <section role="status" className={panel + " space-y-2 px-4 py-10 text-center"}>
          <BriefcaseBusiness aria-hidden className="mx-auto mb-3 text-primary" />
          <h2 className="font-semibold">{applications.data?.length ? "No applications in this period" : "No applications yet"}</h2>
          <p className="text-sm text-muted-foreground">{applications.data?.length
            ? "Choose a longer range to see more applications." : "Add your first application to see activity and conversion rates."}</p>
        </section>
      )}
      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className={panel}>
          <h2 className="flex items-center gap-2 border-b p-5 font-semibold"><CalendarClock aria-hidden className="size-4 text-primary" />Follow-ups</h2>
          {data.followUps.length ? <ul className="max-h-96 divide-y overflow-y-auto">
            {data.followUps.map(({ entry, timing }) => <ApplicationRow key={entry.id} entry={entry} names={names} timing={timing} />)}
          </ul> : <p className="p-5 text-sm text-muted-foreground">No follow-ups scheduled.</p>}
        </section>
        <section className={panel}>
          <h2 className="border-b p-5 font-semibold">Recent applications</h2>
          {data.recent.length ? <ul className="divide-y">
            {data.recent.map(entry => <ApplicationRow key={entry.id} entry={entry} names={names} />)}
          </ul> : <p className="p-5 text-sm text-muted-foreground">No applications to show.</p>}
          <Link href="/applications" className="flex items-center gap-2 border-t px-5 py-4 text-sm font-medium text-primary hover:underline">
            View all applications <ArrowRight aria-hidden className="size-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
