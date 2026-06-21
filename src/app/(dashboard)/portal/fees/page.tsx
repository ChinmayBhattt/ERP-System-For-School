import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { syncClerkUser } from "@/lib/auth/session";
import { getLinkedStudentsForPortal, verifyStudentAccess } from "@/lib/actions/portal";
import { getInvoices } from "@/lib/actions/fees";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default async function PortalFeesPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string }>;
}) {
  const user = await syncClerkUser();
  if (!user) return null;

  const { student: studentId } = await searchParams;
  const children = await getLinkedStudentsForPortal(user.id);
  const targetId = studentId ?? children[0]?.id;

  if (!targetId || !(await verifyStudentAccess(user.id, targetId))) {
    return (
      <div>
        <PageHeader title="Fees" />
        <Card><CardContent className="py-8 text-center">Access denied</CardContent></Card>
      </div>
    );
  }

  const invoices = await getInvoices(targetId);
  const child = children.find((c) => c.id === targetId);
  const totalDue = invoices.reduce(
    (sum, inv) => sum + parseFloat(inv.totalAmount) - parseFloat(inv.paidAmount),
    0
  );

  return (
    <div>
      <PageHeader
        title="Fees"
        description={child ? `${child.firstName} ${child.lastName}` : undefined}
      />
      <Card className="mb-6">
        <CardHeader><CardTitle>Total Outstanding</CardTitle></CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">{formatCurrency(totalDue)}</p>
        </CardContent>
      </Card>
      <div className="space-y-4">
        {invoices.map((inv) => (
          <Card key={inv.id}>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="font-mono text-sm">{inv.invoiceNo}</p>
                <p className="text-muted-foreground text-sm">Due {formatDate(inv.dueDate)}</p>
              </div>
              <div className="text-right">
                <p className="font-medium">{formatCurrency(inv.totalAmount)}</p>
                <Badge variant="outline">{inv.status}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
