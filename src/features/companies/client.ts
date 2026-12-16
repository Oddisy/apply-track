import { submitAuth } from "@/features/auth/submit";
import { company, type CompanyInput } from "./schema";

export type CompanyChange =
  | { action: "add"; details: CompanyInput }
  | { action: "edit"; id: number; details: CompanyInput }
  | { action: "delete"; id: number };

export function companyClient(userId: number, endSession: () => void) {
  async function request(path: string, options: RequestInit) {
    const send = () => fetch("/api/companies" + path, {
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
      throw new Error(body?.error || "Couldn’t complete the company request.");
    }
    return response;
  }

  return {
    async load(signal: AbortSignal) {
      const response = await request("", { signal });
      return company.array().parse(await response.json());
    },
    async save(change: CompanyChange) {
      if (change.action === "delete") {
        await request("/" + change.id, { method: "DELETE" });
        return;
      }
      const edit = change.action === "edit";
      await request(edit ? "/" + change.id : "", {
        method: edit ? "PUT" : "POST",
        body: JSON.stringify(change.details),
      });
    },
  };
}
