"use server";

import { revalidatePath } from "next/cache";
import { eq, and, sql, gte, lte, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  attendanceSessions,
  attendanceRecords,
  students,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";
import { getStudentsByClassSection } from "./people";

export async function getAttendanceSessions(filters?: {
  classId?: string;
  sectionId?: string;
  startDate?: string;
  endDate?: string;
}) {
  await requireRole(["admin", "teacher", "staff"]);

  let query = db
    .select()
    .from(attendanceSessions)
    .orderBy(desc(attendanceSessions.date))
    .$dynamic();

  const conditions = [];
  if (filters?.classId) conditions.push(eq(attendanceSessions.classId, filters.classId));
  if (filters?.sectionId) conditions.push(eq(attendanceSessions.sectionId, filters.sectionId));
  if (filters?.startDate) conditions.push(gte(attendanceSessions.date, filters.startDate));
  if (filters?.endDate) conditions.push(lte(attendanceSessions.date, filters.endDate));

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  return query;
}

export async function getAttendanceSession(sessionId: string) {
  await requireRole(["admin", "teacher", "staff"]);
  const [session] = await db
    .select()
    .from(attendanceSessions)
    .where(eq(attendanceSessions.id, sessionId))
    .limit(1);
  return session ?? null;
}

export async function getAttendanceRecords(sessionId: string) {
  await requireRole(["admin", "teacher", "staff"]);
  return db
    .select({
      id: attendanceRecords.id,
      studentId: attendanceRecords.studentId,
      status: attendanceRecords.status,
      remarks: attendanceRecords.remarks,
      firstName: students.firstName,
      lastName: students.lastName,
      admissionNo: students.admissionNo,
    })
    .from(attendanceRecords)
    .innerJoin(students, eq(attendanceRecords.studentId, students.id))
    .where(eq(attendanceRecords.sessionId, sessionId))
    .orderBy(students.firstName);
}

export async function markAttendance(data: {
  date: string;
  classId: string;
  sectionId: string;
  records: { studentId: string; status: "present" | "absent" | "late" | "excused"; remarks?: string }[];
}) {
  const user = await requireRole(["admin", "teacher"]);

  const [existing] = await db
    .select()
    .from(attendanceSessions)
    .where(
      and(
        eq(attendanceSessions.date, data.date),
        eq(attendanceSessions.classId, data.classId),
        eq(attendanceSessions.sectionId, data.sectionId)
      )
    )
    .limit(1);

  let sessionId: string;

  if (existing) {
    sessionId = existing.id;
    await db
      .update(attendanceSessions)
      .set({ markedById: user.id, updatedAt: new Date() })
      .where(eq(attendanceSessions.id, sessionId));
    await db
      .delete(attendanceRecords)
      .where(eq(attendanceRecords.sessionId, sessionId));
  } else {
    const [session] = await db
      .insert(attendanceSessions)
      .values({
        date: data.date,
        classId: data.classId,
        sectionId: data.sectionId,
        markedById: user.id,
      })
      .returning();
    sessionId = session.id;
  }

  if (data.records.length > 0) {
    await db.insert(attendanceRecords).values(
      data.records.map((r) => ({
        sessionId,
        studentId: r.studentId,
        status: r.status,
        remarks: r.remarks,
      }))
    );
  }

  revalidatePath("/admin/attendance");
  revalidatePath("/teacher/attendance");
  return { sessionId };
}

export async function getOrCreateAttendanceForm(
  date: string,
  classId: string,
  sectionId: string
) {
  await requireRole(["admin", "teacher"]);

  const [session] = await db
    .select()
    .from(attendanceSessions)
    .where(
      and(
        eq(attendanceSessions.date, date),
        eq(attendanceSessions.classId, classId),
        eq(attendanceSessions.sectionId, sectionId)
      )
    )
    .limit(1);

  const studentList = await getStudentsByClassSection(classId, sectionId);

  if (session) {
    const records = await getAttendanceRecords(session.id);
    return { session, students: studentList, records };
  }

  return {
    session: null,
    students: studentList,
    records: studentList.map((s) => ({
      studentId: s.id,
      status: "present" as const,
      firstName: s.firstName,
      lastName: s.lastName,
      admissionNo: s.admissionNo,
    })),
  };
}

export async function getStudentAttendanceSummary(studentId: string, month?: string) {
  await requireRole(["admin", "teacher", "staff", "parent", "student"]);

  const startDate = month ? `${month}-01` : undefined;
  const endDate = month
    ? new Date(new Date(`${month}-01`).getFullYear(), new Date(`${month}-01`).getMonth() + 1, 0)
        .toISOString()
        .split("T")[0]
    : undefined;

  const records = await db
    .select({
      status: attendanceRecords.status,
      date: attendanceSessions.date,
    })
    .from(attendanceRecords)
    .innerJoin(attendanceSessions, eq(attendanceRecords.sessionId, attendanceSessions.id))
    .where(eq(attendanceRecords.studentId, studentId));

  const filtered = records.filter((r) => {
    if (!startDate || !endDate) return true;
    return r.date >= startDate && r.date <= endDate;
  });

  const total = filtered.length;
  const present = filtered.filter((r) => r.status === "present" || r.status === "late").length;
  const absent = filtered.filter((r) => r.status === "absent").length;

  return {
    total,
    present,
    absent,
    percentage: total > 0 ? Math.round((present / total) * 100) : 0,
    records: filtered,
  };
}

export async function getDailyAttendanceReport(date: string) {
  await requireRole(["admin", "teacher", "staff"]);

  const sessions = await db
    .select()
    .from(attendanceSessions)
    .where(eq(attendanceSessions.date, date));

  const report = await Promise.all(
    sessions.map(async (session) => {
      const records = await getAttendanceRecords(session.id);
      const present = records.filter((r) => r.status === "present" || r.status === "late").length;
      const absent = records.filter((r) => r.status === "absent").length;
      return {
        sessionId: session.id,
        classId: session.classId,
        sectionId: session.sectionId,
        total: records.length,
        present,
        absent,
      };
    })
  );

  return report;
}
