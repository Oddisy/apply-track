import { workspaceSession } from "../session";
import { ApplicationDirectory } from "@/features/applications/application-directory";

export const metadata = { title: "Applications | ApplyTrack" };

export default async function ApplicationsPage() {
  const { user, fallback } = await workspaceSession();
  if (!user) return fallback;
  if (!user.id) return <p role="alert">Unable to verify your account ID. Please sign in again.</p>;
  return <ApplicationDirectory userId={user.id} />;
}
