import { authPost, reply } from "@/features/auth/http";
import { registerSchema } from "@/features/auth/schema";
import { postAuth } from "@/features/auth/server";

export const POST = authPost(async (request) => {
  const input = registerSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply(400, "Check your name, email and password.");

  const result = await postAuth("register", input.data);
  if (result.status === 400) return reply(400, "Registration failed. Check your details or try signing in.");
  if (result.status === 429) return reply(429, "Too many attempts. Try again later.");
  // A known duplicate gets exactly the same public response as a new account.
  const message = (await result.text()).trim();
  if (result.status === 500 && message === "User already exists in this Organisation") return reply();
  if (result.status === 200 && message === "Registration successful") return reply();
  return reply(502, "Registration is unavailable. Please try again later.");
});
