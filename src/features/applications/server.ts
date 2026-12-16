import "server-only";

import { z } from "zod";
import { reply } from "@/features/auth/http";
import { privateJson, withWorkspace, type Workspace } from "@/features/auth/workspace-server";
import { ownedCompany } from "@/features/companies/server";
import { application, applicationInput, type Application } from "./schema";

const path = "/entities/application/items";
// Anythink reads date-only fields back as local midnight. Preserve the calendar
// day without a timezone conversion, then validate it with the date-only schema.
const calendarDate = z.preprocess(
  value => typeof value === "string" && value.length === 19 && value.endsWith("T00:00:00")
    ? value.slice(0, 10)
    : value,
  application.shape.applied_date,
);
const record = application.extend({
  owner: z.string().min(1),
  applied_date: calendarDate,
  follow_up_date: calendarDate,
  // Anythink can expand a single relationship. Discard all joined fields except its ID.
  company: z.union([
    z.number().int().positive(),
    z.object({ id: z.number().int().positive() }).transform(value => value.id),
  ]).nullish(),
});
const paging = { page: z.number().int().nonnegative(), total_pages: z.number().int().nonnegative() };
const collection = z.union([
  z.object({ ...paging, data: z.array(record) }),
  z.object({ ...paging, items: z.array(record) }),
]);

function failure(status: number) {
  switch (status) {
    case 400: return reply(400, "Check the application details, including the status and dates.");
    case 401: return reply(401, "Please sign in again.");
    case 403: return reply(403, "You don’t have permission to perform this operation.");
    case 404: return reply(404, "Application not found.");
    case 429: return reply(429, "Too many requests. Please try again later.");
    default: return reply(502, "The application service returned an unexpected response.");
  }
}

async function list(workspace: Workspace) {
  const owner = String(workspace.userId);
  const entries = new Map<number, Application>();
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({
      owner, page: String(page), pageSize: "500", sortBy: "id", sortDirection: "desc",
    });
    const response = await workspace.call(path + "?" + params);
    if (response.status !== 200) return failure(response.status);
    const parsed = collection.safeParse(await response.json());
    if (!parsed.success) return failure(502);
    const batch = parsed.data;
    const rows = "data" in batch ? batch.data : batch.items;
    const before = entries.size;
    for (const row of rows) {
      if (row.owner !== owner) return failure(403);
      entries.set(row.id, application.parse(row));
    }
    if (page >= batch.total_pages) break;
    if (entries.size === before) return failure(502);
  }
  return privateJson([...entries.values()]);
}

export function applicationRequest(request: Request, id?: string) {
  return withWorkspace(request, async workspace => {
    const owner = String(workspace.userId);
    if (id === undefined && request.method === "GET") return list(workspace);

    let previous: Application | undefined;
    if (id !== undefined) {
      if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return failure(400);
      const existing = await workspace.call(path + "/" + id);
      if (existing.status !== 200) return failure(existing.status);
      const parsed = record.safeParse(await existing.json());
      if (!parsed.success || parsed.data.id !== Number(id)) return failure(502);
      if (parsed.data.owner !== owner) return failure(404);
      previous = application.parse(parsed.data);
      if (request.method === "GET") return privateJson(previous);
      if (request.method === "DELETE") {
        const deleted = await workspace.call(path + "/" + id, "DELETE");
        return deleted.status === 204
          ? new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } })
          : failure(deleted.status);
      }
    }

    const parsed = applicationInput.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return failure(400);
    const input = parsed.data;
    const company = await ownedCompany(workspace, input.company);
    if (company instanceof Response) {
      if (company.status === 404 || company.status === 403) {
        return reply(400, "Choose an available company from your directory.");
      }
      return company;
    }

    const body = {
      ...input,
      applied_date: input.applied_date === "" ? (previous?.applied_date ? null : undefined) : input.applied_date,
      follow_up_date: input.follow_up_date === "" ? (previous?.follow_up_date ? null : undefined) : input.follow_up_date,
    };
    if (id === undefined) {
      const created = await workspace.call(path, "POST", { ...body, owner });
      return created.status === 201 ? reply(201) : failure(created.status);
    }
    const updated = await workspace.call(path + "/" + id, "PUT", body);
    return updated.status === 200 || updated.status === 204 ? reply() : failure(updated.status);
  });
}
