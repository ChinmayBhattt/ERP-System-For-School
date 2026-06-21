import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getStudent, getStudentGuardians } from "@/lib/actions/people";
import { getClasses, getSections } from "@/lib/actions/academic";
import { formatDate } from "@/lib/utils/helpers";

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [student, guardians, classes, sections] = await Promise.all([
    getStudent(id),
    getStudentGuardians(id),
    getClasses(),
    getSections(),
  ]);

  if (!student) notFound();

  const className = classes.find((c) => c.id === student.classId)?.name ?? "—";
  const sectionName = sections.find((s) => s.id === student.sectionId)?.name ?? "—";

  return (
    <div>
      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={`Admission: ${student.admissionNo}`}
        action={
          <Button variant="outline" asChild>
            <Link href="/admin/students">Back to List</Link>
          </Button>
        }
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge>{student.status}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date of Birth</span>
              <span>{formatDate(student.dateOfBirth)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Gender</span>
              <span className="capitalize">{student.gender}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Class</span>
              <span>{className}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Section</span>
              <span>{sectionName}</span>
            </div>
            {student.address && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Address</span>
                <span>{student.address}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Guardians</CardTitle>
          </CardHeader>
          <CardContent>
            {guardians.length === 0 ? (
              <p className="text-muted-foreground text-sm">No guardians linked</p>
            ) : (
              <div className="space-y-4">
                {guardians.map((g) => (
                  <div key={g.id} className="rounded-lg border p-3 text-sm">
                    <p className="font-medium">{g.name}</p>
                    <p className="text-muted-foreground capitalize">{g.relationship}</p>
                    <p>{g.phone}</p>
                    {g.email && <p>{g.email}</p>}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
