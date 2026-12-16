import { workspaceClient } from "@/features/auth/workspace-client";
import { queryOptions } from "@tanstack/react-query";
import { company, type CompanyInput } from "./schema";

export type CompanyChange =
  | { action: "add"; details: CompanyInput }
  | { action: "edit"; id: number; details: CompanyInput }
  | { action: "delete"; id: number };

export function companyOptions(userId: number, endSession: () => void) {
  const directory = companyClient(userId, endSession);
  return queryOptions({
    queryKey: ["companies", userId],
    queryFn: ({ signal }) => directory.load(signal),
    retry: false,
    staleTime: 30_000,
    gcTime: 30_000,
  });
}

export function companyClient(userId: number, endSession: () => void) {
  const request = workspaceClient(userId, endSession);
  return {
    async load(signal: AbortSignal) {
      const response = await request("companies", { signal });
      return company.array().parse(await response.json());
    },
    async save(change: CompanyChange) {
      if (change.action === "delete") {
        await request("companies/" + change.id, { method: "DELETE" });
        return;
      }
      const edit = change.action === "edit";
      await request(edit ? "companies/" + change.id : "companies", {
        method: edit ? "PUT" : "POST",
        body: JSON.stringify(change.details),
      });
    },
  };
}
