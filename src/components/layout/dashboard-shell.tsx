"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bus,
  Calendar,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Library,
  Megaphone,
  Receipt,
  School,
  Users,
  UserCog,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/db/schema";

type NavItem = {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
};

const adminNav: NavItem[] = [
  { title: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { title: "Students", href: "/admin/students", icon: GraduationCap },
  { title: "Staff", href: "/admin/staff", icon: UserCog },
  { title: "Classes", href: "/admin/classes", icon: School },
  { title: "Attendance", href: "/admin/attendance", icon: ClipboardList },
  { title: "Fees", href: "/admin/fees", icon: Receipt },
  { title: "Exams", href: "/admin/exams", icon: BookOpen },
  { title: "Timetable", href: "/admin/timetable", icon: Calendar },
  { title: "Library", href: "/admin/library", icon: Library },
  { title: "Transport", href: "/admin/transport", icon: Bus },
  { title: "Announcements", href: "/admin/announcements", icon: Megaphone },
];

const teacherNav: NavItem[] = [
  { title: "Dashboard", href: "/teacher", icon: LayoutDashboard },
  { title: "Attendance", href: "/teacher/attendance", icon: ClipboardList },
  { title: "Grades", href: "/teacher/grades", icon: BookOpen },
  { title: "Timetable", href: "/teacher/timetable", icon: Calendar },
];

const portalNav: NavItem[] = [
  { title: "Home", href: "/portal", icon: LayoutDashboard },
  { title: "Attendance", href: "/portal/attendance", icon: ClipboardList },
  { title: "Grades", href: "/portal/grades", icon: BookOpen },
  { title: "Fees", href: "/portal/fees", icon: Receipt },
  { title: "Timetable", href: "/portal/timetable", icon: Calendar },
  { title: "Announcements", href: "/portal/announcements", icon: Megaphone },
];

function getNavItems(role: UserRole): NavItem[] {
  switch (role) {
    case "admin":
      return adminNav;
    case "teacher":
      return teacherNav;
    case "staff":
      return adminNav.filter((item) =>
        ["Dashboard", "Fees", "Library", "Transport", "Students"].includes(
          item.title
        )
      );
    case "parent":
    case "student":
      return portalNav;
    default:
      return adminNav;
  }
}

export function AppSidebar({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const navItems = getNavItems(role);

  return (
    <Sidebar>
      <SidebarHeader className="border-b px-4 py-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <School className="h-6 w-6" />
          <span>School ERP</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    render={<Link href={item.href} />}
                    isActive={
                      pathname === item.href ||
                      (item.href !== "/admin" &&
                        item.href !== "/teacher" &&
                        item.href !== "/portal" &&
                        pathname.startsWith(item.href))
                    }
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-4">
        <div className="flex items-center gap-3">
          <UserButton />
          <div className="text-sm">
            <p className="font-medium capitalize">{role}</p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

export function DashboardShell({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <AppSidebar role={role} />
      <main className="flex min-h-screen flex-1 flex-col">
        <header className="flex h-14 items-center gap-4 border-b px-6">
          <SidebarTrigger />
        </header>
        <div className="flex-1 p-6">{children}</div>
      </main>
    </SidebarProvider>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={cn("mb-6 flex items-start justify-between gap-4")}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && (
          <p className="text-muted-foreground mt-1 text-sm">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
