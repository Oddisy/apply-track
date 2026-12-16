import { authPost, reply } from "@/features/auth/http";
import { loginSchema } from "@/features/auth/schema";
import { postAuth, setSession, tokens } from "@/features/auth/server";

export const POST = authPost(async (request) => {
  const input = loginSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply(400, "Enter a valid email and password.");

  const result = await postAuth("token", input.data);
  if (result.status === 401) {
    if ((await result.text()).trim() === "User email address is not confirmed") {
      return reply(403, "Confirm your email before signing in.");
    }
    return reply(401, "Check your email and password and try again.");
  }
  if (result.status === 429) return reply(429, "Too many attempts. Try again later.");
  if (result.status !== 200) return reply(502, "Sign-in is unavailable. Try again later.");

  const session = tokens.parse(await result.json());
  const response = reply();
  setSession(response, session);
  return response;
});
