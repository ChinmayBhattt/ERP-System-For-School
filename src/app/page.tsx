import Link from "next/link";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { GraduationCap, School } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-semibold">
            <School className="h-6 w-6" />
            <span>School ERP</span>
          </div>
          <div className="flex gap-2">
            <SignInButton mode="modal">
              <Button variant="outline">Sign In</Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button>Get Started</Button>
            </SignUpButton>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <div className="bg-primary/10 mb-6 flex h-16 w-16 items-center justify-center rounded-2xl">
          <GraduationCap className="text-primary h-8 w-8" />
        </div>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          Complete School Management in One Platform
        </h1>
        <p className="text-muted-foreground mt-4 max-w-xl text-lg">
          Manage students, staff, attendance, fees, exams, timetable, library,
          and transport — all from a single dashboard.
        </p>
        <div className="mt-8 flex gap-4">
          <SignUpButton mode="modal">
            <Button size="lg">Start Free</Button>
          </SignUpButton>
          <Button size="lg" variant="outline" asChild>
            <Link href="/sign-in">Sign In</Link>
          </Button>
        </div>

        <div className="mt-20 grid max-w-4xl gap-6 sm:grid-cols-3">
          {[
            { title: "Student Management", desc: "Enrollment, profiles, guardians" },
            { title: "Academics", desc: "Attendance, exams, grades, timetable" },
            { title: "Operations", desc: "Fees, library, transport, portal" },
          ].map((feature) => (
            <div key={feature.title} className="rounded-xl border p-6 text-left">
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="text-muted-foreground mt-2 text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
