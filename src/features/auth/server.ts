import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { anythinkFetch, getAnythinkConfig } from "@/lib/server/anythink";

const secure = process.env.NODE_ENV === "production";
const accessCookie = secure ? "__Host-applytrack" : "applytrack";
const refreshCookie = secure ? "__Host-applytrack-refresh" : "applytrack-refresh";

export const tokens = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().int().positive(),
});

export function setSession(response: NextResponse, session?: z.infer<typeof tokens>) {
  const options = {
    secure, httpOnly: true, sameSite: "lax" as const,
    maxAge: session?.expires_in ?? 0,
  };
  response.cookies.set(accessCookie, session?.access_token ?? "", { ...options, path: "/" });
  response.cookies.set(refreshCookie, session?.refresh_token ?? "", {
    ...options, path: "/", maxAge: session ? 30 * 24 * 60 * 60 : 0,
  });
}

export function projectPath() {
  return "/org/" + encodeURIComponent(getAnythinkConfig().ANYTHINK_ORG_ID);
}

export function postAuth(action: "register" | "token" | "logout" | "refresh", body: unknown) {
  return anythinkFetch(projectPath() + "/auth/v1/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
}

export function resendConfirmation(email: string) {
  const query = new URLSearchParams({ email });
  return anythinkFetch(projectPath() + "/auth/v1/resend-confirm-email?" + query, {
    method: "POST",
    signal: AbortSignal.timeout(10000),
  });
}

export async function refreshToken() {
  return (await cookies()).get(refreshCookie)?.value;
}

export async function revokeSession() {
  const token = await refreshToken();
  if (token) await postAuth("logout", { token });
}

const profile = z.object({
  id: z.number().int().positive().optional(),
  first_name: z.string(),
  last_name: z.string().nullish(),
  email: z.string().optional(),
  is_active: z.boolean(),
});

export async function sessionAccessToken() {
  return (await cookies()).get(accessCookie)?.value;
}

export async function currentUser(accessToken?: string) {
  const token = accessToken ?? await sessionAccessToken();
  if (!token) return null;
  try {
    const response = await anythinkFetch(projectPath() + "/users/me", {
      headers: { Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401 || response.status === 403) return null;
    if (response.status !== 200) return "unavailable";
    const user = profile.safeParse(await response.json());
    if (!user.success) return "unavailable";
    return user.data.is_active ? user.data : null;
  } catch {
    return "unavailable";
  }
}
