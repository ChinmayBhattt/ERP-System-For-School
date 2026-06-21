import { PageHeader } from "@/components/layout/dashboard-shell";
import { AttendanceForm } from "@/components/modules/attendance-form";
import { getClasses, getSections } from "@/lib/actions/academic";
import { getDailyAttendanceReport } from "@/lib/actions/attendance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AttendancePage() {
  const today = new Date().toISOString().split("T")[0];
  const [classes, sections, report] = await Promise.all([
    getClasses(),
    getSections(),
    getDailyAttendanceReport(today),
  ]);

  return (
    <div>
      <PageHeader
        title="Attendance"
        description="Mark and review daily attendance"
      />
      {report.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Today&apos;s Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              {report.length} class sections marked ·{" "}
              {report.reduce((a, r) => a + r.present, 0)} present ·{" "}
              {report.reduce((a, r) => a + r.absent, 0)} absent
            </p>
          </CardContent>
        </Card>
      )}
      <AttendanceForm classes={classes} sections={sections} initialDate={today} />
    </div>
  );
}
