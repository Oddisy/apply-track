import { workspaceClient } from "@/features/auth/workspace-client";
import { application, type ApplicationValues } from "./schema";

type Change = { action: "add"; values: ApplicationValues }
  | { action: "edit"; id: number; values: ApplicationValues }
  | { action: "delete"; id: number };

export function applicationClient(userId: number, endSession: () => void) {
  const request = workspaceClient(userId, endSession);
  return {
    async load(signal: AbortSignal) {
      const response = await request("applications", { signal });
      return application.array().parse(await response.json());
    },
    async save(change: Change) {
      if (change.action === "delete") {
        await request("applications/" + change.id, { method: "DELETE" });
        return;
      }
      const edit = change.action === "edit";
      await request(edit ? "applications/" + change.id : "applications", {
        method: edit ? "PUT" : "POST",
        body: JSON.stringify(change.values),
      });
    },
  };
}
