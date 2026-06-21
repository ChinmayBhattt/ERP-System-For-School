import { PageHeader } from "@/components/layout/dashboard-shell";
import { StudentForm } from "@/components/modules/student-form";
import { getClasses, getSections, getActiveAcademicYear } from "@/lib/actions/academic";

export default async function NewStudentPage() {
  const [classes, sections, activeYear] = await Promise.all([
    getClasses(),
    getSections(),
    getActiveAcademicYear(),
  ]);

  return (
    <div>
      <PageHeader
        title="Enroll Student"
        description="Add a new student to the school"
      />
      <StudentForm
        classes={classes}
        sections={sections}
        academicYearId={activeYear?.id}
      />
    </div>
  );
}
