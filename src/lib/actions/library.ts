"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, and, isNull, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { books, bookIssues, students } from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";

const FINE_PER_DAY = 5;

export async function getBooks() {
  await requireRole(["admin", "staff"]);
  return db
    .select()
    .from(books)
    .where(eq(books.isActive, true))
    .orderBy(books.title);
}

export async function createBook(data: {
  isbn?: string;
  title: string;
  author: string;
  publisher?: string;
  copiesTotal: number;
}) {
  await requireRole(["admin", "staff"]);
  const [created] = await db
    .insert(books)
    .values({
      ...data,
      copiesAvailable: data.copiesTotal,
    })
    .returning();
  revalidatePath("/admin/library");
  return created;
}

export async function updateBook(
  id: string,
  data: Partial<{
    title: string;
    author: string;
    copiesTotal: number;
    copiesAvailable: number;
    isActive: boolean;
  }>
) {
  await requireRole(["admin", "staff"]);
  const [updated] = await db
    .update(books)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(books.id, id))
    .returning();
  revalidatePath("/admin/library");
  return updated;
}

export async function getBookIssues(filters?: { studentId?: string; overdue?: boolean }) {
  await requireRole(["admin", "staff"]);

  let query = db
    .select({
      id: bookIssues.id,
      bookId: bookIssues.bookId,
      studentId: bookIssues.studentId,
      issueDate: bookIssues.issueDate,
      dueDate: bookIssues.dueDate,
      returnDate: bookIssues.returnDate,
      fineAmount: bookIssues.fineAmount,
      bookTitle: books.title,
      firstName: students.firstName,
      lastName: students.lastName,
      admissionNo: students.admissionNo,
    })
    .from(bookIssues)
    .innerJoin(books, eq(bookIssues.bookId, books.id))
    .leftJoin(students, eq(bookIssues.studentId, students.id))
    .orderBy(desc(bookIssues.issueDate))
    .$dynamic();

  const conditions = [];
  if (filters?.studentId) conditions.push(eq(bookIssues.studentId, filters.studentId));
  if (filters?.overdue) {
    conditions.push(isNull(bookIssues.returnDate));
    conditions.push(lt(bookIssues.dueDate, new Date().toISOString().split("T")[0]));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  return query;
}

export async function issueBook(data: {
  bookId: string;
  studentId: string;
  issueDate: string;
  dueDate: string;
}) {
  const user = await requireRole(["admin", "staff"]);

  const [book] = await db.select().from(books).where(eq(books.id, data.bookId)).limit(1);
  if (!book || book.copiesAvailable <= 0) {
    throw new Error("No copies available");
  }

  const [issue] = await db
    .insert(bookIssues)
    .values({
      ...data,
      issuedById: user.id,
    })
    .returning();

  await db
    .update(books)
    .set({
      copiesAvailable: book.copiesAvailable - 1,
      updatedAt: new Date(),
    })
    .where(eq(books.id, data.bookId));

  revalidatePath("/admin/library");
  return issue;
}

export async function returnBook(issueId: string, returnDate: string) {
  await requireRole(["admin", "staff"]);

  const [issue] = await db
    .select()
    .from(bookIssues)
    .where(eq(bookIssues.id, issueId))
    .limit(1);

  if (!issue) throw new Error("Issue not found");
  if (issue.returnDate) throw new Error("Already returned");

  let fineAmount = "0";
  if (returnDate > issue.dueDate) {
    const due = new Date(issue.dueDate);
    const returned = new Date(returnDate);
    const daysLate = Math.ceil(
      (returned.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)
    );
    fineAmount = (daysLate * FINE_PER_DAY).toFixed(2);
  }

  await db
    .update(bookIssues)
    .set({
      returnDate,
      fineAmount,
      updatedAt: new Date(),
    })
    .where(eq(bookIssues.id, issueId));

  const [book] = await db.select().from(books).where(eq(books.id, issue.bookId)).limit(1);
  if (book) {
    await db
      .update(books)
      .set({
        copiesAvailable: book.copiesAvailable + 1,
        updatedAt: new Date(),
      })
      .where(eq(books.id, issue.bookId));
  }

  revalidatePath("/admin/library");
  return { fineAmount };
}

export async function getOverdueBooks() {
  await requireRole(["admin", "staff"]);
  return getBookIssues({ overdue: true });
}

export async function getStudentBorrowingHistory(studentId: string) {
  await requireRole(["admin", "staff", "parent", "student"]);
  return getBookIssues({ studentId });
}
