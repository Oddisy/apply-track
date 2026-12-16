import "server-only";
import { NextResponse } from "next/server";
import { anythinkFetch } from "@/lib/server/anythink";
import { currentUser, projectPath, sessionAccessToken } from "./server";
import { checkMutation, reply } from "./http";

export type Workspace = {
  userId: number;
  call: (path: string, method?: string, body?: object) => Promise<Response>;
};

export async function withWorkspace(request: Request, handle: (workspace: Workspace) => Promise<Response>) {
  if (request.method !== "GET") {
    const rejected = checkMutation(request);
    if (rejected) return rejected;
  }

  const token = await sessionAccessToken();
  if (!token) return reply(401, "Please sign in again.");
  const user = await currentUser(token);
  if (!user) return reply(401, "Please sign in again.");
  if (user === "unavailable" || !user.id) return reply(503, "Unable to verify your account.");

  // Never use the browser's account hint to authorize a request.
  const expected = request.headers.get("x-applytrack-user");
  if (expected !== null && expected !== String(user.id)) return reply(409, "Your account changed. Reload this page.");

  const call: Workspace["call"] = (path, method = "GET", body) =>
    anythinkFetch(projectPath() + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
    });

  try {
    return await handle({ userId: user.id, call });
  } catch {
    return reply(503, "Service unavailable. Please try again.");
  }
}

export function privateJson(value: unknown) {
  return NextResponse.json(value, { headers: { "Cache-Control": "private, no-store" } });
}
