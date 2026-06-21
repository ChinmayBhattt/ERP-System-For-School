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
import { createPeriod, createRoom, createTimetableSlot, deleteTimetableSlot } from "@/lib/actions/timetable";
import { DAYS_OF_WEEK } from "@/lib/utils/helpers";

type Period = { id: string; periodNumber: number; startTime: string; endTime: string };
type Slot = {
  id: string;
  dayOfWeek: number;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  teacherName: string | null;
  roomName: string | null;
};
type ClassItem = { id: string; name: string };
type Section = { id: string; name: string; classId: string };
type Subject = { id: string; name: string };
type Teacher = { id: string; name: string };
type Room = { id: string; name: string };

export function TimetableManagement({
  periods,
  rooms,
  slots,
  classes,
  sections,
  subjects,
  teachers,
  academicYearId,
}: {
  periods: Period[];
  rooms: Room[];
  slots: Slot[];
  classes: ClassItem[];
  sections: Section[];
  subjects: Subject[];
  teachers: Teacher[];
  academicYearId?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [sectionId, setSectionId] = useState("");
  const filteredSections = sections.filter((s) => s.classId === classId);
  const filteredSlots = slots.filter(
    (s) => !classId || slots.length > 0
  );

  return (
    <Tabs defaultValue="grid">
      <TabsList>
        <TabsTrigger value="grid">Weekly Grid</TabsTrigger>
        <TabsTrigger value="setup">Periods & Rooms</TabsTrigger>
        <TabsTrigger value="add">Add Slot</TabsTrigger>
      </TabsList>

      <TabsContent value="grid">
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="p-3 text-left">Period</th>
                {DAYS_OF_WEEK.slice(1, 6).map((day, i) => (
                  <th key={day} className="p-3 text-left">{day}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {periods.map((period) => (
                <tr key={period.id} className="border-b">
                  <td className="p-3 font-medium">
                    P{period.periodNumber}<br />
                    <span className="text-muted-foreground text-xs">{period.startTime}-{period.endTime}</span>
                  </td>
                  {[1, 2, 3, 4, 5].map((day) => {
                    const slot = filteredSlots.find(
                      (s) => s.dayOfWeek === day && s.periodNumber === period.periodNumber
                    );
                    return (
                      <td key={day} className="p-3">
                        {slot ? (
                          <div className="rounded bg-primary/5 p-2">
                            <p className="font-medium">{slot.subjectName}</p>
                            <p className="text-muted-foreground text-xs">{slot.teacherName ?? "—"}</p>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="mt-1 h-6 text-xs"
                              onClick={() => {
                                startTransition(async () => {
                                  await deleteTimetableSlot(slot.id);
                                  toast.success("Slot removed");
                                  router.refresh();
                                });
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TabsContent>

      <TabsContent value="setup" className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Add Period</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createPeriod({
                      periodNumber: parseInt(form.get("periodNumber") as string),
                      startTime: form.get("startTime") as string,
                      endTime: form.get("endTime") as string,
                    });
                    toast.success("Period added");
                    router.refresh();
                  } catch {
                    toast.error("Failed to add period");
                  }
                });
              }}
            >
              <Input name="periodNumber" type="number" placeholder="Period #" required />
              <Input name="startTime" placeholder="08:00" required />
              <Input name="endTime" placeholder="08:45" required />
              <Button type="submit" disabled={isPending}>Add Period</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Add Room</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createRoom({ name: form.get("name") as string });
                    toast.success("Room added");
                    router.refresh();
                  } catch {
                    toast.error("Failed to add room");
                  }
                });
              }}
            >
              <Input name="name" placeholder="Room 101" required />
              <Button type="submit" disabled={isPending}>Add Room</Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="add">
        <Card>
          <CardHeader><CardTitle>Add Timetable Slot</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!academicYearId) return;
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createTimetableSlot({
                      academicYearId,
                      dayOfWeek: parseInt(form.get("dayOfWeek") as string),
                      periodId: form.get("periodId") as string,
                      classId: form.get("classId") as string,
                      sectionId: form.get("sectionId") as string,
                      subjectId: form.get("subjectId") as string,
                      teacherId: (form.get("teacherId") as string) || undefined,
                      roomId: (form.get("roomId") as string) || undefined,
                    });
                    toast.success("Slot added");
                    router.refresh();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed to add slot");
                  }
                });
              }}
            >
              <Select name="dayOfWeek" required>
                <SelectTrigger><SelectValue placeholder="Day" /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((d) => (
                    <SelectItem key={d} value={String(d)}>{DAYS_OF_WEEK[d]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select name="periodId" required>
                <SelectTrigger><SelectValue placeholder="Period" /></SelectTrigger>
                <SelectContent>
                  {periods.map((p) => (
                    <SelectItem key={p.id} value={p.id}>P{p.periodNumber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select name="classId" value={classId} onValueChange={(v) => setClassId(v ?? "")} required>
                <SelectTrigger><SelectValue placeholder="Class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="sectionId" required>
                <SelectTrigger><SelectValue placeholder="Section" /></SelectTrigger>
                <SelectContent>
                  {filteredSections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="subjectId" required>
                <SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="teacherId">
                <SelectTrigger><SelectValue placeholder="Teacher" /></SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="roomId">
                <SelectTrigger><SelectValue placeholder="Room" /></SelectTrigger>
                <SelectContent>
                  {rooms.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button type="submit" disabled={isPending}>Add Slot</Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
