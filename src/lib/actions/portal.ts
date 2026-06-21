"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, and, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  announcements,
  guardians,
  studentGuardians,
  students,
  users,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";

export async function getAnnouncements(publishedOnly = true) {
  await requireRole(["admin", "teacher", "staff", "parent", "student"]);

  if (publishedOnly) {
    return db
      .select({
        id: announcements.id,
        title: announcements.title,
        content: announcements.content,
        publishedAt: announcements.publishedAt,
        authorName: users.name,
      })
      .from(announcements)
      .leftJoin(users, eq(announcements.authorId, users.id))
      .where(eq(announcements.isPublished, true))
      .orderBy(desc(announcements.publishedAt));
  }

  return db
    .select({
      id: announcements.id,
      title: announcements.title,
      content: announcements.content,
      isPublished: announcements.isPublished,
      publishedAt: announcements.publishedAt,
      authorName: users.name,
    })
    .from(announcements)
    .leftJoin(users, eq(announcements.authorId, users.id))
    .orderBy(desc(announcements.publishedAt));
}

export async function createAnnouncement(data: {
  title: string;
  content: string;
  isPublished?: boolean;
}) {
  const user = await requireRole(["admin"]);
  const [created] = await db
    .insert(announcements)
    .values({
      title: data.title,
      content: data.content,
      authorId: user.id,
      isPublished: data.isPublished ?? true,
    })
    .returning();
  revalidatePath("/admin/announcements");
  revalidatePath("/portal/announcements");
  return created;
}

export async function getLinkedStudentsForPortal(userId: string) {
  await requireRole(["parent", "student"]);

  const [guardian] = await db
    .select()
    .from(guardians)
    .where(eq(guardians.userId, userId))
    .limit(1);

  if (guardian) {
    return db
      .select({
        id: students.id,
        firstName: students.firstName,
        lastName: students.lastName,
        admissionNo: students.admissionNo,
        classId: students.classId,
        sectionId: students.sectionId,
        relationship: studentGuardians.relationship,
      })
      .from(studentGuardians)
      .innerJoin(students, eq(studentGuardians.studentId, students.id))
      .where(eq(studentGuardians.guardianId, guardian.id));
  }

  const [student] = await db
    .select()
    .from(students)
    .where(eq(students.userId, userId))
    .limit(1);

  if (student) {
    return [
      {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        admissionNo: student.admissionNo,
        classId: student.classId,
        sectionId: student.sectionId,
        relationship: "self" as const,
      },
    ];
  }

  return [];
}

export async function verifyStudentAccess(userId: string, studentId: string) {
  const linked = await getLinkedStudentsForPortal(userId);
  return linked.some((s) => s.id === studentId);
}

export async function getPortalDashboard(userId: string) {
  const user = await requireRole(["parent", "student"]);
  const children = await getLinkedStudentsForPortal(user.id);
  const recentAnnouncements = await getAnnouncements(true);
  return {
    children,
    announcements: recentAnnouncements.slice(0, 5),
  };
}

export async function getStudentsForGuardianCheck(studentIds: string[]) {
  if (studentIds.length === 0) return [];
  return db
    .select()
    .from(students)
    .where(inArray(students.id, studentIds));
}
