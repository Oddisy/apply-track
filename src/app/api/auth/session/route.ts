import { reply } from "@/features/auth/http";
import { currentUser } from "@/features/auth/server";

export async function GET() {
  const user = await currentUser();
  if (user === "unavailable") return reply(503, "Unable to verify your session.");
  if (!user) return reply(401, "Sign in to continue.");
  return reply();
}
