"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, count } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  academicYears,
  classes,
  sections,
  subjects,
  students,
  staff,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";

export async function getAcademicYears() {
  await requireRole(["admin", "teacher", "staff"]);
  return db.select().from(academicYears).orderBy(desc(academicYears.startDate));
}

export async function getActiveAcademicYear() {
  const [year] = await db
    .select()
    .from(academicYears)
    .where(eq(academicYears.isActive, true))
    .limit(1);
  return year ?? null;
}

export async function createAcademicYear(data: {
  name: string;
  startDate: string;
  endDate: string;
  isActive?: boolean;
}) {
  await requireRole(["admin"]);

  if (data.isActive) {
    await db.update(academicYears).set({ isActive: false });
  }

  const [created] = await db
    .insert(academicYears)
    .values({
      name: data.name,
      startDate: data.startDate,
      endDate: data.endDate,
      isActive: data.isActive ?? false,
    })
    .returning();

  revalidatePath("/admin/classes");
  return created;
}

export async function getClasses() {
  await requireRole(["admin", "teacher", "staff"]);
  return db
    .select()
    .from(classes)
    .where(eq(classes.isActive, true))
    .orderBy(classes.gradeLevel);
}

export async function createClass(data: {
  name: string;
  gradeLevel: number;
  description?: string;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(classes).values(data).returning();
  revalidatePath("/admin/classes");
  return created;
}

export async function getSections(classId?: string) {
  await requireRole(["admin", "teacher", "staff"]);
  if (classId) {
    return db
      .select()
      .from(sections)
      .where(eq(sections.classId, classId))
      .orderBy(sections.name);
  }
  return db.select().from(sections).orderBy(sections.name);
}

export async function createSection(data: {
  classId: string;
  name: string;
  capacity?: number;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(sections).values(data).returning();
  revalidatePath("/admin/classes");
  return created;
}

export async function getSubjects() {
  await requireRole(["admin", "teacher", "staff"]);
  return db
    .select()
    .from(subjects)
    .where(eq(subjects.isActive, true))
    .orderBy(subjects.name);
}

export async function createSubject(data: {
  name: string;
  code: string;
  description?: string;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(subjects).values(data).returning();
  revalidatePath("/admin/classes");
  return created;
}

export async function getDashboardStats() {
  await requireRole(["admin", "teacher", "staff"]);

  const [studentResult] = await db
    .select({ count: count() })
    .from(students)
    .where(eq(students.status, "active"));
  const [staffResult] = await db
    .select({ count: count() })
    .from(staff)
    .where(eq(staff.isActive, true));
  const [classResult] = await db
    .select({ count: count() })
    .from(classes)
    .where(eq(classes.isActive, true));

  return {
    students: studentResult?.count ?? 0,
    staff: staffResult?.count ?? 0,
    classes: classResult?.count ?? 0,
  };
}
