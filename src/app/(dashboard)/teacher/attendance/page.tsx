import { PageHeader } from "@/components/layout/dashboard-shell";
import { AttendanceForm } from "@/components/modules/attendance-form";
import { getClasses, getSections } from "@/lib/actions/academic";

export default async function TeacherAttendancePage() {
  const today = new Date().toISOString().split("T")[0];
  const [classes, sections] = await Promise.all([getClasses(), getSections()]);

  return (
    <div>
      <PageHeader title="Mark Attendance" description="Record daily attendance for your class" />
      <AttendanceForm classes={classes} sections={sections} initialDate={today} />
    </div>
  );
}
