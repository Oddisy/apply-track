import "server-only";
import { NextResponse } from "next/server";

export function reply(status = 200, error?: string) {
  return NextResponse.json(error ? { error } : { ok: true }, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function authPost(handle: (request: Request) => Promise<NextResponse>) {
  return async (request: Request) => {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    const site = request.headers.get("sec-fetch-site");
    if (!host || origin !== new URL(request.url).protocol + "//" + host ||
        (site && site !== "same-origin") || request.headers.get("x-applytrack") !== "1") {
      return reply(403, "Request blocked. Reload this page and try again.");
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return reply(415, "Expected JSON.");
    }
    try {
      return await handle(request);
    } catch {
      return reply(503, "The sign-in service is unavailable. Please try again shortly.");
    }
  };
}
