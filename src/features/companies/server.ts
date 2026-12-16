import "server-only";

import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser, projectPath, sessionAccessToken } from "@/features/auth/server";
import { checkMutation, reply } from "@/features/auth/http";
import { anythinkFetch } from "@/lib/server/anythink";
import { company, companyInput } from "./schema";

const record = company.extend({ owner: z.string().min(1) });
const pages = z.number().int().nonnegative();
const list = z.union([
  z.object({ data: z.array(record), total_pages: pages }),
  z.object({ items: z.array(record), total_pages: pages }),
]);

function json(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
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

async function execute(request: Request, id?: string) {
  if (request.method !== "GET") {
    const rejected = checkMutation(request);
    if (rejected) return rejected;
  }
  const token = await sessionAccessToken();
  if (!token) return failure(401);
  const user = await currentUser(token);
  if (!user) return failure(401);
  if (user === "unavailable" || !user.id) return reply(503, "Unable to verify your account.");

  const owner = String(user.id);
  // A stale tab cannot submit a pending change against a newly signed-in account.
  const expected = request.headers.get("x-applytrack-user");
  if (expected !== null && expected !== owner) return reply(409, "Your account changed. Reload this page.");
  const path = projectPath() + "/entities/company/items";
  const call = (suffix: string, method = "GET", body?: object) =>
    anythinkFetch(path + suffix, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
    });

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
    return json([...records.values()]);
  }

  if (id !== undefined) {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return failure(400);
    const existing = await call("/" + id);
    if (existing.status !== 200) return failure(existing.status);
    const parsed = record.safeParse(await existing.json());
    if (!parsed.success || parsed.data.id !== Number(id)) return failure(502);
    if (parsed.data.owner !== owner) return failure(404);
    if (request.method === "GET") return json(company.parse(parsed.data));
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

export async function companyRequest(request: Request, id?: string) {
  try {
    return await execute(request, id);
  } catch {
    return reply(503, "Company service unavailable. Please try again.");
  }
}
