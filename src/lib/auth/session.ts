import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, type UserRole } from "@/lib/db/schema";
import { hasRole } from "./roles";

export async function getCurrentDbUser() {
  const { userId } = await auth();
  if (!userId) return null;

  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, userId))
    .limit(1);

  return dbUser ?? null;
}

export async function requireAuth() {
  const dbUser = await getCurrentDbUser();
  if (!dbUser) {
    throw new Error("Unauthorized");
  }
  return dbUser;
}

export async function requireRole(allowedRoles: UserRole[]) {
  const dbUser = await requireAuth();
  if (!hasRole(dbUser.role, allowedRoles)) {
    throw new Error("Forbidden");
  }
  return dbUser;
}

export async function syncClerkUser() {
  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email =
    clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)
      ?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;

  if (!email) return null;

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkUser.id))
    .limit(1);

  if (existing) return existing;

  const role = (clerkUser.publicMetadata?.role as UserRole) ?? "staff";
  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    email;

  const [created] = await db
    .insert(users)
    .values({
      clerkId: clerkUser.id,
      email,
      name,
      role,
    })
    .returning();

  return created;
}
