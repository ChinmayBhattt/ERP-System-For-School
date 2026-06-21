import { redirect } from "next/navigation";
import { syncClerkUser } from "@/lib/auth/session";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getDashboardPath } from "@/lib/auth/roles";
import type { UserRole } from "@/lib/db/schema";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await syncClerkUser();
  if (!user) redirect("/sign-in");

  const allowedRoles: UserRole[] = ["admin", "teacher", "staff", "parent", "student"];
  if (!allowedRoles.includes(user.role)) {
    redirect("/sign-in");
  }

  return <DashboardShell role={user.role}>{children}</DashboardShell>;
}
