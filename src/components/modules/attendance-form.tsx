"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { markAttendance } from "@/lib/actions/attendance";

type Student = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNo: string;
};

type Record = {
  studentId: string;
  status: "present" | "absent" | "late" | "excused";
  firstName?: string;
  lastName?: string;
  admissionNo?: string;
};

export function AttendanceForm({
  classes,
  sections,
  initialDate,
}: {
  classes: { id: string; name: string }[];
  sections: { id: string; name: string; classId: string }[];
  initialDate: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [date, setDate] = useState(initialDate);
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [sectionId, setSectionId] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<Record[]>([]);
  const [loaded, setLoaded] = useState(false);

  const filteredSections = sections.filter((s) => s.classId === classId);

  async function loadStudents() {
    if (!classId || !sectionId) return;
    const res = await fetch(
      `/api/attendance/form?date=${date}&classId=${classId}&sectionId=${sectionId}`
    );
    const data = await res.json();
    setStudents(data.students ?? []);
    setRecords(
      (data.records ?? data.students ?? []).map(
        (s: Student & { status?: string; studentId?: string }) => ({
          studentId: s.studentId ?? s.id,
          status: (s.status as Record["status"]) ?? "present",
          firstName: s.firstName,
          lastName: s.lastName,
          admissionNo: s.admissionNo,
        })
      )
    );
    setLoaded(true);
  }

  function toggleStatus(studentId: string, status: Record["status"]) {
    setRecords((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  }

  function handleSave() {
    startTransition(async () => {
      try {
        await markAttendance({
          date,
          classId,
          sectionId,
          records: records.map((r) => ({
            studentId: r.studentId,
            status: r.status,
          })),
        });
        toast.success("Attendance saved");
        router.refresh();
      } catch {
        toast.error("Failed to save attendance");
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Mark Attendance</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div className="space-y-2">
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Class</Label>
            <Select value={classId} onValueChange={(v) => { setClassId(v ?? ""); setSectionId(""); setLoaded(false); }}>
              <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Section</Label>
            <Select value={sectionId} onValueChange={(v) => { setSectionId(v ?? ""); setLoaded(false); }}>
              <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
              <SelectContent>
                {filteredSections.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={loadStudents} disabled={!classId || !sectionId}>Load Students</Button>
          </div>
        </CardContent>
      </Card>

      {loaded && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Roll Call ({records.length} students)</CardTitle>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending ? "Saving..." : "Save Attendance"}
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {records.map((r) => (
              <div key={r.studentId} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="font-medium">{r.firstName} {r.lastName}</p>
                  <p className="text-muted-foreground text-sm">{r.admissionNo}</p>
                </div>
                <div className="flex gap-1">
                  {(["present", "absent", "late", "excused"] as const).map((status) => (
                    <Badge
                      key={status}
                      variant={r.status === status ? "default" : "outline"}
                      className="cursor-pointer capitalize"
                      onClick={() => toggleStatus(r.studentId, status)}
                    >
                      {status}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
