import type { Application } from "@/features/applications/schema";

export type RangeDays = 7 | 30 | 90 | "all";

export const stages = {
  waiting: ["applied", "submitted", "pending", "awaiting response", "waiting for response"],
  interviews: ["interview", "interviewing", "interview scheduled", "interview stage"],
  offers: ["offer", "offered", "offer received"],
  rejected: ["rejected", "unsuccessful"],
};

const day = 86_400_000;
// ISO calendar days are equally spaced in UTC, including across local DST changes.
const ordinal = (date: string) => Date.parse(date) / day;
const iso = (value: number) => new Date(value * day).toISOString().slice(0, 10);

export function localDay(now: Date) {
  return iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / day);
}

function activity(dates: string[], first: number, last: number) {
  if (!dates.length) return [];
  const width = Math.ceil((last - first + 1) / 7);
  const buckets = Array.from({ length: Math.ceil((last - first + 1) / width) }, (_, index) => {
    const start = first + index * width;
    return { start: iso(start), end: iso(Math.min(last, start + width - 1)), count: 0 };
  });
  for (const date of dates) buckets[Math.floor((ordinal(date) - first) / width)].count++;
  return buckets;
}

export function summarize(entries: Application[], range: RangeDays, today: string) {
  const start = range === "all" ? null : iso(ordinal(today) - range + 1);
  const selected = entries.filter(({ applied_date: date }) => !start || (date && date >= start && date <= today));
  const total = selected.length;
  const counts = { waiting: 0, interviews: 0, offers: 0, rejected: 0 };
  const statuses = new Map<string, number>();
  const dates: string[] = [];
  for (const entry of selected) {
    const status = entry.status?.trim() || "No status";
    statuses.set(status, (statuses.get(status) ?? 0) + 1);
    const normalized = status.toLowerCase().replace(/[\s_-]+/g, " ");
    for (const stage of Object.keys(stages) as (keyof typeof stages)[]) {
      if (stages[stage].includes(normalized)) counts[stage]++;
    }
    if (entry.applied_date) dates.push(entry.applied_date);
  }
  dates.sort();
  const followUps = entries.flatMap(entry => {
    const date = entry.follow_up_date;
    if (!date) return [];
    return [{ entry, date, timing: date < today ? "Overdue" : date === today ? "Today" : "Upcoming" }];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.entry.id - b.entry.id);

  return {
    ...counts, total, followUps,
    interviewRate: total ? counts.interviews / total : null,
    offerRate: total ? counts.offers / total : null,
    breakdown: [...statuses].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)),
    activity: dates.length ? activity(dates, ordinal(start ?? dates[0]), ordinal(start ? today : dates[dates.length - 1])) : [],
    undated: entries.filter(entry => !entry.applied_date).length,
    recent: selected.sort((a, b) => (b.applied_date || "").localeCompare(a.applied_date || "") || b.id - a.id).slice(0, 5),
  };
}
