import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { applicationInput, type Application, type ApplicationValues } from "./schema";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Company } from "@/features/companies/schema";
import { CompanyPicker } from "./company-picker";

type DialogState = {
  pending: boolean;
  error?: string;
  close: () => void;
};

export function ApplicationEditor({ companies, statuses, initial, pending, error, close, save }: DialogState & {
  companies: Company[];
  statuses: readonly string[];
  initial?: Application;
  save: (input: ApplicationValues) => void;
}) {
  const schema = applicationInput.refine(input => companies.some(item => item.id === input.company),
    { path: ["company"], message: "Select a company in your directory." });
  const { control, register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      job_title: initial?.job_title ?? "",
      company: initial?.company ?? 0,
      status: initial?.status ?? "",
      applied_date: initial?.applied_date ?? "",
      follow_up_date: initial?.follow_up_date ?? "",
      job_url: initial?.job_url ?? "",
      notes: initial?.notes ?? "",
    },
  });

  function field(name: Exclude<keyof ApplicationValues, "company" | "notes">, label: string, type = "text") {
    const error = errors[name];
    return (
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={name}>{label}</Label>
        <Input id={name} type={type} {...register(name)} disabled={pending}
          required={name === "job_title" || name === "status"}
          list={name === "status" ? "known-statuses" : undefined}
          aria-invalid={!!error} aria-describedby={error ? name + "-error" : undefined} />
        {error && <p role="alert" className="text-sm text-destructive" id={name + "-error"}>{error.message}</p>}
      </div>
    );
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !pending) close(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit application" : "Add application"}</DialogTitle>
          <DialogDescription>Job title, company and status are required.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(save)} noValidate className="grid gap-5">
          {field("job_title", "Job title")}
          <Controller name="company" control={control} render={({ field }) => (
            <CompanyPicker companies={companies} value={field.value} onChange={field.onChange}
              onBlur={field.onBlur} error={errors.company?.message} />
          )} />
          {field("status", "Status")}
          <datalist id="known-statuses">
            {statuses.map(status => <option key={status} value={status} />)}
          </datalist>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("applied_date", "Date applied", "date")}
            {field("follow_up_date", "Follow-up date", "date")}
          </div>
          {field("job_url", "Job posting URL", "url")}
          <div className="grid gap-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" rows={3} {...register("notes")} disabled={pending} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={close}>Cancel</Button>
            <Button type="submit" disabled={pending || !companies.length}>
              {pending ? "Saving…" : initial ? "Save changes" : "Add application"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteApplication({ label, pending, error, close, confirm }: DialogState & {
  label: string;
  confirm: () => void;
}) {
  return (
    <AlertDialog open onOpenChange={open => { if (!open && !pending) close(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete application?</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            This will permanently remove <strong>{label}</strong> from your applications.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={confirm}>
            {pending ? "Deleting…" : "Delete application"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
