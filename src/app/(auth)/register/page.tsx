import { AuthPage } from "@/features/auth/auth-page";

export const metadata = { title: "Create an account | ApplyTrack" };

export default function Page() {
  return <AuthPage mode="register" />;
}
