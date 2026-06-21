import { PageHeader } from "@/components/layout/dashboard-shell";
import { LibraryManagement } from "@/components/modules/library-management";
import { getBooks, getBookIssues } from "@/lib/actions/library";
import { getStudents } from "@/lib/actions/people";

export default async function LibraryPage() {
  const [books, issues, students] = await Promise.all([
    getBooks(),
    getBookIssues(),
    getStudents(),
  ]);

  return (
    <div>
      <PageHeader title="Library" description="Manage book catalog and circulation" />
      <LibraryManagement books={books} issues={issues} students={students} />
    </div>
  );
}
