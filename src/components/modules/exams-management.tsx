"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createExam, createExamSchedule } from "@/lib/actions/grades";
import { saveGrades } from "@/lib/actions/grades";

type Exam = { id: string; name: string; examType: string };
type Schedule = { id: string; subjectName: string; classId: string; maxMarks: number };
type Subject = { id: string; name: string };
type ClassItem = { id: string; name: string };
type Section = { id: string; name: string; classId: string };

export function ExamsManagement({
  exams,
  subjects,
  classes,
  sections,
  academicYearId,
}: {
  exams: Exam[];
  subjects: Subject[];
  classes: ClassItem[];
  sections: Section[];
  academicYearId?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedExam, setSelectedExam] = useState(exams[0]?.id ?? "");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [gradeEntries, setGradeEntries] = useState<{ studentId: string; name: string; marks: string }[]>([]);
  const [selectedSchedule, setSelectedSchedule] = useState("");
  const [selectedSection, setSelectedSection] = useState("");

  async function loadSchedules(examId: string) {
    const res = await fetch(`/api/exams/schedules?examId=${examId}`);
    const data = await res.json();
    setSchedules(data);
  }

  async function loadGradeGrid(scheduleId: string, sectionId: string) {
    const res = await fetch(`/api/exams/grades?scheduleId=${scheduleId}&sectionId=${sectionId}`);
    const data = await res.json();
    if (data?.students) {
      setGradeEntries(
        data.students.map((s: { id: string; firstName: string; lastName: string; marksObtained: string | null }) => ({
          studentId: s.id,
          name: `${s.firstName} ${s.lastName}`,
          marks: s.marksObtained ?? "",
        }))
      );
    }
  }

  return (
    <Tabs defaultValue="exams">
      <TabsList>
        <TabsTrigger value="exams">Exams</TabsTrigger>
        <TabsTrigger value="grades">Grade Entry</TabsTrigger>
      </TabsList>

      <TabsContent value="exams" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Create Exam</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!academicYearId) return;
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createExam({
                      name: form.get("name") as string,
                      examType: form.get("examType") as "unit" | "midterm" | "final",
                      academicYearId,
                    });
                    toast.success("Exam created");
                    router.refresh();
                  } catch {
                    toast.error("Failed to create exam");
                  }
                });
              }}
            >
              <Input name="name" placeholder="Exam name" required />
              <Select name="examType" defaultValue="unit">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unit">Unit Test</SelectItem>
                  <SelectItem value="midterm">Midterm</SelectItem>
                  <SelectItem value="final">Final</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" disabled={isPending}>Create Exam</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Add Exam Schedule</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-5"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createExamSchedule({
                      examId: form.get("examId") as string,
                      subjectId: form.get("subjectId") as string,
                      classId: form.get("classId") as string,
                      maxMarks: parseInt(form.get("maxMarks") as string) || 100,
                      examDate: form.get("examDate") as string,
                    });
                    toast.success("Schedule added");
                    router.refresh();
                  } catch {
                    toast.error("Failed to add schedule");
                  }
                });
              }}
            >
              <Select name="examId" required>
                <SelectTrigger><SelectValue placeholder="Exam" /></SelectTrigger>
                <SelectContent>
                  {exams.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="subjectId" required>
                <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="classId" required>
                <SelectTrigger><SelectValue placeholder="Class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input name="maxMarks" type="number" placeholder="Max marks" defaultValue="100" />
              <Input name="examDate" type="date" />
              <Button type="submit" disabled={isPending}>Add Schedule</Button>
            </form>
          </CardContent>
        </Card>

        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Exam</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Schedules</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.map((exam) => (
                <TableRow key={exam.id}>
                  <TableCell>{exam.name}</TableCell>
                  <TableCell className="capitalize">{exam.examType}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => { setSelectedExam(exam.id); loadSchedules(exam.id); }}>
                      View Schedules
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="grades" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Enter Grades</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-4">
            <Select value={selectedExam} onValueChange={(v) => { const id = v ?? ""; setSelectedExam(id); if (id) loadSchedules(id); }}>
              <SelectTrigger><SelectValue placeholder="Exam" /></SelectTrigger>
              <SelectContent>
                {exams.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedSchedule} onValueChange={(v) => setSelectedSchedule(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Subject schedule" /></SelectTrigger>
              <SelectContent>
                {schedules.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.subjectName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedSection} onValueChange={(v) => setSelectedSection(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Section" /></SelectTrigger>
              <SelectContent>
                {sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button
              onClick={() => loadGradeGrid(selectedSchedule, selectedSection)}
              disabled={!selectedSchedule || !selectedSection}
            >
              Load Students
            </Button>
          </CardContent>
        </Card>

        {gradeEntries.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row justify-between">
              <CardTitle>Grade Entry</CardTitle>
              <Button
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    try {
                      await saveGrades(
                        selectedSchedule,
                        gradeEntries.filter((e) => e.marks).map((e) => ({
                          studentId: e.studentId,
                          marksObtained: e.marks,
                        }))
                      );
                      toast.success("Grades saved");
                    } catch {
                      toast.error("Failed to save grades");
                    }
                  });
                }}
              >
                Save Grades
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {gradeEntries.map((entry, i) => (
                <div key={entry.studentId} className="flex items-center justify-between rounded-lg border p-3">
                  <span>{entry.name}</span>
                  <Input
                    type="number"
                    className="w-24"
                    value={entry.marks}
                    onChange={(e) => {
                      const updated = [...gradeEntries];
                      updated[i] = { ...entry, marks: e.target.value };
                      setGradeEntries(updated);
                    }}
                    placeholder="Marks"
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </TabsContent>
    </Tabs>
  );
}
