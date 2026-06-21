import Link from "next/link";
import { PageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getStaff } from "@/lib/actions/people";
import { formatDate } from "@/lib/utils/helpers";

export default async function StaffPage() {
  const staffList = await getStaff();

  return (
    <div>
      <PageHeader
        title="Staff"
        description="Manage teachers and office staff"
        action={
          <Button asChild>
            <Link href="/admin/staff/new">Add Staff</Link>
          </Button>
        }
      />
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staffList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                  No staff members yet
                </TableCell>
              </TableRow>
            ) : (
              staffList.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-mono text-sm">{member.employeeId}</TableCell>
                  <TableCell>{member.name}</TableCell>
                  <TableCell>{member.designation}</TableCell>
                  <TableCell>{member.department}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {member.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(member.joinDate)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
