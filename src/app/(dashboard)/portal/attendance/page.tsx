import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { syncClerkUser } from "@/lib/auth/session";
import { getLinkedStudentsForPortal, verifyStudentAccess } from "@/lib/actions/portal";
import { getStudentAttendanceSummary } from "@/lib/actions/attendance";
import { formatDate } from "@/lib/utils/helpers";

export default async function PortalAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string }>;
}) {
  const user = await syncClerkUser();
  if (!user) return null;

  const { student: studentId } = await searchParams;
  const children = await getLinkedStudentsForPortal(user.id);
  const targetId = studentId ?? children[0]?.id;

  if (!targetId || !(await verifyStudentAccess(user.id, targetId))) {
    return (
      <div>
        <PageHeader title="Attendance" />
        <Card><CardContent className="py-8 text-center">Access denied</CardContent></Card>
      </div>
    );
  }

  const summary = await getStudentAttendanceSummary(targetId);
  const child = children.find((c) => c.id === targetId);

  return (
    <div>
      <PageHeader
        title="Attendance"
        description={child ? `${child.firstName} ${child.lastName}` : undefined}
      />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-sm">Attendance Rate</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{summary.percentage}%</p></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Present</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{summary.present}</p></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Absent</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{summary.absent}</p></CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Recent Records</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {summary.records.slice(0, 20).map((r, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span>{formatDate(r.date)}</span>
              <span className="capitalize">{r.status}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
