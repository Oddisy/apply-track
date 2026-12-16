"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/app/(workspace)/page-header";
import { useSessionChange } from "@/app/query-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { companyOptions } from "@/features/companies/client";
import { ApplicationEditor, DeleteApplication } from "./application-dialogs";
import { ApplicationList } from "./application-list";
import { ApplicationImport } from "./application-import";
import { applicationClient, applicationOptions } from "./client";
import type { Application } from "./schema";

type Selection = { action: "add" } | { action: "edit" | "delete"; entry: Application };

export function ApplicationDirectory({ userId }: { userId: number }) {
  const changeSession = useSessionChange();
  const directory = applicationClient(userId, () => changeSession("/login"));
  const client = useQueryClient();
  const [localSelection, setSelection] = useState<Selection | null>(null);
  const companies = useQuery(companyOptions(userId, () => changeSession("/login")));
  const options = applicationOptions(userId, () => changeSession("/login"));
  const applications = useQuery(options);
  const params = useSearchParams();
  const requestedId = params.get("edit");
  const requested = applications.data?.find(entry => String(entry.id) === requestedId);
  const selection: Selection | null = localSelection ?? (
    !applications.isSuccess || !companies.isSuccess ? null
      : params.get("new") === "1" ? { action: "add" }
      : requested ? { action: "edit", entry: requested } : null
  );
  function closeSelection() {
    setSelection(null);
    if (params.has("new") || params.has("edit")) window.history.replaceState(null, "", "/applications");
  }

  const mutation = useMutation({
    mutationFn: directory.save,
    retry: false,
    onSuccess: async (_, change) => {
      closeSelection();
      toast.success({ add: "Application added", edit: "Application updated", delete: "Application deleted" }[change.action]);
      await client.invalidateQueries({ queryKey: options.queryKey });
    },
    onError: error => toast.error(error.message),
  });
  const dialog = {
    pending: mutation.isPending,
    error: mutation.error?.message,
    close: () => { closeSelection(); mutation.reset(); },
  };
  const error = companies.error || applications.error;
  const names = new Map(companies.data?.map(company => [company.id, company.name]));
  const statuses = [...new Set(applications.data?.flatMap(entry => entry.status ? [entry.status] : []))].sort();
  const select = (action: "edit" | "delete", id: number) => {
    const entry = applications.data?.find(item => item.id === id);
    if (entry) setSelection({ action, entry });
  };

  return (
    <>
      <PageHeader title="Applications" description="Track your job applications and their progress.">
        <div className="flex gap-2">
          <ApplicationImport userId={userId} companies={companies.data ?? []} applications={applications.data ?? []}
            enabled={applications.isSuccess && companies.isSuccess} onComplete={async () => {
              await Promise.all([
                client.invalidateQueries({ queryKey: options.queryKey }),
                client.invalidateQueries({ queryKey: ["companies", userId] }),
              ]);
            }} />
          <Button disabled={!applications.isSuccess || !companies.isSuccess || mutation.isPending}
            onClick={() => setSelection({ action: "add" })}>
            <Plus /> Add application
          </Button>
        </div>
      </PageHeader>
      {requestedId && applications.isSuccess && !requested && (
        <p role="alert">This application is no longer available.</p>
      )}
      {error ? (
        <section role="alert" className="grid justify-items-center gap-3 rounded-xl border bg-card px-6 py-16 text-center">
          <CircleAlert className="size-7 text-muted-foreground" aria-hidden />
          <h2 className="font-semibold">Applications unavailable</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {error.message}
          </p>
          <Button variant="outline" onClick={() => {
            if (companies.isError) void companies.refetch();
            if (applications.isError) void applications.refetch();
          }}>Try again</Button>
        </section>
      ) : !applications.data || !companies.data ? (
        <div role="status" className="grid gap-4 rounded-xl border bg-card p-6">
          <span className="sr-only">Loading applications</span>
          {[0, 1, 2].map(i => <Skeleton key={i} className="h-12" />)}
        </div>
      ) : (
        <ApplicationList statuses={statuses}
          rows={applications.data.map(entry => ({
            id: entry.id, label: entry.job_title || "Untitled application",
            companyName: names.get(entry.company ?? 0) ?? "Company unavailable",
            status: entry.status || "", applied: entry.applied_date, followUp: entry.follow_up_date,
            link: entry.job_url, notes: entry.notes,
          }))}
          edit={id => select("edit", id)} remove={id => select("delete", id)} />
      )}
      {selection?.action === "delete" ? (
        <DeleteApplication {...dialog} label={selection.entry.job_title || "this application"}
          confirm={() => mutation.mutate({ action: "delete", id: selection.entry.id })} />
      ) : selection && companies.data && (
        <ApplicationEditor {...dialog} companies={companies.data} statuses={statuses}
          initial={selection.action === "edit" ? selection.entry : undefined}
          save={values => mutation.mutate(selection.action === "edit"
            ? { action: "edit", id: selection.entry.id, values }
            : { action: "add", values })} />
      )}
    </>
  );
}
