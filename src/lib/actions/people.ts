"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, and } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  students,
  staff,
  users,
  guardians,
  studentGuardians,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";

export async function getStudents() {
  await requireRole(["admin", "teacher", "staff"]);
  return db
    .select({
      id: students.id,
      admissionNo: students.admissionNo,
      firstName: students.firstName,
      lastName: students.lastName,
      dateOfBirth: students.dateOfBirth,
      gender: students.gender,
      classId: students.classId,
      sectionId: students.sectionId,
      status: students.status,
      createdAt: students.createdAt,
    })
    .from(students)
    .orderBy(desc(students.createdAt));
}

export async function getStudent(id: string) {
  await requireRole(["admin", "teacher", "staff"]);
  const [student] = await db
    .select()
    .from(students)
    .where(eq(students.id, id))
    .limit(1);
  return student ?? null;
}

export async function createStudent(data: {
  admissionNo: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: "male" | "female" | "other";
  classId?: string;
  sectionId?: string;
  academicYearId?: string;
  address?: string;
  guardian?: {
    name: string;
    email?: string;
    phone: string;
    relationship: "father" | "mother" | "guardian";
  };
}) {
  await requireRole(["admin"]);

  const [student] = await db
    .insert(students)
    .values({
      admissionNo: data.admissionNo,
      firstName: data.firstName,
      lastName: data.lastName,
      dateOfBirth: data.dateOfBirth,
      gender: data.gender,
      classId: data.classId,
      sectionId: data.sectionId,
      academicYearId: data.academicYearId,
      address: data.address,
    })
    .returning();

  if (data.guardian) {
    const [guardian] = await db
      .insert(guardians)
      .values({
        name: data.guardian.name,
        email: data.guardian.email,
        phone: data.guardian.phone,
      })
      .returning();

    await db.insert(studentGuardians).values({
      studentId: student.id,
      guardianId: guardian.id,
      relationship: data.guardian.relationship,
      isPrimary: true,
    });
  }

  revalidatePath("/admin/students");
  return student;
}

export async function updateStudent(
  id: string,
  data: Partial<{
    firstName: string;
    lastName: string;
    classId: string;
    sectionId: string;
    status: "active" | "inactive" | "withdrawn";
    address: string;
  }>
) {
  await requireRole(["admin"]);
  const [updated] = await db
    .update(students)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(students.id, id))
    .returning();
  revalidatePath("/admin/students");
  return updated;
}

export async function getStaff() {
  await requireRole(["admin"]);
  return db
    .select({
      id: staff.id,
      employeeId: staff.employeeId,
      designation: staff.designation,
      department: staff.department,
      joinDate: staff.joinDate,
      isActive: staff.isActive,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
    })
    .from(staff)
    .innerJoin(users, eq(staff.userId, users.id))
    .orderBy(desc(staff.createdAt));
}

export async function createStaff(data: {
  email: string;
  name: string;
  phone?: string;
  role: "admin" | "teacher" | "staff";
  employeeId: string;
  designation: string;
  department: string;
  joinDate: string;
}) {
  await requireRole(["admin"]);

  const [user] = await db
    .insert(users)
    .values({
      clerkId: `pending_${Date.now()}`,
      email: data.email,
      name: data.name,
      phone: data.phone,
      role: data.role,
    })
    .returning();

  const [staffRecord] = await db
    .insert(staff)
    .values({
      userId: user.id,
      employeeId: data.employeeId,
      designation: data.designation,
      department: data.department,
      joinDate: data.joinDate,
    })
    .returning();

  revalidatePath("/admin/staff");
  return { user, staff: staffRecord };
}

export async function getStudentGuardians(studentId: string) {
  await requireRole(["admin", "teacher", "staff", "parent"]);
  return db
    .select({
      id: guardians.id,
      name: guardians.name,
      email: guardians.email,
      phone: guardians.phone,
      relationship: studentGuardians.relationship,
      isPrimary: studentGuardians.isPrimary,
    })
    .from(studentGuardians)
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(eq(studentGuardians.studentId, studentId));
}

export async function getStudentsByClassSection(
  classId: string,
  sectionId: string
) {
  await requireRole(["admin", "teacher", "staff"]);
  return db
    .select()
    .from(students)
    .where(
      and(
        eq(students.classId, classId),
        eq(students.sectionId, sectionId),
        eq(students.status, "active")
      )
    )
    .orderBy(students.firstName);
}
