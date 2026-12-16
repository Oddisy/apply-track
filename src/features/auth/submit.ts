type Action = "login" | "register" | "logout" | "refresh" | "resend";

let renewal: ReturnType<typeof send> | undefined;

export async function submitAuth(action: Action, data: object = {}): Promise<{
  status: number;
  error?: string;
}> {
  // Serialize cookie changes across tabs because refresh tokens are single use.
  const run = async () => navigator.locks && action !== "register" && action !== "resend"
    ? navigator.locks.request("applytrack-session", () => send(action, data))
    : send(action, data);
  if (action !== "refresh") return run();
  renewal ??= run().finally(() => { renewal = undefined; });
  return renewal;
}

async function send(action: Action, data: object) {
  try {
    const response = await fetch("/api/auth/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-ApplyTrack": "1" },
      body: JSON.stringify(data),
      cache: "no-store",
      redirect: "error",
    });
    const result = await response.json();
    if (response.ok && result.ok === true) return { status: response.status };
    if (typeof result.error === "string") return { status: response.status, error: result.error as string };
  } catch {
    // Never surface transport exceptions or upstream details.
  }
  return { status: 0, error: "Could not reach ApplyTrack. Check your connection and try again." };
}
