import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";
import { withWorkspace, privateJson, type Workspace } from "@/features/auth/workspace-server";
import { reply } from "@/features/auth/http";
import { company, companyInput } from "./schema";

const record = company.extend({ owner: z.string().min(1) });
const pages = z.number().int().nonnegative();
const list = z.union([
  z.object({ data: z.array(record), total_pages: pages }),
  z.object({ items: z.array(record), total_pages: pages }),
]);

const path = "/entities/company/items";

export async function ownedCompany(workspace: Workspace, id: number) {
  if (!Number.isSafeInteger(id) || id < 1) return failure(400);
  const existing = await workspace.call(path + "/" + id);
  if (existing.status !== 200) return failure(existing.status);
  const parsed = record.safeParse(await existing.json());
  if (!parsed.success || parsed.data.id !== id) return failure(502);
  if (parsed.data.owner !== String(workspace.userId)) return failure(404);
  return company.parse(parsed.data);
}

function failure(status: number) {
  switch (status) {
    case 400: return reply(400, "Check the company details and try again.");
    case 401: return reply(401, "Please sign in again.");
    case 403: return reply(403, "You don’t have permission to perform this operation.");
    case 404: return reply(404, "Company not found.");
    case 429: return reply(429, "Too many requests. Please try again later.");
    default: return reply(502, "The company service returned an unexpected response.");
  }
}

async function execute(workspace: Workspace, request: Request, id?: string) {
  const owner = String(workspace.userId);
  const call = (suffix: string, method?: string, body?: object) =>
    workspace.call(path + suffix, method, body);

  if (id === undefined && request.method === "GET") {
    // Fetch every owner-filtered page so search and counts span the entire directory.
    const records = new Map<number, z.infer<typeof company>>();
    let page = 1;
    for (;;) {
      const params = new URLSearchParams({
        owner, page: String(page), pageSize: "500", sortBy: "id", sortDirection: "desc",
      });
      const result = await call("?" + params);
      if (result.status !== 200) return failure(result.status);
      const parsed = list.safeParse(await result.json());
      if (!parsed.success) return failure(502);
      const batch = parsed.data;
      const rows = "data" in batch ? batch.data : batch.items;
      const before = records.size;
      for (const row of rows) {
        if (row.owner !== owner) return failure(403);
        records.set(row.id, company.parse(row));
      }
      if (page >= batch.total_pages) break;
      if (records.size === before) return failure(502);
      page++;
    }
    return privateJson([...records.values()]);
  }

  if (id !== undefined) {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return failure(400);
    const existing = await ownedCompany(workspace, Number(id));
    if (existing instanceof Response) return existing;
    if (request.method === "GET") return privateJson(existing);
    if (request.method === "DELETE") {
      const deleted = await call("/" + id, "DELETE");
      return deleted.status === 204
        ? new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store" } })
        : failure(deleted.status);
    }
  }

  const input = companyInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return failure(400);
  if (id === undefined) {
    const created = await call("", "POST", { name: input.data.name, owner });
    if (created.status !== 201) return failure(created.status);
    // Re-fetch the list for generated IDs and timestamps; a 201 can have no body.
    return reply(201);
  }

  // Anythink PUT changes only supplied fields. Never write the owner on edit.
  const updated = await call("/" + id, "PUT", { name: input.data.name });
  return updated.status === 200 || updated.status === 204 ? reply() : failure(updated.status);
}

export function companyRequest(request: Request, id?: string) {
  return withWorkspace(request, workspace => execute(workspace, request, id));
}
