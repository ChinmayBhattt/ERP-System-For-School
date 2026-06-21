import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ClipboardList, BookOpen, Calendar } from "lucide-react";

export default function TeacherDashboardPage() {
  return (
    <div>
      <PageHeader title="Teacher Dashboard" description="Your teaching tools" />
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardList className="h-5 w-5" /> Attendance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4 text-sm">Mark daily roll call for your classes</p>
            <Button asChild><Link href="/teacher/attendance">Mark Attendance</Link></Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-5 w-5" /> Grades
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4 text-sm">Enter exam marks for students</p>
            <Button asChild><Link href="/teacher/grades">Enter Grades</Link></Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5" /> Timetable
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4 text-sm">View your weekly schedule</p>
            <Button asChild><Link href="/teacher/timetable">View Schedule</Link></Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
