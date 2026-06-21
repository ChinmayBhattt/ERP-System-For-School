import type { UserRole } from "@/lib/db/schema";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "School Admin",
  teacher: "Teacher",
  staff: "Office Staff",
  parent: "Parent",
  student: "Student",
};

export const ADMIN_ROLES: UserRole[] = ["admin"];
export const TEACHER_ROLES: UserRole[] = ["admin", "teacher"];
export const STAFF_ROLES: UserRole[] = ["admin", "staff"];
export const PORTAL_ROLES: UserRole[] = ["parent", "student"];

export function hasRole(userRole: UserRole, allowed: UserRole[]): boolean {
  return allowed.includes(userRole);
}

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "teacher":
      return "/teacher";
    case "staff":
      return "/admin/fees";
    case "parent":
    case "student":
      return "/portal";
    default:
      return "/admin";
  }
}
