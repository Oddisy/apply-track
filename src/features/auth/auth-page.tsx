import Link from "next/link";
import { CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";
import { AuthForm } from "./auth-form";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const signup = mode === "register";
  return (
    <>
      <CardHeader className="px-6 sm:px-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          {signup ? "Create your account" : "Welcome back"}
        </h1>
        <CardDescription>
          {signup ? "Keep your job applications in one place." : "Sign in to your ApplyTrack account."}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 sm:px-8">
        <AuthForm mode={mode} />
      </CardContent>
      <CardFooter className="justify-center border-t text-sm text-muted-foreground">
        <p>
          {signup ? "Already have an account?" : "New to ApplyTrack?"}{" "}
          <Link className="font-semibold text-primary hover:underline" href={signup ? "/login" : "/register"}>
            {signup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </CardFooter>
    </>
  );
}
