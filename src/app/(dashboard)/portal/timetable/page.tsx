import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { syncClerkUser } from "@/lib/auth/session";
import { getLinkedStudentsForPortal, verifyStudentAccess } from "@/lib/actions/portal";
import { getActiveAcademicYear } from "@/lib/actions/academic";
import { getTimetableSlots } from "@/lib/actions/timetable";
import { getStudent } from "@/lib/actions/people";
import { DAYS_OF_WEEK } from "@/lib/utils/helpers";

export default async function PortalTimetablePage({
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
        <PageHeader title="Timetable" />
        <Card><CardContent className="py-8 text-center">Access denied</CardContent></Card>
      </div>
    );
  }

  const [student, activeYear] = await Promise.all([
    getStudent(targetId),
    getActiveAcademicYear(),
  ]);

  const slots =
    activeYear && student?.classId && student?.sectionId
      ? await getTimetableSlots({
          academicYearId: activeYear.id,
          classId: student.classId,
          sectionId: student.sectionId,
        })
      : [];

  const child = children.find((c) => c.id === targetId);

  return (
    <div>
      <PageHeader
        title="Timetable"
        description={child ? `${child.firstName} ${child.lastName}` : undefined}
      />
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="p-3 text-left">Period</th>
              {[1, 2, 3, 4, 5].map((d) => (
                <th key={d} className="p-3 text-left">{DAYS_OF_WEEK[d]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(new Set(slots.map((s) => s.periodNumber))).sort().map((periodNum) => {
              const periodSlot = slots.find((s) => s.periodNumber === periodNum);
              return (
                <tr key={periodNum} className="border-b">
                  <td className="p-3 font-medium">
                    P{periodNum}
                    {periodSlot && (
                      <span className="text-muted-foreground block text-xs">
                        {periodSlot.startTime}-{periodSlot.endTime}
                      </span>
                    )}
                  </td>
                  {[1, 2, 3, 4, 5].map((day) => {
                    const slot = slots.find(
                      (s) => s.dayOfWeek === day && s.periodNumber === periodNum
                    );
                    return (
                      <td key={day} className="p-3">
                        {slot ? (
                          <div>
                            <p className="font-medium">{slot.subjectName}</p>
                            <p className="text-muted-foreground text-xs">{slot.teacherName ?? ""}</p>
                          </div>
                        ) : "—"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
