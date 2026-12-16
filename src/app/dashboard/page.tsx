import { redirect } from "next/navigation";
import { LogoutButton } from "@/features/auth/logout-button";
import { currentUser, refreshToken } from "@/features/auth/server";
import { RestoreSession } from "@/features/auth/restore-session";

export const metadata = { title: "Dashboard | ApplyTrack" };

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) {
    if (await refreshToken()) return <RestoreSession />;
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-5 py-6 sm:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <span className="text-xl font-semibold tracking-tight text-primary">ApplyTrack</span>
        <LogoutButton />
      </header>
      {user === "unavailable" ? (
        <p role="alert">We couldn’t verify your session. <a href="/dashboard" className="underline">Try again</a></p>
      ) : (
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome, {user.first_name}.</p>
        </div>
      )}
    </main>
  );
}
