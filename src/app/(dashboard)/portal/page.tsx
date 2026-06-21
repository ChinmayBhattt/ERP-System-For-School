import Link from "next/link";
import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { syncClerkUser } from "@/lib/auth/session";
import { getPortalDashboard } from "@/lib/actions/portal";
import { formatDate } from "@/lib/utils/helpers";

export default async function PortalHomePage() {
  const user = await syncClerkUser();
  if (!user) return null;

  const { children, announcements } = await getPortalDashboard(user.id);

  return (
    <div>
      <PageHeader
        title="Parent Portal"
        description="View your children's school information"
      />

      <div className="mb-8 grid gap-4 md:grid-cols-2">
        {children.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground py-8 text-center">
              No linked students found. Contact the school admin.
            </CardContent>
          </Card>
        ) : (
          children.map((child) => (
            <Card key={child.id}>
              <CardHeader>
                <CardTitle>{child.firstName} {child.lastName}</CardTitle>
                <p className="text-muted-foreground text-sm">{child.admissionNo}</p>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/portal/attendance?student=${child.id}`}>Attendance</Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/portal/grades?student=${child.id}`}>Grades</Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/portal/fees?student=${child.id}`}>Fees</Link>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/portal/timetable?student=${child.id}`}>Timetable</Link>
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Announcements</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {announcements.length === 0 ? (
            <p className="text-muted-foreground text-sm">No announcements</p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="border-b pb-4 last:border-0">
                <p className="font-medium">{a.title}</p>
                <p className="text-muted-foreground mt-1 text-sm line-clamp-2">{a.content}</p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {a.publishedAt ? formatDate(a.publishedAt) : ""}
                </p>
              </div>
            ))
          )}
          <Button variant="link" className="px-0" asChild>
            <Link href="/portal/announcements">View all</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
