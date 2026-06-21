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
import { createStudent } from "@/lib/actions/people";

type ClassOption = { id: string; name: string };
type SectionOption = { id: string; name: string; classId: string };

export function StudentForm({
  classes,
  sections,
  academicYearId,
}: {
  classes: ClassOption[];
  sections: SectionOption[];
  academicYearId?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [gender, setGender] = useState<"male" | "female" | "other">("male");
  const [relationship, setRelationship] = useState<"father" | "mother" | "guardian">("mother");
  const [classId, setClassId] = useState("");
  const filteredSections = sections.filter((s) => s.classId === classId);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await createStudent({
          admissionNo: form.get("admissionNo") as string,
          firstName: form.get("firstName") as string,
          lastName: form.get("lastName") as string,
          dateOfBirth: form.get("dateOfBirth") as string,
          gender,
          classId: classId || undefined,
          sectionId: (form.get("sectionId") as string) || undefined,
          academicYearId,
          address: (form.get("address") as string) || undefined,
          guardian: {
            name: form.get("guardianName") as string,
            email: (form.get("guardianEmail") as string) || undefined,
            phone: form.get("guardianPhone") as string,
            relationship,
          },
        });
        toast.success("Student enrolled successfully");
        router.push("/admin/students");
      } catch {
        toast.error("Failed to enroll student");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Student Information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="admissionNo">Admission Number</Label>
            <Input id="admissionNo" name="admissionNo" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dateOfBirth">Date of Birth</Label>
            <Input id="dateOfBirth" name="dateOfBirth" type="date" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="firstName">First Name</Label>
            <Input id="firstName" name="firstName" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Last Name</Label>
            <Input id="lastName" name="lastName" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gender">Gender</Label>
            <Select value={gender} onValueChange={(v) => setGender(v as typeof gender)}>
              <SelectTrigger>
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" name="address" />
          </div>
          <div className="space-y-2">
            <Label>Class</Label>
            <Select value={classId} onValueChange={(v) => setClassId(v ?? "")}>
              <SelectTrigger>
                <SelectValue placeholder="Select class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sectionId">Section</Label>
            <Select name="sectionId" disabled={!classId}>
              <SelectTrigger>
                <SelectValue placeholder="Select section" />
              </SelectTrigger>
              <SelectContent>
                {filteredSections.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Guardian Information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="guardianName">Guardian Name</Label>
            <Input id="guardianName" name="guardianName" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="guardianPhone">Phone</Label>
            <Input id="guardianPhone" name="guardianPhone" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="guardianEmail">Email</Label>
            <Input id="guardianEmail" name="guardianEmail" type="email" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="relationship">Relationship</Label>
            <Select value={relationship} onValueChange={(v) => setRelationship(v as typeof relationship)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="father">Father</SelectItem>
                <SelectItem value="mother">Mother</SelectItem>
                <SelectItem value="guardian">Guardian</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Enrolling..." : "Enroll Student"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}