"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  periods,
  rooms,
  timetableSlots,
  staff,
  subjects,
  users,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";
import { DAYS_OF_WEEK } from "@/lib/utils/helpers";

export async function getPeriods() {
  await requireRole(["admin", "teacher", "staff"]);
  return db
    .select()
    .from(periods)
    .where(eq(periods.isActive, true))
    .orderBy(periods.periodNumber);
}

export async function createPeriod(data: {
  periodNumber: number;
  startTime: string;
  endTime: string;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(periods).values(data).returning();
  revalidatePath("/admin/timetable");
  return created;
}

export async function getRooms() {
  await requireRole(["admin", "teacher", "staff"]);
  return db.select().from(rooms).where(eq(rooms.isActive, true)).orderBy(rooms.name);
}

export async function createRoom(data: { name: string; capacity?: number }) {
  await requireRole(["admin"]);
  const [created] = await db.insert(rooms).values(data).returning();
  revalidatePath("/admin/timetable");
  return created;
}

export async function getTimetableSlots(filters: {
  academicYearId: string;
  classId?: string;
  sectionId?: string;
  teacherId?: string;
}) {
  await requireRole(["admin", "teacher", "staff", "parent", "student"]);

  const conditions = [eq(timetableSlots.academicYearId, filters.academicYearId)];
  if (filters.classId) conditions.push(eq(timetableSlots.classId, filters.classId));
  if (filters.sectionId) conditions.push(eq(timetableSlots.sectionId, filters.sectionId));
  if (filters.teacherId) conditions.push(eq(timetableSlots.teacherId, filters.teacherId));

  return db
    .select({
      id: timetableSlots.id,
      dayOfWeek: timetableSlots.dayOfWeek,
      periodId: timetableSlots.periodId,
      classId: timetableSlots.classId,
      sectionId: timetableSlots.sectionId,
      subjectId: timetableSlots.subjectId,
      teacherId: timetableSlots.teacherId,
      roomId: timetableSlots.roomId,
      periodNumber: periods.periodNumber,
      startTime: periods.startTime,
      endTime: periods.endTime,
      subjectName: subjects.name,
      teacherName: users.name,
      roomName: rooms.name,
    })
    .from(timetableSlots)
    .innerJoin(periods, eq(timetableSlots.periodId, periods.id))
    .innerJoin(subjects, eq(timetableSlots.subjectId, subjects.id))
    .leftJoin(staff, eq(timetableSlots.teacherId, staff.id))
    .leftJoin(users, eq(staff.userId, users.id))
    .leftJoin(rooms, eq(timetableSlots.roomId, rooms.id))
    .where(and(...conditions))
    .orderBy(timetableSlots.dayOfWeek, periods.periodNumber);
}

export async function createTimetableSlot(data: {
  academicYearId: string;
  dayOfWeek: number;
  periodId: string;
  classId: string;
  sectionId: string;
  subjectId: string;
  teacherId?: string;
  roomId?: string;
}) {
  await requireRole(["admin"]);

  const conflicts = await checkTimetableConflicts(data);
  if (conflicts.length > 0) {
    throw new Error(`Conflicts detected: ${conflicts.join(", ")}`);
  }

  const [created] = await db.insert(timetableSlots).values(data).returning();
  revalidatePath("/admin/timetable");
  return created;
}

export async function deleteTimetableSlot(id: string) {
  await requireRole(["admin"]);
  await db.delete(timetableSlots).where(eq(timetableSlots.id, id));
  revalidatePath("/admin/timetable");
}

export async function checkTimetableConflicts(data: {
  dayOfWeek: number;
  periodId: string;
  classId?: string;
  sectionId?: string;
  teacherId?: string;
  roomId?: string;
  excludeId?: string;
}) {
  const conflicts: string[] = [];
  const baseConditions = [
    eq(timetableSlots.dayOfWeek, data.dayOfWeek),
    eq(timetableSlots.periodId, data.periodId),
  ];

  if (data.teacherId) {
    const teacherSlots = await db
      .select()
      .from(timetableSlots)
      .where(and(...baseConditions, eq(timetableSlots.teacherId, data.teacherId)));

    const filtered = teacherSlots.filter((s) => s.id !== data.excludeId);
    if (filtered.length > 0) {
      conflicts.push(`Teacher already assigned on ${DAYS_OF_WEEK[data.dayOfWeek]}`);
    }
  }

  if (data.roomId) {
    const roomSlots = await db
      .select()
      .from(timetableSlots)
      .where(and(...baseConditions, eq(timetableSlots.roomId, data.roomId)));

    const filtered = roomSlots.filter((s) => s.id !== data.excludeId);
    if (filtered.length > 0) {
      conflicts.push(`Room already booked on ${DAYS_OF_WEEK[data.dayOfWeek]}`);
    }
  }

  if (data.classId && data.sectionId) {
    const classSlots = await db
      .select()
      .from(timetableSlots)
      .where(
        and(
          ...baseConditions,
          eq(timetableSlots.classId, data.classId),
          eq(timetableSlots.sectionId, data.sectionId)
        )
      );

    const filtered = classSlots.filter((s) => s.id !== data.excludeId);
    if (filtered.length > 0) {
      conflicts.push(`Class section already has a slot on ${DAYS_OF_WEEK[data.dayOfWeek]}`);
    }
  }

  return conflicts;
}

export async function getTeacherTimetable(teacherStaffId: string, academicYearId: string) {
  await requireRole(["admin", "teacher"]);
  return getTimetableSlots({
    academicYearId,
    teacherId: teacherStaffId,
  });
}

export async function getTeachers() {
  await requireRole(["admin"]);
  return db
    .select({
      id: staff.id,
      name: users.name,
      designation: staff.designation,
    })
    .from(staff)
    .innerJoin(users, eq(staff.userId, users.id))
    .where(eq(users.role, "teacher"));
}
