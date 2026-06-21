import "dotenv/config";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });

async function seed() {
  console.log("Seeding database...");

  const existingYear = await db
    .select()
    .from(schema.academicYears)
    .where(eq(schema.academicYears.isActive, true))
    .limit(1);

  let academicYearId: string;

  if (existingYear.length === 0) {
    const [year] = await db
      .insert(schema.academicYears)
      .values({
        name: "2025-26",
        startDate: "2025-04-01",
        endDate: "2026-03-31",
        isActive: true,
      })
      .returning();
    academicYearId = year.id;
    console.log("Created academic year:", year.name);
  } else {
    academicYearId = existingYear[0].id;
  }

  const existingClasses = await db.select().from(schema.classes).limit(1);
  let classIds: Record<string, string> = {};
  let sectionIds: Record<string, string> = {};

  if (existingClasses.length === 0) {
    const classData = [
      { name: "Grade 9", gradeLevel: 9 },
      { name: "Grade 10", gradeLevel: 10 },
      { name: "Grade 11", gradeLevel: 11 },
      { name: "Grade 12", gradeLevel: 12 },
    ];

    for (const cls of classData) {
      const [created] = await db.insert(schema.classes).values(cls).returning();
      classIds[cls.name] = created.id;

      for (const sectionName of ["A", "B"]) {
        const [section] = await db
          .insert(schema.sections)
          .values({
            classId: created.id,
            name: sectionName,
            capacity: 40,
          })
          .returning();
        sectionIds[`${cls.name}-${sectionName}`] = section.id;
      }
    }
    console.log("Created classes and sections");
  }

  const existingSubjects = await db.select().from(schema.subjects).limit(1);
  if (existingSubjects.length === 0) {
    await db.insert(schema.subjects).values([
      { name: "Mathematics", code: "MATH" },
      { name: "Science", code: "SCI" },
      { name: "English", code: "ENG" },
      { name: "History", code: "HIST" },
      { name: "Computer Science", code: "CS" },
    ]);
    console.log("Created subjects");
  }

  const existingPeriods = await db.select().from(schema.periods).limit(1);
  if (existingPeriods.length === 0) {
    await db.insert(schema.periods).values([
      { periodNumber: 1, startTime: "08:00", endTime: "08:45" },
      { periodNumber: 2, startTime: "08:50", endTime: "09:35" },
      { periodNumber: 3, startTime: "09:40", endTime: "10:25" },
      { periodNumber: 4, startTime: "10:40", endTime: "11:25" },
      { periodNumber: 5, startTime: "11:30", endTime: "12:15" },
      { periodNumber: 6, startTime: "12:20", endTime: "13:05" },
    ]);
    console.log("Created periods");
  }

  const existingFeeHeads = await db.select().from(schema.feeHeads).limit(1);
  if (existingFeeHeads.length === 0) {
    await db.insert(schema.feeHeads).values([
      { name: "Tuition Fee", feeType: "tuition" },
      { name: "Transport Fee", feeType: "transport" },
      { name: "Library Fee", feeType: "library" },
      { name: "Exam Fee", feeType: "exam" },
    ]);
    console.log("Created fee heads");
  }

  const existingAdmin = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.role, "admin"))
    .limit(1);

  if (existingAdmin.length === 0) {
    const [adminUser] = await db
      .insert(schema.users)
      .values({
        clerkId: "seed_admin_clerk_id",
        email: "admin@school.edu",
        name: "School Administrator",
        role: "admin",
      })
      .returning();

    await db.insert(schema.staff).values({
      userId: adminUser.id,
      employeeId: "EMP001",
      designation: "Principal",
      department: "Administration",
      joinDate: "2020-01-01",
    });
    console.log("Created admin user (link to Clerk on first sign-in)");
  }

  const existingStudents = await db.select().from(schema.students).limit(1);
  if (existingStudents.length === 0 && Object.keys(classIds).length > 0) {
    const grade10A = sectionIds["Grade 10-A"];
    const grade10Class = classIds["Grade 10"];

    const [student] = await db
      .insert(schema.students)
      .values({
        admissionNo: "ADM2025001",
        firstName: "Rahul",
        lastName: "Sharma",
        dateOfBirth: "2010-05-15",
        gender: "male",
        classId: grade10Class,
        sectionId: grade10A,
        academicYearId,
        address: "123 Main Street",
        status: "active",
      })
      .returning();

    const [guardian] = await db
      .insert(schema.guardians)
      .values({
        name: "Priya Sharma",
        email: "priya.sharma@email.com",
        phone: "+91-9876543210",
        occupation: "Engineer",
      })
      .returning();

    await db.insert(schema.studentGuardians).values({
      studentId: student.id,
      guardianId: guardian.id,
      relationship: "mother",
      isPrimary: true,
    });
    console.log("Created sample student and guardian");
  }

  console.log("Seed completed successfully!");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
