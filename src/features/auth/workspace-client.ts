import { submitAuth } from "./submit";

export function workspaceClient(userId: number, endSession: () => void) {
  return async (path: string, options: RequestInit) => {
    const send = () => fetch("/api/" + path, {
      ...options,
      headers: {
        "X-ApplyTrack-User": String(userId),
        "X-ApplyTrack": "1",
        "Content-Type": "application/json",
      },
      cache: "no-store",
      redirect: "error",
    });

    let response = await send();
    if (response.status === 401) {
      const renewed = await submitAuth("refresh");
      if (renewed.status === 401) endSession();
      if (renewed.error) throw new Error(renewed.error);
      response = await send();
      if (response.status === 401) endSession();
    }
    if (response.status === 409) window.location.reload();
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error || "Couldn’t complete the request.");
    }
    return response;
  };
}
