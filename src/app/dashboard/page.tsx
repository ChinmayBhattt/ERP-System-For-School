import { redirect } from "next/navigation";
import { syncClerkUser } from "@/lib/auth/session";
import { getDashboardPath } from "@/lib/auth/roles";

export default async function DashboardRedirectPage() {
  const user = await syncClerkUser();
  if (!user) {
    redirect("/sign-in");
  }
  redirect(getDashboardPath(user.role));
}
