import { AuthPage } from "@/features/auth/auth-page";

export const metadata = { title: "Sign in | ApplyTrack" };

export default function Page() {
  return <AuthPage mode="login" />;
}
