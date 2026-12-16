"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, CircleAlert, Plus, Search, SearchX, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/app/(workspace)/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSessionChange } from "@/app/query-provider";
import { CompanyEditor, DeleteCompany } from "./company-dialogs";
import { CompanyTable } from "./company-table";
import { companyClient, companyOptions } from "./client";
import type { Company } from "./schema";

type Selection = { action: "add" } | { action: "edit" | "delete"; row: Company };
const pageSize = 10;

export function CompanyDirectory({ userId }: { userId: number }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const changeSession = useSessionChange();
  const directory = companyClient(userId, () => changeSession("/login"));
  const [localSelection, setSelection] = useState<Selection | null>(null);
  const client = useQueryClient();
  const query = useQuery(companyOptions(userId, () => changeSession("/login")));
  const params = useSearchParams();
  const selection: Selection | null = localSelection ?? (
    query.isSuccess && params.get("new") === "1" ? { action: "add" } : null
  );
  function closeSelection() {
    setSelection(null);
    if (params.has("new")) window.history.replaceState(null, "", "/companies");
  }

  const mutation = useMutation({
    mutationFn: directory.save,
    retry: false,
    onSuccess: async (_, change) => {
      closeSelection();
      if (change.action === "add") {
        setSearch("");
        setPage(1);
      }
      const messages = { add: "Company added", edit: "Company updated", delete: "Company deleted" };
      toast.success(messages[change.action]);
      if (change.action === "delete") {
        await client.invalidateQueries({ queryKey: ["applications", userId] });
      }
      await client.invalidateQueries({ queryKey: ["companies", userId] });
    },
    onError: error => toast.error(error.message),
  });

  const term = search.trim().toLowerCase();
  const matches = query.data?.filter(row => row.name.toLowerCase().includes(term)) ?? [];
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = matches.slice(start, start + pageSize);
  const canEdit = query.isSuccess && !mutation.isPending;
  function filter(value: string) {
    setSearch(value);
    setPage(1);
  }
  const dialog = {
    pending: mutation.isPending,
    error: mutation.error?.message,
    close: () => { closeSelection(); mutation.reset(); },
  };

  return (
    <>
      <PageHeader title="Companies" description="Manage the companies in your job search.">
        <Button disabled={!canEdit} onClick={() => setSelection({ action: "add" })}>
          <Plus /> Add company
        </Button>
      </PageHeader>
      <section aria-label="Company directory" className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            All companies
            {query.isSuccess && <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-primary">{query.data.length}</span>}
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" aria-hidden />
            <Input placeholder="Search companies" className="px-9" aria-label="Search companies"
              value={search} disabled={!query.isSuccess}
              onChange={event => filter(event.target.value)} />
            {search && <Button variant="ghost" size="icon-sm" aria-label="Clear search"
              className="absolute top-0.5 right-1" onClick={() => filter("")}><X /></Button>}
          </div>
        </div>
        {query.isError ? (
          <div role="alert" className="grid justify-items-center gap-3 px-6 py-16 text-center">
            <CircleAlert className="size-7 text-muted-foreground" aria-hidden />
            <h3 className="font-semibold">Company directory unavailable</h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              {query.error.message}
            </p>
            <Button variant="outline" onClick={() => query.refetch()}>Try again</Button>
          </div>
        ) : query.isPending ? (
          <div role="status" className="space-y-6 p-5">
            <span className="sr-only">Loading companies</span>
            {[0, 1, 2].map(i => <Skeleton key={i} className="h-10" />)}
          </div>
        ) : rows.length ? (
          <>
            <CompanyTable rows={rows} edit={row => setSelection({ action: "edit", row })}
              remove={row => setSelection({ action: "delete", row })} />
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm">
              <span role="status" className="text-muted-foreground">
                {start + 1}–{start + rows.length} of {matches.length}
              </span>
              {pages > 1 && <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={current === 1}
                  onClick={() => setPage(current - 1)}>Previous</Button>
                <Button size="sm" variant="outline" disabled={current === pages}
                  onClick={() => setPage(current + 1)}>Next</Button>
              </div>}
            </footer>
          </>
        ) : (
          <div role="status" className="grid justify-items-center gap-3 px-6 py-16 text-center">
            <span className="rounded-xl bg-accent p-3 text-primary">
              {term ? <SearchX aria-hidden /> : <Building2 aria-hidden />}
            </span>
            <h3 className="font-semibold">{term ? "No matching companies" : "No companies yet"}</h3>
            <p className="text-sm text-muted-foreground">
              {term ? "Try another name or clear your search." : "Add the first company you’d like to work for."}
            </p>
            {term ? <Button variant="outline" onClick={() => filter("")}>Clear search</Button>
              : <Button disabled={!canEdit} onClick={() => setSelection({ action: "add" })}><Plus /> Add company</Button>}
          </div>
        )}
      </section>
      {selection?.action === "delete" ? (
        <DeleteCompany {...dialog} name={selection.row.name}
          confirm={() => mutation.mutate({ action: "delete", id: selection.row.id })} />
      ) : selection && (
        <CompanyEditor {...dialog} initial={selection.action === "edit" ? selection.row : undefined}
          save={details => mutation.mutate(selection.action === "edit"
            ? { action: "edit", id: selection.row.id, details }
            : { action: "add", details })} />
      )}
    </>
  );
}
