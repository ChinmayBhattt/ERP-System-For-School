import { PageHeader } from "@/components/layout/dashboard-shell";
import { ExamsManagement } from "@/components/modules/exams-management";
import { getActiveAcademicYear, getClasses, getSections, getSubjects } from "@/lib/actions/academic";
import { getExams } from "@/lib/actions/grades";

export default async function ExamsPage() {
  const activeYear = await getActiveAcademicYear();
  const [exams, subjects, classes, sections] = await Promise.all([
    getExams(activeYear?.id),
    getSubjects(),
    getClasses(),
    getSections(),
  ]);

  return (
    <div>
      <PageHeader title="Exams & Grades" description="Manage exams and enter student grades" />
      <ExamsManagement
        exams={exams}
        subjects={subjects}
        classes={classes}
        sections={sections}
        academicYearId={activeYear?.id}
      />
    </div>
  );
}
