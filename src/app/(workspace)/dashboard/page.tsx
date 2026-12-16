import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardAnalytics } from "@/features/dashboard/dashboard-analytics";
import { workspaceSession } from "../session";
import { PageHeader } from "../page-header";

export const metadata = { title: "Overview | ApplyTrack" };

export default async function Dashboard() {
  const { user, fallback } = await workspaceSession();
  if (!user) return fallback;

  return (
    <>
      <PageHeader title="Overview" description={<>Welcome back, {user.first_name}.</>}>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/companies?new=1"><Building2 /> Add company</Link></Button>
          <Button asChild><Link href="/applications?new=1"><Plus /> Add application</Link></Button>
        </div>
      </PageHeader>
      {user.id ? <DashboardAnalytics key={user.id} userId={user.id} />
        : <p role="alert">Unable to verify your account ID. Please sign in again.</p>}
    </>
  );
}
