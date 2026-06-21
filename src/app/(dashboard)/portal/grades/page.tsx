import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { syncClerkUser } from "@/lib/auth/session";
import { getLinkedStudentsForPortal, verifyStudentAccess } from "@/lib/actions/portal";
import { getExams, getStudentReportCard } from "@/lib/actions/grades";
import { getActiveAcademicYear } from "@/lib/actions/academic";

export default async function PortalGradesPage({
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
        <PageHeader title="Grades" />
        <Card><CardContent className="py-8 text-center">Access denied</CardContent></Card>
      </div>
    );
  }

  const activeYear = await getActiveAcademicYear();
  const exams = activeYear ? await getExams(activeYear.id) : [];
  const child = children.find((c) => c.id === targetId);

  const reportCards = await Promise.all(
    exams.map((exam) => getStudentReportCard(targetId, exam.id))
  );

  return (
    <div>
      <PageHeader
        title="Grades"
        description={child ? `${child.firstName} ${child.lastName}` : undefined}
      />
      <div className="space-y-6">
        {reportCards.map(({ exam, results }) => (
          <Card key={exam?.id}>
            <CardHeader>
              <CardTitle>{exam?.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {results.map((r) => (
                <div key={r.scheduleId} className="flex items-center justify-between text-sm">
                  <span>{r.subjectName}</span>
                  <div className="flex items-center gap-2">
                    <span>{r.marksObtained ?? "—"} / {r.maxMarks}</span>
                    {r.gradeLetter && <Badge variant="outline">{r.gradeLetter}</Badge>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
