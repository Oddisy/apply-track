"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyInput, type CompanyInput } from "./schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

type DialogState = {
  pending: boolean;
  error?: string;
  close: () => void;
};

export function CompanyEditor({ initial, pending, error, close, save }: DialogState & {
  initial?: CompanyInput;
  save: (values: CompanyInput) => void;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(companyInput),
    defaultValues: { name: initial?.name ?? "" },
  });

  return (
    <Dialog open onOpenChange={open => { if (!open && !pending) close(); }}>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit company" : "Add company"}</DialogTitle>
          <DialogDescription>
            {initial ? "Update the details in your directory." : "Save a company to your directory."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(save)} noValidate className="space-y-6">
          <div className="grid gap-2">
            <Label htmlFor="company-name">Company name</Label>
            <Input {...register("name")} id="company-name" required autoComplete="organization"
              disabled={pending} aria-invalid={!!errors.name} aria-describedby="company-error" />
            <p id="company-error" role="alert" className="text-sm text-destructive empty:hidden">
              {errors.name?.message || error}
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={close}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : initial ? "Save changes" : "Add company"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteCompany({ name, pending, error, close, confirm }: DialogState & {
  name: string;
  confirm: () => void;
}) {
  return (
    <AlertDialog open onOpenChange={open => { if (!open && !pending) close(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete company?</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            This will remove <strong>{name}</strong> from your directory. This action can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={pending}>
            {pending ? "Deleting…" : "Delete company"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
