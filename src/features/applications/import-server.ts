import "server-only";
import { z } from "zod";
import { withWorkspace, privateJson, type Workspace } from "@/features/auth/workspace-server";
import { company, companyInput } from "@/features/companies/schema";
import { application, applicationInput } from "./schema";

const ownerRecord = company.extend({ owner: z.string().min(1) });
const envelope = z.union([z.object({ data: z.array(ownerRecord), total_pages: z.number().int().nonnegative() }), z.object({ items: z.array(ownerRecord), total_pages: z.number().int().nonnegative() })]);
const payload = z.object({ rows: z.array(z.object({ line: z.number().int().positive(), company_name: z.string().trim().min(1), application: z.unknown() })).max(200) });
const norm = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
const calendarDate = z.preprocess(value => typeof value === "string" && value.length === 19 && value.endsWith("T00:00:00") ? value.slice(0, 10) : value, application.shape.applied_date);
const ownedApplication = application.extend({
  owner: z.string().min(1), applied_date: calendarDate,
  company: z.union([z.number().int().positive(), z.object({ id: z.number().int().positive() }).transform(item => item.id)]).nullish(),
});
const appEnvelope = z.union([
  z.object({ data: z.array(ownedApplication), total_pages: z.number().int().nonnegative() }),
  z.object({ items: z.array(ownedApplication), total_pages: z.number().int().nonnegative() }),
]);

async function companies(workspace: Workspace) {
  const result = new Map<string, z.infer<typeof company>>();
  for (let page = 1; ; page++) {
    const response = await workspace.call("/entities/company/items?" + new URLSearchParams({ owner: String(workspace.userId), page: String(page), pageSize: "500", sortBy: "id", sortDirection: "desc" }));
    if (response.status !== 200) throw new Error("Company directory unavailable.");
    const parsed = envelope.safeParse(await response.json());
    if (!parsed.success) throw new Error("Company directory unavailable.");
    const batch = parsed.data, records = "data" in batch ? batch.data : batch.items;
    for (const row of records) {
      if (row.owner !== String(workspace.userId)) throw new Error("Company ownership could not be verified.");
      result.set(norm(row.name), company.parse(row));
    }
    if (page >= batch.total_pages) break;
    if (records.length === 0) throw new Error("Company directory paging could not be verified.");
  }
  return result;
}

async function existingApplications(workspace: Workspace, directory: Map<string, z.infer<typeof company>>) {
  const result = new Set<string>(), owner = String(workspace.userId);
  for (let page = 1; ; page++) {
    const response = await workspace.call("/entities/application/items?" + new URLSearchParams({ owner, page: String(page), pageSize: "500", sortBy: "id", sortDirection: "desc" }));
    if (response.status !== 200) throw new Error("Application directory unavailable.");
    const parsed = appEnvelope.safeParse(await response.json());
    if (!parsed.success) throw new Error("Application directory unavailable.");
    const batch = parsed.data, records = "data" in batch ? batch.data : batch.items;
    for (const row of records) {
      if (row.owner !== owner) throw new Error("Application ownership could not be verified.");
      if (row.company && row.job_title) {
        const companyName = [...directory.entries()].find(([, c]) => c.id === row.company)?.[0] ?? String(row.company);
        result.add([companyName, norm(row.job_title), row.applied_date ?? ""].join("|"));
      }
    }
    if (page >= batch.total_pages) break;
    if (records.length === 0) throw new Error("Application directory paging could not be verified.");
  }
  return result;
}

export function applicationImportRequest(request: Request) {
  return withWorkspace(request, async workspace => {
    const body = payload.safeParse(await request.json().catch(() => null));
    if (!body.success) return Response.json({ error: "Import must contain at most 200 valid rows." }, { status: 400 });
    const directory = await companies(workspace);
    const seen = await existingApplications(workspace, directory);
    const results: { line: number; status: "imported" | "failed" | "skipped"; error?: string }[] = [];
    for (const row of body.data.rows) {
      const parsed = applicationInput.safeParse(row.application);
      if (!parsed.success) { results.push({ line: row.line, status: "failed", error: "Application fields failed server validation." }); continue; }
      const duplicateKey = [norm(row.company_name), norm(parsed.data.job_title), parsed.data.applied_date ?? ""].join("|");
      if (seen.has(duplicateKey)) { results.push({ line: row.line, status: "skipped", error: "Duplicate application." }); continue; }
      seen.add(duplicateKey);
      try {
        let match = directory.get(norm(row.company_name));
        if (!match) {
          const input = companyInput.safeParse({ name: row.company_name });
          if (!input.success) throw new Error("Company name is invalid.");
          const createdCompany = await workspace.call("/entities/company/items", "POST", { name: input.data.name, owner: String(workspace.userId) });
          if (createdCompany.status !== 201) throw new Error("Could not create company.");
          const fresh = await companies(workspace);
          match = fresh.get(norm(input.data.name));
          if (!match) throw new Error("Created company could not be verified.");
          fresh.forEach((value, key) => directory.set(key, value));
        }
        const created = await workspace.call("/entities/application/items", "POST", { ...parsed.data, company: match.id, owner: String(workspace.userId) });
        if (created.status !== 201) throw new Error("Application service rejected this row.");
        results.push({ line: row.line, status: "imported" });
      } catch (error) { results.push({ line: row.line, status: "failed", error: error instanceof Error ? error.message : "Import failed." }); }
    }
    return privateJson({ results });
  });
}
