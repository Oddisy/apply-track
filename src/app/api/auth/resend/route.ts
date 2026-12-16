import { authPost, reply } from "@/features/auth/http";
import { resendSchema } from "@/features/auth/schema";
import { resendConfirmation } from "@/features/auth/server";

export const POST = authPost(async (request) => {
  const input = resendSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply(400, "Enter a valid email address.");
  const result = await resendConfirmation(input.data.email);
  if (result.status === 204) return reply();
  return reply(502, "Unable to send a confirmation email right now. Try again later.");
});
