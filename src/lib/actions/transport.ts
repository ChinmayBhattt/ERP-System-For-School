"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, and } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  vehicles,
  routes,
  routeAssignments,
  students,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";
import type { RouteStop } from "@/lib/db/schema";

export async function getVehicles() {
  await requireRole(["admin", "staff"]);
  return db
    .select()
    .from(vehicles)
    .where(eq(vehicles.isActive, true))
    .orderBy(vehicles.busNumber);
}

export async function createVehicle(data: {
  busNumber: string;
  capacity: number;
  driverName: string;
  driverContact: string;
}) {
  await requireRole(["admin", "staff"]);
  const [created] = await db.insert(vehicles).values(data).returning();
  revalidatePath("/admin/transport");
  return created;
}

export async function getRoutes() {
  await requireRole(["admin", "staff"]);
  return db
    .select({
      id: routes.id,
      name: routes.name,
      vehicleId: routes.vehicleId,
      stops: routes.stops,
      isActive: routes.isActive,
      busNumber: vehicles.busNumber,
      driverName: vehicles.driverName,
    })
    .from(routes)
    .leftJoin(vehicles, eq(routes.vehicleId, vehicles.id))
    .where(eq(routes.isActive, true))
    .orderBy(routes.name);
}

export async function createRoute(data: {
  name: string;
  vehicleId?: string;
  stops: RouteStop[];
}) {
  await requireRole(["admin", "staff"]);
  const [created] = await db.insert(routes).values(data).returning();
  revalidatePath("/admin/transport");
  return created;
}

export async function getRouteAssignments(routeId?: string) {
  await requireRole(["admin", "staff"]);

  const conditions = [eq(routeAssignments.isActive, true)];
  if (routeId) conditions.push(eq(routeAssignments.routeId, routeId));

  return db
    .select({
      id: routeAssignments.id,
      studentId: routeAssignments.studentId,
      routeId: routeAssignments.routeId,
      pickupStop: routeAssignments.pickupStop,
      isActive: routeAssignments.isActive,
      firstName: students.firstName,
      lastName: students.lastName,
      admissionNo: students.admissionNo,
      routeName: routes.name,
    })
    .from(routeAssignments)
    .innerJoin(students, eq(routeAssignments.studentId, students.id))
    .innerJoin(routes, eq(routeAssignments.routeId, routes.id))
    .where(and(...conditions))
    .orderBy(desc(routeAssignments.createdAt));
}

export async function assignStudentToRoute(data: {
  studentId: string;
  routeId: string;
  pickupStop: string;
}) {
  await requireRole(["admin", "staff"]);

  const [existing] = await db
    .select()
    .from(routeAssignments)
    .where(eq(routeAssignments.studentId, data.studentId))
    .limit(1);

  if (existing) {
    await db
      .update(routeAssignments)
      .set({
        routeId: data.routeId,
        pickupStop: data.pickupStop,
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(routeAssignments.id, existing.id));
  } else {
    await db.insert(routeAssignments).values(data);
  }

  revalidatePath("/admin/transport");
}

export async function getRouteRoster(routeId: string) {
  await requireRole(["admin", "staff"]);

  const [route] = await db
    .select()
    .from(routes)
    .where(eq(routes.id, routeId))
    .limit(1);

  if (!route) return null;

  const assignments = await getRouteAssignments(routeId);

  const stops = (route.stops as RouteStop[]) ?? [];
  const rosterByStop = stops.map((stop) => ({
    stop: stop.name,
    time: stop.time,
    students: assignments.filter((a) => a.pickupStop === stop.name),
  }));

  const unassigned = assignments.filter(
    (a) => !stops.some((s) => s.name === a.pickupStop)
  );

  return { route, rosterByStop, unassigned };
}

export async function removeRouteAssignment(id: string) {
  await requireRole(["admin", "staff"]);
  await db
    .update(routeAssignments)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(routeAssignments.id, id));
  revalidatePath("/admin/transport");
}
