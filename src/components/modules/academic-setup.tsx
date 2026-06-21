"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  createAcademicYear,
  createClass,
  createSection,
  createSubject,
} from "@/lib/actions/academic";
import { formatDate } from "@/lib/utils/helpers";

type Year = { id: string; name: string; startDate: string; endDate: string; isActive: boolean };
type ClassItem = { id: string; name: string; gradeLevel: number };
type SectionItem = { id: string; name: string; classId: string; capacity: number | null };
type SubjectItem = { id: string; name: string; code: string };

export function AcademicSetup({
  years,
  classes,
  sections,
  subjects,
}: {
  years: Year[];
  classes: ClassItem[];
  sections: SectionItem[];
  subjects: SubjectItem[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedClass, setSelectedClass] = useState(classes[0]?.id ?? "");

  function refresh() {
    router.refresh();
  }

  return (
    <Tabs defaultValue="years">
      <TabsList>
        <TabsTrigger value="years">Academic Years</TabsTrigger>
        <TabsTrigger value="classes">Classes & Sections</TabsTrigger>
        <TabsTrigger value="subjects">Subjects</TabsTrigger>
      </TabsList>

      <TabsContent value="years" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Add Academic Year</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createAcademicYear({
                      name: form.get("name") as string,
                      startDate: form.get("startDate") as string,
                      endDate: form.get("endDate") as string,
                      isActive: form.get("isActive") === "on",
                    });
                    toast.success("Academic year created");
                    e.currentTarget.reset();
                    refresh();
                  } catch {
                    toast.error("Failed to create academic year");
                  }
                });
              }}
            >
              <div className="space-y-2">
                <Label>Name</Label>
                <Input name="name" placeholder="2025-26" required />
              </div>
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input name="startDate" type="date" required />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input name="endDate" type="date" required />
              </div>
              <div className="flex items-end gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="isActive" /> Active
                </label>
                <Button type="submit" disabled={isPending}>Add</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {years.map((y) => (
                <TableRow key={y.id}>
                  <TableCell>{y.name}</TableCell>
                  <TableCell>{formatDate(y.startDate)} – {formatDate(y.endDate)}</TableCell>
                  <TableCell>{y.isActive ? "Yes" : "No"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="classes" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Add Class</CardTitle></CardHeader>
            <CardContent>
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  startTransition(async () => {
                    try {
                      await createClass({
                        name: form.get("name") as string,
                        gradeLevel: parseInt(form.get("gradeLevel") as string),
                      });
                      toast.success("Class created");
                      e.currentTarget.reset();
                      refresh();
                    } catch {
                      toast.error("Failed to create class");
                    }
                  });
                }}
              >
                <Input name="name" placeholder="Grade 10" required />
                <Input name="gradeLevel" type="number" placeholder="Grade level" required />
                <Button type="submit" disabled={isPending}>Add Class</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Add Section</CardTitle></CardHeader>
            <CardContent>
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  startTransition(async () => {
                    try {
                      await createSection({
                        classId: selectedClass,
                        name: form.get("name") as string,
                        capacity: parseInt(form.get("capacity") as string) || undefined,
                      });
                      toast.success("Section created");
                      e.currentTarget.reset();
                      refresh();
                    } catch {
                      toast.error("Failed to create section");
                    }
                  });
                }}
              >
                <select
                  className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <Input name="name" placeholder="Section A" required />
                <Input name="capacity" type="number" placeholder="Capacity" />
                <Button type="submit" disabled={isPending || !selectedClass}>Add Section</Button>
              </form>
            </CardContent>
          </Card>
        </div>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Sections</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>
                    {sections.filter((s) => s.classId === c.id).map((s) => s.name).join(", ") || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="subjects" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Add Subject</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createSubject({
                      name: form.get("name") as string,
                      code: form.get("code") as string,
                    });
                    toast.success("Subject created");
                    e.currentTarget.reset();
                    refresh();
                  } catch {
                    toast.error("Failed to create subject");
                  }
                });
              }}
            >
              <Input name="name" placeholder="Mathematics" required />
              <Input name="code" placeholder="MATH" required />
              <Button type="submit" disabled={isPending}>Add Subject</Button>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subjects.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono">{s.code}</TableCell>
                  <TableCell>{s.name}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>
    </Tabs>
  );
}
