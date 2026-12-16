import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

// Run the calculation module on Node 20 without adding a TypeScript test loader.
const source = readFileSync(new URL("../src/features/dashboard/analytics.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
});
const { summarize, localDay } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("empty accounts have no conversion denominator", () => {
  const result = summarize([], "all", "2024-03-01");
  assert.equal(result.total, 0);
  assert.equal(result.interviewRate, null);
  assert.equal(result.offerRate, null);
  for (const key of ["breakdown", "activity", "recent", "followUps"]) assert.deepEqual(result[key], []);
});

test("stage snapshots count exact aliases, preserve other labels and include undated records", () => {
  const entries = [" Interview_Scheduled ", "offer-received", "Applied", "Rejected", "Offer declined", null, "On hold", "On hold"]
    .map((status, id) => ({ id, status }));
  const result = summarize(entries, "all", "2024-03-01");
  assert.equal(result.undated, 8);
  assert.deepEqual(result.activity, []);
  assert.equal(result.waiting, 1);
  assert.equal(result.rejected, 1);
  assert.equal(result.interviewRate, 1 / 8);
  assert.equal(result.offerRate, 1 / 8);
  const labels = new Map(result.breakdown);
  assert.equal(labels.get("On hold"), 2);
  assert.equal(labels.get("No status"), 1);
  assert.equal(labels.get("Offer declined"), 1);
});

test("rolling periods include today and the first day across leap day and exclude future and undated entries", () => {
  assert.equal(localDay(new Date(2024, 2, 1, 23, 59)), "2024-03-01");
  const entries = Array.from({ length: 92 }, (_, id) => ({
    id, applied_date: new Date(Date.UTC(2024, 2, 2 - id)).toISOString().slice(0, 10),
  }));
  entries.push({ id: 100 });
  for (const range of [7, 30, 90]) {
    const result = summarize(entries, range, "2024-03-01");
    assert.equal(result.total, range);
    assert.equal(result.activity[0].start, entries[range].applied_date);
    assert.equal(result.activity.at(-1).end, "2024-03-01");
    assert.equal(result.activity.reduce((sum, bar) => sum + bar.count, 0), range);
    assert.deepEqual(result.recent.map(entry => entry.id), [1, 2, 3, 4, 5]);
  }
});

test("follow-ups remain visible outside the selected application period", () => {
  const entries = ["2025-01-01", null, "2024-12-30", "2024-12-31"]
    .map((follow_up_date, id) => ({ id, follow_up_date, applied_date: "2023-01-01" }));
  const result = summarize(entries, 7, "2024-12-31");
  assert.equal(result.total, 0);
  assert.deepEqual(result.followUps.map(row => row.timing), ["Overdue", "Today", "Upcoming"]);
});

test("all-time activity counts every page and includes empty intervals", () => {
  const entries = Array.from({ length: 501 }, (_, id) => ({ id, applied_date: id ? "2025-02-01" : "2021-01-01" }));
  const result = summarize(entries, "all", "2025-02-01");
  assert.equal(result.total, 501);
  assert.equal(result.activity[0].count, 1);
  assert.equal(result.activity[1].count, 0);
  assert.equal(result.activity.at(-1).count, 500);
  assert.equal(result.recent[0].id, 500);
});
