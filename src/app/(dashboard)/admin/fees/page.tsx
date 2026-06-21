import { PageHeader } from "@/components/layout/dashboard-shell";
import { FeesManagement } from "@/components/modules/fees-management";
import { getClasses, getActiveAcademicYear } from "@/lib/actions/academic";
import {
  getFeeHeads,
  getFeeStructures,
  getOutstandingDues,
} from "@/lib/actions/fees";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/helpers";

export default async function FeesPage() {
  const activeYear = await getActiveAcademicYear();
  const [feeHeads, feeStructures, dues, classes] = await Promise.all([
    getFeeHeads(),
    getFeeStructures(activeYear?.id),
    getOutstandingDues(),
    getClasses(),
  ]);

  const totalOutstanding = dues.reduce(
    (sum, d) => sum + parseFloat(d.totalAmount) - parseFloat(d.paidAmount),
    0
  );

  return (
    <div>
      <PageHeader title="Fee Management" description="Manage fee structures, invoices, and payments" />
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Outstanding Dues</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{formatCurrency(totalOutstanding)}</p>
          <p className="text-muted-foreground text-sm">{dues.length} unpaid invoices</p>
        </CardContent>
      </Card>
      <FeesManagement
        feeHeads={feeHeads}
        feeStructures={feeStructures}
        invoices={dues}
        classes={classes}
        academicYearId={activeYear?.id}
      />
    </div>
  );
}
