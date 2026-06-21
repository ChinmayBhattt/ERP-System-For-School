"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { createBook, issueBook, returnBook } from "@/lib/actions/library";
import { formatDate } from "@/lib/utils/helpers";

type Book = { id: string; title: string; author: string; copiesTotal: number; copiesAvailable: number };
type Issue = {
  id: string;
  bookTitle: string;
  firstName: string | null;
  lastName: string | null;
  issueDate: string;
  dueDate: string;
  returnDate: string | null;
};

export function LibraryManagement({
  books,
  issues,
  students,
}: {
  books: Book[];
  issues: Issue[];
  students: { id: string; firstName: string; lastName: string; admissionNo: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Tabs defaultValue="catalog">
      <TabsList>
        <TabsTrigger value="catalog">Catalog</TabsTrigger>
        <TabsTrigger value="issue">Issue / Return</TabsTrigger>
        <TabsTrigger value="overdue">Active Issues</TabsTrigger>
      </TabsList>

      <TabsContent value="catalog" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Add Book</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-5"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createBook({
                      title: form.get("title") as string,
                      author: form.get("author") as string,
                      isbn: (form.get("isbn") as string) || undefined,
                      copiesTotal: parseInt(form.get("copies") as string) || 1,
                    });
                    toast.success("Book added");
                    router.refresh();
                  } catch {
                    toast.error("Failed to add book");
                  }
                });
              }}
            >
              <Input name="title" placeholder="Title" required />
              <Input name="author" placeholder="Author" required />
              <Input name="isbn" placeholder="ISBN" />
              <Input name="copies" type="number" placeholder="Copies" defaultValue="1" />
              <Button type="submit" disabled={isPending}>Add</Button>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Available</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {books.map((book) => (
                <TableRow key={book.id}>
                  <TableCell>{book.title}</TableCell>
                  <TableCell>{book.author}</TableCell>
                  <TableCell>{book.copiesAvailable}/{book.copiesTotal}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="issue">
        <Card>
          <CardHeader><CardTitle>Issue Book</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const due = new Date();
                due.setDate(due.getDate() + 14);
                startTransition(async () => {
                  try {
                    await issueBook({
                      bookId: form.get("bookId") as string,
                      studentId: form.get("studentId") as string,
                      issueDate: new Date().toISOString().split("T")[0],
                      dueDate: due.toISOString().split("T")[0],
                    });
                    toast.success("Book issued");
                    router.refresh();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed to issue book");
                  }
                });
              }}
            >
              <Select name="bookId" required>
                <SelectTrigger><SelectValue placeholder="Book" /></SelectTrigger>
                <SelectContent>
                  {books.filter((b) => b.copiesAvailable > 0).map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select name="studentId" required>
                <SelectTrigger><SelectValue placeholder="Student" /></SelectTrigger>
                <SelectContent>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.firstName} {s.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" disabled={isPending}>Issue Book</Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="overdue">
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {issues.map((issue) => (
                <TableRow key={issue.id}>
                  <TableCell>{issue.bookTitle}</TableCell>
                  <TableCell>{issue.firstName} {issue.lastName}</TableCell>
                  <TableCell>{formatDate(issue.dueDate)}</TableCell>
                  <TableCell>
                    {issue.returnDate ? (
                      <Badge>Returned</Badge>
                    ) : issue.dueDate < new Date().toISOString().split("T")[0] ? (
                      <Badge variant="destructive">Overdue</Badge>
                    ) : (
                      <Badge variant="outline">Active</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {!issue.returnDate && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          startTransition(async () => {
                            try {
                              const result = await returnBook(issue.id, new Date().toISOString().split("T")[0]);
                              toast.success(`Returned. Fine: ₹${result.fineAmount}`);
                              router.refresh();
                            } catch {
                              toast.error("Failed to return book");
                            }
                          });
                        }}
                      >
                        Return
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>
    </Tabs>
  );
}
