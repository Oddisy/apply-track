import { authPost, reply } from "@/features/auth/http";
import { currentUser, postAuth, refreshToken, setSession, tokens } from "@/features/auth/server";

function expired() {
  const response = reply(401, "Your session expired. Please sign in again.");
  setSession(response);
  return response;
}

export const POST = authPost(async () => {
  const token = await refreshToken();
  if (!token) return expired();

  // Another tab may already have rotated both cookies while this one waited.
  const existing = await currentUser();
  if (existing === "unavailable") return reply(503, "Unable to verify your session.");
  if (existing) return reply();

  const result = await postAuth("refresh", { token });
  if (result.status === 401) return expired();
  if (result.status !== 200) return reply(502, "Unable to renew your session.");

  const session = tokens.parse(await result.json());
  const user = await currentUser(session.access_token);
  if (!user) return expired();
  // Preserve the newly rotated pair through a temporary profile service outage.
  const response = user === "unavailable" ? reply(503, "Unable to verify your session.") : reply();
  setSession(response, session);
  return response;
});
