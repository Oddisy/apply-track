"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { resendSchema } from "./schema";
import { submitAuth } from "./submit";

export function ResendForm() {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!sent) return;
    const timeout = setTimeout(() => setSent(false), 60000);
    return () => clearTimeout(timeout);
  }, [sent]);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm({ resolver: zodResolver(resendSchema) });

  const submit = handleSubmit(async (data) => {
    const result = await submitAuth("resend", data);
    if (result.error) setError("root", { message: result.error });
    else setSent(true);
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-3 text-left">
      <Label htmlFor="email">Email address</Label>
      <Input id="email" type="email" required autoComplete="email" {...register("email")}
        placeholder="you@example.com" aria-invalid={!!errors.email}
        aria-describedby={errors.email ? "email-error" : undefined}
        onChangeCapture={() => setSent(false)} />
      {errors.email && <p id="email-error" role="alert" className="text-sm text-destructive">{errors.email.message}</p>}
      {errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
      <Button variant="outline" disabled={isSubmitting || sent} type="submit">
        {isSubmitting ? "Sending…" : "Resend confirmation email"}
      </Button>
      {sent && <p role="status" className="text-sm text-muted-foreground">
        If this address needs confirmation, check your inbox. Allow a minute for delivery.
      </p>}
    </form>
  );
}
