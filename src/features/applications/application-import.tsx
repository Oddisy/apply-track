"use client";

import { useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Download, FileUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { workspaceClient } from "@/features/auth/workspace-client";
import type { Company } from "@/features/companies/schema";
import type { Application } from "./schema";
import { columns, validateImportRows, type PreviewRow } from "./import-schema";

const template = "company,job_title,status,applied_date,follow_up_date,job_url,notes\nExample Inc,Software Engineer,Applied,2026-01-15,,,";
type Outcome = { line: number; status: "imported" | "failed" | "skipped"; error?: string };
const headerKey = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");

async function readRows(file: File): Promise<Record<string, unknown>[]> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "csv") {
    const result = Papa.parse<Record<string, unknown>>(await file.text(), { header: true, skipEmptyLines: "greedy", transformHeader: headerKey });
    if (result.errors.length) throw new Error(result.errors[0].message);
    return result.data;
  }
  if (extension === "xlsx" || extension === "xls") {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    const first = workbook.Sheets[workbook.SheetNames[0]];
    if (!first) throw new Error("The workbook has no worksheets.");
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(first, { defval: "", raw: false, dateNF: "yyyy-mm-dd" }).map(row =>
      Object.fromEntries(Object.entries(row).map(([key, value]) => [headerKey(key), value])));
  }
  throw new Error("Choose a CSV or Excel .xlsx file.");
}

export function ApplicationImport({ userId, companies, applications, enabled, onComplete }: {
  userId: number; companies: Company[]; applications: Application[]; enabled: boolean; onComplete: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false), [rows, setRows] = useState<PreviewRow[]>([]), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const [outcomes, setOutcomes] = useState<Outcome[] | null>(null), [progress, setProgress] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => validateImportRows(rows.map(row => row.cells), companies, applications), [rows, companies, applications]);
  async function choose(file?: File) {
    if (!file) return;
    setError(""); setOutcomes(null);
    try {
      const data = await readRows(file);
      if (data.length === 0) throw new Error("The file has no data rows.");
      if (data.length > 200) throw new Error("Import up to 200 rows at a time.");
      const normalized = data.map((row, i) => ({ ...Object.fromEntries(columns.map(col => [col, row[col] ?? ""])), __line: i + 2 }));
      setRows(validateImportRows(normalized, companies, applications));
    } catch (reason) { setRows([]); setError(reason instanceof Error ? reason.message : "Could not read this file."); }
  }
  async function importRows() {
    setBusy(true); setError("");
    try {
      const request = workspaceClient(userId, () => window.location.assign("/login"));
      const valid = preview.filter(row => row.valid), result: Outcome[] = [];
      setProgress(0);
      for (let offset = 0; offset < valid.length; offset += 20) {
        const batch = valid.slice(offset, offset + 20).map(row => ({
          line: row.line, company_name: row.cells.company,
          application: { job_title: row.cells.job_title, company: row.companyId ?? 1, status: row.cells.status,
            applied_date: row.cells.applied_date, follow_up_date: row.cells.follow_up_date, job_url: row.cells.job_url, notes: row.cells.notes },
        }));
        const response = await request("applications/import", { method: "POST", body: JSON.stringify({ rows: batch }) });
        const batchResult = await response.json(); result.push(...batchResult.results as Outcome[]);
        setProgress(Math.min(offset + batch.length, valid.length)); setOutcomes([...result]);
      }
      setOutcomes(result); await onComplete();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Import failed."); }
    finally { setBusy(false); }
  }
  const summary = outcomes && { imported: outcomes.filter(item => item.status === "imported").length,
    skipped: outcomes.filter(item => item.status === "skipped").length, failed: outcomes.filter(item => item.status === "failed").length };
  return <>
    <Button variant="outline" disabled={!enabled} onClick={() => { setOpen(true); setRows([]); setOutcomes(null); setError(""); }}><Upload /> Import</Button>
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
      <DialogContent className="max-h-[90dvh] max-w-5xl overflow-y-auto">
        <DialogHeader><DialogTitle>Import applications</DialogTitle><DialogDescription>Upload a CSV or Excel file with up to 200 rows. Review validation and duplicates before importing.</DialogDescription></DialogHeader>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" asChild><a href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`} download="applytrack-applications-template.csv"><Download /> Download CSV template</a></Button>
          <Button variant="outline" onClick={() => input.current?.click()}><FileUp /> Choose file</Button>
          <input ref={input} className="sr-only" type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={event => void choose(event.target.files?.[0])} />
          {rows.length > 0 && <span className="text-sm text-muted-foreground">{rows.length} rows loaded</span>}
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {busy && <div role="progressbar" aria-label="Import progress" aria-valuemin={0} aria-valuemax={preview.filter(row => row.valid).length} aria-valuenow={progress} className="text-sm text-muted-foreground">Importing {progress} of {preview.filter(row => row.valid).length} rows…</div>}
        {summary && <section role="status" className="rounded-md border p-3 text-sm"><strong>{busy ? "Import progress:" : "Import finished:"}</strong> {summary.imported} imported, {summary.skipped} skipped, {summary.failed} failed.
          {outcomes?.filter(item => item.status !== "imported").map(item => <p key={item.line}>Row {item.line}: {item.error}</p>)}
        </section>}
        {preview.length > 0 && <div className="max-h-80 overflow-auto rounded-md border"><Table><TableHeader><TableRow><TableHead>Row</TableHead><TableHead>Company</TableHead><TableHead>Job title</TableHead><TableHead>Status</TableHead><TableHead>Validation</TableHead></TableRow></TableHeader>
          <TableBody>{preview.map(row => <TableRow key={row.line}><TableCell>{row.line}</TableCell><TableCell>{row.cells.company}</TableCell><TableCell>{row.cells.job_title}</TableCell><TableCell>{row.cells.status}</TableCell>
            <TableCell className={row.duplicate || row.errors.length ? "text-destructive" : "text-muted-foreground"}>{row.duplicate ? "Duplicate; will be skipped" : row.errors.length ? row.errors.join(" ") : companies.some(company => company.name.trim().toLowerCase() === row.cells.company.trim().toLowerCase()) ? "Ready" : "Ready; company will be created"}</TableCell></TableRow>)}</TableBody>
        </Table></div>}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>{outcomes ? "Close" : "Cancel"}</Button>
          {!outcomes && <Button disabled={busy || !preview.some(row => row.valid)} onClick={() => void importRows()}>{busy ? `Importing… (${preview.filter(row => row.valid).length} rows)` : `Import ${preview.filter(row => row.valid).length} rows`}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
