"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  createFeeHead,
  createFeeStructure,
  generateBulkInvoices,
  recordPayment,
} from "@/lib/actions/fees";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

type FeeHead = { id: string; name: string; feeType: string };
type FeeStructure = { id: string; classId: string; feeHeadId: string; amount: string };
type Invoice = {
  id: string;
  invoiceNo: string;
  totalAmount: string;
  paidAmount: string;
  status: string;
  dueDate: string;
  firstName?: string;
  lastName?: string;
  admissionNo?: string;
};

export function FeesManagement({
  feeHeads,
  feeStructures,
  invoices,
  classes,
  academicYearId,
}: {
  feeHeads: FeeHead[];
  feeStructures: FeeStructure[];
  invoices: Invoice[];
  classes: { id: string; name: string }[];
  academicYearId?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Tabs defaultValue="invoices">
      <TabsList>
        <TabsTrigger value="invoices">Invoices</TabsTrigger>
        <TabsTrigger value="structure">Fee Structure</TabsTrigger>
        <TabsTrigger value="heads">Fee Heads</TabsTrigger>
      </TabsList>

      <TabsContent value="invoices" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Bulk Generate Invoices</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!academicYearId) { toast.error("No active academic year"); return; }
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    const result = await generateBulkInvoices({
                      classId: form.get("classId") as string,
                      academicYearId,
                      dueDate: form.get("dueDate") as string,
                      feeHeadId: form.get("feeHeadId") as string,
                      amount: form.get("amount") as string,
                      description: form.get("description") as string,
                    });
                    toast.success(`Generated ${result.length} invoices`);
                    router.refresh();
                  } catch {
                    toast.error("Failed to generate invoices");
                  }
                });
              }}
            >
              <Select name="classId" required>
                <SelectTrigger><SelectValue placeholder="Class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="feeHeadId" required>
                <SelectTrigger><SelectValue placeholder="Fee head" /></SelectTrigger>
                <SelectContent>
                  {feeHeads.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input name="amount" placeholder="Amount" required />
              <Input name="dueDate" type="date" required />
              <Input name="description" placeholder="Description" required />
              <Button type="submit" disabled={isPending}>Generate</Button>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-mono text-sm">{inv.invoiceNo}</TableCell>
                  <TableCell>{inv.firstName} {inv.lastName}</TableCell>
                  <TableCell>{formatCurrency(inv.totalAmount)}</TableCell>
                  <TableCell>{formatCurrency(inv.paidAmount)}</TableCell>
                  <TableCell><Badge variant="outline">{inv.status}</Badge></TableCell>
                  <TableCell>{formatDate(inv.dueDate)}</TableCell>
                  <TableCell>
                    {inv.status !== "paid" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const amount = prompt("Payment amount:");
                          if (!amount) return;
                          startTransition(async () => {
                            try {
                              await recordPayment({
                                invoiceId: inv.id,
                                amount,
                                method: "cash",
                                paymentDate: new Date().toISOString().split("T")[0],
                              });
                              toast.success("Payment recorded");
                              router.refresh();
                            } catch {
                              toast.error("Failed to record payment");
                            }
                          });
                        }}
                      >
                        Pay
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="structure" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Add Fee Structure</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!academicYearId) return;
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createFeeStructure({
                      academicYearId,
                      classId: form.get("classId") as string,
                      feeHeadId: form.get("feeHeadId") as string,
                      amount: form.get("amount") as string,
                    });
                    toast.success("Fee structure added");
                    router.refresh();
                  } catch {
                    toast.error("Failed to add fee structure");
                  }
                });
              }}
            >
              <Select name="classId" required>
                <SelectTrigger><SelectValue placeholder="Class" /></SelectTrigger>
                <SelectContent>
                  {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="feeHeadId" required>
                <SelectTrigger><SelectValue placeholder="Fee head" /></SelectTrigger>
                <SelectContent>
                  {feeHeads.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input name="amount" placeholder="Amount" required />
              <Button type="submit" disabled={isPending}>Add</Button>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Fee Head</TableHead>
                <TableHead>Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feeStructures.map((fs) => (
                <TableRow key={fs.id}>
                  <TableCell>{classes.find((c) => c.id === fs.classId)?.name}</TableCell>
                  <TableCell>{feeHeads.find((f) => f.id === fs.feeHeadId)?.name}</TableCell>
                  <TableCell>{formatCurrency(fs.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="heads">
        <Card>
          <CardHeader><CardTitle>Add Fee Head</CardTitle></CardHeader>
          <CardContent>
            <form
              className="flex gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createFeeHead({
                      name: form.get("name") as string,
                      feeType: form.get("feeType") as string,
                    });
                    toast.success("Fee head created");
                    e.currentTarget.reset();
                    router.refresh();
                  } catch {
                    toast.error("Failed to create fee head");
                  }
                });
              }}
            >
              <Input name="name" placeholder="Fee name" required />
              <Input name="feeType" placeholder="Type (tuition/transport)" required />
              <Button type="submit" disabled={isPending}>Add</Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
