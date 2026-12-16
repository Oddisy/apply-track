"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, registerSchema } from "./schema";
import { submitAuth } from "./submit";
import { useSessionChange } from "@/app/query-provider";

type Fields = z.infer<typeof loginSchema> & Partial<z.infer<typeof registerSchema>>;

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const signup = mode === "register";
  const changeSession = useSessionChange();
  const [visible, setVisible] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<Fields>({ resolver: zodResolver(signup ? registerSchema : loginSchema) });

  const submit = handleSubmit(async (values) => {
    setUnconfirmed(false);
    const result = await submitAuth(mode, values);
    if (result.error) {
      setUnconfirmed(!signup && result.status === 403);
      setError("root", { message: result.error });
      return;
    }
    if (signup) window.location.replace("/check-email");
    else changeSession("/dashboard");
  });

  function field(key: keyof Fields, label: string, autoComplete: string, placeholder: string) {
    const password = key === "password";
    const error = errors[key];
    return (
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={key}>{label}</Label>
        <div className="relative">
          <Input
            {...register(key)}
            id={key}
            type={password && !visible ? "password" : key === "email" ? "email" : "text"}
            autoComplete={autoComplete}
            placeholder={placeholder}
            className={password ? "h-11 pr-12" : "h-11"}
            aria-invalid={!!error}
            aria-describedby={error ? key + "-error" : password && signup ? "rules" : undefined}
            required
          />
          {password && (
            <Button
              type="button" variant="ghost" size="icon"
              className="absolute top-1 right-1 text-muted-foreground"
              onClick={() => setVisible(!visible)}
              aria-label={visible ? "Hide password" : "Show password"}
            >
              {visible ? <EyeOff /> : <Eye />}
            </Button>
          )}
        </div>
        {password && signup && (
          <p id="rules" className="text-sm leading-5 text-muted-foreground">
            Use at least 8 characters with uppercase and lowercase letters, a number and a special character.
          </p>
        )}
        {error && <p role="alert" id={key + "-error"} className="text-sm text-destructive">{error.message}</p>}
      </div>
    );
  }

  return (
    <form method="post" onSubmit={submit} noValidate aria-busy={isSubmitting} className="grid gap-5">
      {signup && (
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          {field("first_name", "First name", "given-name", "Alex")}
          {field("last_name", "Last name", "family-name", "Morgan")}
        </div>
      )}
      {field("email", "Email address", "email", "you@example.com")}
      {field("password", "Password", signup ? "new-password" : "current-password",
        signup ? "Create a password" : "Enter your password")}
      {errors.root && (
        <p role="alert" className="rounded-md bg-destructive/5 p-3 text-sm text-destructive">
          {errors.root.message}{" "}
          {unconfirmed && <Link className="underline" href="/check-email">View instructions</Link>}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting} className="h-11 w-full">
        {isSubmitting ? (
          <><LoaderCircle className="animate-spin" />{signup ? "Creating account…" : "Signing in…"}</>
        ) : (
          <>{signup ? "Create account" : "Sign in"}<ArrowRight /></>
        )}
      </Button>
    </form>
  );
}
