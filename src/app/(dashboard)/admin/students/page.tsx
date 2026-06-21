import Link from "next/link";
import { PageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getStudents } from "@/lib/actions/people";
import { getClasses, getSections } from "@/lib/actions/academic";

export default async function StudentsPage() {
  const [studentList, classList, sectionList] = await Promise.all([
    getStudents(),
    getClasses(),
    getSections(),
  ]);

  const classMap = Object.fromEntries(classList.map((c) => [c.id, c.name]));
  const sectionMap = Object.fromEntries(sectionList.map((s) => [s.id, s.name]));

  return (
    <div>
      <PageHeader
        title="Students"
        description="Manage student enrollment and profiles"
        action={
          <Button asChild>
            <Link href="/admin/students/new">Add Student</Link>
          </Button>
        }
      />
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Admission No</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {studentList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                  No students enrolled yet
                </TableCell>
              </TableRow>
            ) : (
              studentList.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-mono text-sm">{student.admissionNo}</TableCell>
                  <TableCell>
                    {student.firstName} {student.lastName}
                  </TableCell>
                  <TableCell>
                    {student.classId ? classMap[student.classId] ?? "—" : "—"}
                  </TableCell>
                  <TableCell>
                    {student.sectionId ? sectionMap[student.sectionId] ?? "—" : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={student.status === "active" ? "default" : "secondary"}>
                      {student.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/admin/students/${student.id}`}>View</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
