import { authPost, reply } from "@/features/auth/http";
import { revokeSession, setSession } from "@/features/auth/server";

export const POST = authPost(async () => {
  // Always clear both cookies, even when the provider is unreachable.
  await revokeSession().catch(() => undefined);
  const response = reply();
  setSession(response);
  return response;
});
