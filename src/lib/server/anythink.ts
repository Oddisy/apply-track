import "server-only";
import { z } from "zod";

const configSchema = z.object({
  ANYTHINK_API_BASE_URL: z.url({ protocol: /^https$/ }),
  ANYTHINK_ORG_ID: z.string().trim().min(1),
});

export function getAnythinkConfig() {
  return configSchema.parse(process.env);
}

export async function anythinkFetch(path: string, init?: RequestInit) {
  const base = new URL(getAnythinkConfig().ANYTHINK_API_BASE_URL);
  const url = new URL(path, base);

  if (!path.startsWith("/") || path.startsWith("//") || url.origin !== base.origin) {
    throw new Error("Expected a root-relative Anythink path.");
  }

  return fetch(url, { ...init, cache: "no-store", redirect: "error" });
}
