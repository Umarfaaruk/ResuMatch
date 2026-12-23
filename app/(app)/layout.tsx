import { redirect } from "next/navigation";
import { DEMO_PROFILE } from "@/lib/demo/data";
import { isDemo } from "@/lib/demo/session";
import { createClient, getUser } from "@/lib/supabase/server";
import { adminEmails } from "@/lib/admin";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (await isDemo()) {
    return (
      <AppShell {...DEMO_PROFILE} demo>
        {children}
      </AppShell>
    );
  }

  const user = await getUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const isAdmin = adminEmails().includes((user.email ?? "").toLowerCase());

  return (
    <AppShell
      email={user.email ?? ""}
      fullName={profile?.full_name ?? null}
      isAdmin={isAdmin}
    >
      {children}
    </AppShell>
  );
}
