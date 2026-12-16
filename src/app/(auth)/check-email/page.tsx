import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardContent, CardHeader } from "@/components/ui/card";
import { ResendForm } from "@/features/auth/resend-form";

export const metadata = { title: "Check your email | ApplyTrack" };

export default function CheckEmail() {
  return (
    <>
      <CardHeader className="justify-items-center text-center">
        <span className="mb-3 rounded-full bg-accent p-4 text-primary">
          <MailCheck aria-hidden="true" className="size-7" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          If your account needs confirmation, follow the instructions in your email
          within 24 hours. Already confirmed? You can sign in now.
        </p>
      </CardHeader>
      <CardContent className="space-y-5 text-center sm:px-8">
        <Button asChild className="h-11 w-full"><Link href="/login">Back to sign in</Link></Button>
        <details className="border-t pt-4 text-sm">
          <summary className="cursor-pointer font-medium text-primary">Didn’t get an email?</summary>
          <p className="my-4 text-muted-foreground">Check your spam folder or request another email.</p>
          <ResendForm />
        </details>
      </CardContent>
    </>
  );
}
