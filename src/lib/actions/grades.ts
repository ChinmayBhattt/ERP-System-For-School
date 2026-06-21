"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, and } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  exams,
  examSchedules,
  grades,
  students,
  subjects,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";
import { getGradeLetter } from "@/lib/utils/helpers";
import { getStudentsByClassSection } from "./people";

export async function getExams(academicYearId?: string) {
  await requireRole(["admin", "teacher", "staff"]);
  if (academicYearId) {
    return db
      .select()
      .from(exams)
      .where(eq(exams.academicYearId, academicYearId))
      .orderBy(desc(exams.createdAt));
  }
  return db.select().from(exams).orderBy(desc(exams.createdAt));
}

export async function createExam(data: {
  name: string;
  examType: "unit" | "midterm" | "final";
  academicYearId: string;
  startDate?: string;
  endDate?: string;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(exams).values(data).returning();
  revalidatePath("/admin/exams");
  return created;
}

export async function getExamSchedules(examId: string) {
  await requireRole(["admin", "teacher", "staff"]);
  return db
    .select({
      id: examSchedules.id,
      examId: examSchedules.examId,
      subjectId: examSchedules.subjectId,
      classId: examSchedules.classId,
      maxMarks: examSchedules.maxMarks,
      examDate: examSchedules.examDate,
      subjectName: subjects.name,
    })
    .from(examSchedules)
    .innerJoin(subjects, eq(examSchedules.subjectId, subjects.id))
    .where(eq(examSchedules.examId, examId));
}

export async function createExamSchedule(data: {
  examId: string;
  subjectId: string;
  classId: string;
  maxMarks?: number;
  examDate?: string;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(examSchedules).values(data).returning();
  revalidatePath("/admin/exams");
  return created;
}

export async function getGradeEntryGrid(scheduleId: string, sectionId: string) {
  await requireRole(["admin", "teacher"]);

  const [schedule] = await db
    .select()
    .from(examSchedules)
    .where(eq(examSchedules.id, scheduleId))
    .limit(1);

  if (!schedule) return null;

  const studentList = await getStudentsByClassSection(schedule.classId, sectionId);

  const existingGrades = await db
    .select()
    .from(grades)
    .where(eq(grades.examScheduleId, scheduleId));

  return {
    schedule,
    students: studentList.map((s) => {
      const grade = existingGrades.find((g) => g.studentId === s.id);
      return {
        ...s,
        marksObtained: grade?.marksObtained ?? null,
        gradeLetter: grade?.gradeLetter ?? null,
        remarks: grade?.remarks ?? null,
        gradeId: grade?.id ?? null,
      };
    }),
  };
}

export async function saveGrades(
  scheduleId: string,
  entries: {
    studentId: string;
    marksObtained: string;
    remarks?: string;
  }[]
) {
  const user = await requireRole(["admin", "teacher"]);

  const [schedule] = await db
    .select()
    .from(examSchedules)
    .where(eq(examSchedules.id, scheduleId))
    .limit(1);

  if (!schedule) throw new Error("Schedule not found");

  for (const entry of entries) {
    const marks = parseFloat(entry.marksObtained);
    const gradeLetter = getGradeLetter(marks, schedule.maxMarks);

    const [existing] = await db
      .select()
      .from(grades)
      .where(
        and(
          eq(grades.examScheduleId, scheduleId),
          eq(grades.studentId, entry.studentId)
        )
      )
      .limit(1);

    if (existing) {
      await db
        .update(grades)
        .set({
          marksObtained: entry.marksObtained,
          gradeLetter,
          remarks: entry.remarks,
          enteredById: user.id,
          updatedAt: new Date(),
        })
        .where(eq(grades.id, existing.id));
    } else {
      await db.insert(grades).values({
        examScheduleId: scheduleId,
        studentId: entry.studentId,
        marksObtained: entry.marksObtained,
        gradeLetter,
        remarks: entry.remarks,
        enteredById: user.id,
      });
    }
  }

  revalidatePath("/admin/exams");
  revalidatePath("/teacher/grades");
}

export async function getStudentReportCard(studentId: string, examId: string) {
  await requireRole(["admin", "teacher", "staff", "parent", "student"]);

  const schedules = await db
    .select({
      scheduleId: examSchedules.id,
      subjectName: subjects.name,
      maxMarks: examSchedules.maxMarks,
      examDate: examSchedules.examDate,
    })
    .from(examSchedules)
    .innerJoin(subjects, eq(examSchedules.subjectId, subjects.id))
    .where(eq(examSchedules.examId, examId));

  const results = await Promise.all(
    schedules.map(async (schedule) => {
      const [grade] = await db
        .select()
        .from(grades)
        .where(
          and(
            eq(grades.examScheduleId, schedule.scheduleId),
            eq(grades.studentId, studentId)
          )
        )
        .limit(1);

      return {
        ...schedule,
        marksObtained: grade?.marksObtained ?? null,
        gradeLetter: grade?.gradeLetter ?? null,
        remarks: grade?.remarks ?? null,
      };
    })
  );

  const [student] = await db
    .select()
    .from(students)
    .where(eq(students.id, studentId))
    .limit(1);

  const [exam] = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);

  return { student, exam, results };
}

export async function getClassPerformance(scheduleId: string) {
  await requireRole(["admin", "teacher"]);

  const allGrades = await db
    .select({
      marksObtained: grades.marksObtained,
      maxMarks: examSchedules.maxMarks,
    })
    .from(grades)
    .innerJoin(examSchedules, eq(grades.examScheduleId, examSchedules.id))
    .where(eq(grades.examScheduleId, scheduleId));

  const marks = allGrades
    .map((g) => parseFloat(g.marksObtained ?? "0"))
    .filter((m) => !isNaN(m));

  const maxMarks = allGrades[0]?.maxMarks ?? 100;
  const avg = marks.length > 0 ? marks.reduce((a, b) => a + b, 0) / marks.length : 0;
  const passCount = marks.filter((m) => m >= maxMarks * 0.4).length;

  return {
    totalStudents: marks.length,
    average: Math.round(avg * 100) / 100,
    passRate: marks.length > 0 ? Math.round((passCount / marks.length) * 100) : 0,
    highest: marks.length > 0 ? Math.max(...marks) : 0,
    lowest: marks.length > 0 ? Math.min(...marks) : 0,
  };
}
