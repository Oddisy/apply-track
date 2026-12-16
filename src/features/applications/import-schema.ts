import { applicationInput, type ApplicationValues } from "./schema";
import type { Application } from "./schema";
import type { Company } from "@/features/companies/schema";

export const columns = ["company", "job_title", "status", "applied_date", "follow_up_date", "job_url", "notes"] as const;
export type ImportRow = { line: number; values: ApplicationValues; companyName: string };
export type PreviewRow = { line: number; cells: Record<string, string>; errors: string[]; duplicate: boolean; companyId?: number; valid: boolean };

export function normalizeName(value: string) { return value.trim().replace(/\s+/g, " ").toLocaleLowerCase(); }
export function duplicateKey(value: Pick<ApplicationValues, "company" | "job_title" | "applied_date">, companyName: string) {
  return [normalizeName(companyName), normalizeName(value.job_title), value.applied_date ?? ""].join("|");
}
export function validateImportRows(rows: Record<string, unknown>[], companies: Company[], applications: Application[]) {
  const names = new Map(companies.map(company => [normalizeName(company.name), company]));
  const keys = new Set(applications.map(app => app.company && app.job_title
    ? duplicateKey({ company: app.company, job_title: app.job_title, applied_date: app.applied_date ?? "" }, companies.find(c => c.id === app.company)?.name ?? String(app.company)) : ""));
  return rows.map((cells, index): PreviewRow => {
    const clean: Record<string, string> = {};
    for (const column of columns) clean[column] = String(cells[column] ?? "").trim();
    const company = names.get(normalizeName(clean.company));
    const errors: string[] = [];
    const parsed = applicationInput.safeParse({ ...clean, company: company?.id ?? 1 });
    if (!clean.company) errors.push("Company is required.");
    if (!parsed.success) errors.push(...parsed.error.issues.filter(issue => issue.path[0] !== "company").map(issue => `${String(issue.path[0])}: ${issue.message}`));
    const candidate = parsed.success ? parsed.data : null;
    const key = candidate ? duplicateKey(candidate, clean.company) : "";
    const duplicate = !!key && keys.has(key);
    if (key) keys.add(key);
    return { line: index + 2, cells: clean, errors, duplicate, companyId: company?.id, valid: errors.length === 0 && !duplicate };
  });
}
