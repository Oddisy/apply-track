import { workspaceSession } from "../session";
import { CompanyDirectory } from "@/features/companies/company-directory";

export const metadata = { title: "Companies | ApplyTrack" };

export default async function CompaniesPage() {
  const { user, fallback } = await workspaceSession();
  if (!user) return fallback;
  if (!user.id) return <p role="alert">Unable to verify your account ID. Please sign in again.</p>;
  return <CompanyDirectory userId={user.id} />;
}
