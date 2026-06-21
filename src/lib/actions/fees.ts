"use server";

import { revalidatePath } from "next/cache";
import { eq, desc, and, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  feeHeads,
  feeStructures,
  invoices,
  invoiceItems,
  payments,
  students,
} from "@/lib/db/schema";
import { requireRole } from "@/lib/auth/session";
import { generateInvoiceNo } from "@/lib/utils/helpers";

export async function getFeeHeads() {
  await requireRole(["admin", "staff"]);
  return db.select().from(feeHeads).where(eq(feeHeads.isActive, true)).orderBy(feeHeads.name);
}

export async function createFeeHead(data: {
  name: string;
  description?: string;
  feeType?: string;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(feeHeads).values(data).returning();
  revalidatePath("/admin/fees");
  return created;
}

export async function getFeeStructures(academicYearId?: string) {
  await requireRole(["admin", "staff"]);
  if (academicYearId) {
    return db
      .select()
      .from(feeStructures)
      .where(eq(feeStructures.academicYearId, academicYearId));
  }
  return db.select().from(feeStructures);
}

export async function createFeeStructure(data: {
  academicYearId: string;
  classId: string;
  feeHeadId: string;
  amount: string;
}) {
  await requireRole(["admin"]);
  const [created] = await db.insert(feeStructures).values(data).returning();
  revalidatePath("/admin/fees");
  return created;
}

export async function getInvoices(studentId?: string) {
  await requireRole(["admin", "staff", "parent"]);
  if (studentId) {
    return db
      .select()
      .from(invoices)
      .where(eq(invoices.studentId, studentId))
      .orderBy(desc(invoices.createdAt));
  }
  return db.select().from(invoices).orderBy(desc(invoices.createdAt));
}

export async function getInvoiceWithDetails(invoiceId: string) {
  await requireRole(["admin", "staff", "parent"]);

  const [invoice] = await db
    .select({
      id: invoices.id,
      invoiceNo: invoices.invoiceNo,
      dueDate: invoices.dueDate,
      totalAmount: invoices.totalAmount,
      paidAmount: invoices.paidAmount,
      status: invoices.status,
      notes: invoices.notes,
      studentId: invoices.studentId,
      firstName: students.firstName,
      lastName: students.lastName,
      admissionNo: students.admissionNo,
    })
    .from(invoices)
    .innerJoin(students, eq(invoices.studentId, students.id))
    .where(eq(invoices.id, invoiceId))
    .limit(1);

  if (!invoice) return null;

  const items = await db
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoiceId));

  const invoicePayments = await db
    .select()
    .from(payments)
    .where(eq(payments.invoiceId, invoiceId))
    .orderBy(desc(payments.paymentDate));

  return { ...invoice, items, payments: invoicePayments };
}

export async function generateInvoice(data: {
  studentId: string;
  academicYearId: string;
  dueDate: string;
  items: { feeHeadId: string; description: string; amount: string }[];
  notes?: string;
}) {
  await requireRole(["admin", "staff"]);

  const totalAmount = data.items
    .reduce((sum, item) => sum + parseFloat(item.amount), 0)
    .toFixed(2);

  const [invoice] = await db
    .insert(invoices)
    .values({
      invoiceNo: generateInvoiceNo(),
      studentId: data.studentId,
      academicYearId: data.academicYearId,
      dueDate: data.dueDate,
      totalAmount,
      paidAmount: "0",
      status: "pending",
      notes: data.notes,
    })
    .returning();

  await db.insert(invoiceItems).values(
    data.items.map((item) => ({
      invoiceId: invoice.id,
      feeHeadId: item.feeHeadId,
      description: item.description,
      amount: item.amount,
    }))
  );

  revalidatePath("/admin/fees");
  return invoice;
}

export async function generateBulkInvoices(data: {
  classId: string;
  academicYearId: string;
  dueDate: string;
  feeHeadId: string;
  amount: string;
  description: string;
}) {
  await requireRole(["admin", "staff"]);

  const classStudents = await db
    .select()
    .from(students)
    .where(and(eq(students.classId, data.classId), eq(students.status, "active")));

  const created = [];
  for (const student of classStudents) {
    const invoice = await generateInvoice({
      studentId: student.id,
      academicYearId: data.academicYearId,
      dueDate: data.dueDate,
      items: [
        {
          feeHeadId: data.feeHeadId,
          description: data.description,
          amount: data.amount,
        },
      ],
    });
    created.push(invoice);
  }

  return created;
}

export async function recordPayment(data: {
  invoiceId: string;
  amount: string;
  method: "cash" | "bank" | "online";
  reference?: string;
  paymentDate: string;
  notes?: string;
}) {
  const user = await requireRole(["admin", "staff"]);

  const [invoice] = await db
    .select()
    .from(invoices)
    .where(eq(invoices.id, data.invoiceId))
    .limit(1);

  if (!invoice) throw new Error("Invoice not found");

  await db.insert(payments).values({
    invoiceId: data.invoiceId,
    amount: data.amount,
    method: data.method,
    reference: data.reference,
    paymentDate: data.paymentDate,
    recordedById: user.id,
    notes: data.notes,
  });

  const newPaidAmount = (
    parseFloat(invoice.paidAmount) + parseFloat(data.amount)
  ).toFixed(2);
  const total = parseFloat(invoice.totalAmount);
  const paid = parseFloat(newPaidAmount);

  let status: "pending" | "partial" | "paid" | "overdue" = "partial";
  if (paid >= total) status = "paid";
  else if (paid === 0) status = "pending";

  await db
    .update(invoices)
    .set({
      paidAmount: newPaidAmount,
      status,
      updatedAt: new Date(),
    })
    .where(eq(invoices.id, data.invoiceId));

  revalidatePath("/admin/fees");
  revalidatePath("/portal/fees");
}

export async function getOutstandingDues() {
  await requireRole(["admin", "staff"]);

  return db
    .select({
      id: invoices.id,
      invoiceNo: invoices.invoiceNo,
      totalAmount: invoices.totalAmount,
      paidAmount: invoices.paidAmount,
      status: invoices.status,
      dueDate: invoices.dueDate,
      firstName: students.firstName,
      lastName: students.lastName,
      admissionNo: students.admissionNo,
    })
    .from(invoices)
    .innerJoin(students, eq(invoices.studentId, students.id))
    .where(sql`${invoices.status} IN ('pending', 'partial', 'overdue')`)
    .orderBy(invoices.dueDate);
}
