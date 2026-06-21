import { PageHeader } from "@/components/layout/dashboard-shell";
import { AcademicSetup } from "@/components/modules/academic-setup";
import {
  getAcademicYears,
  getClasses,
  getSections,
  getSubjects,
} from "@/lib/actions/academic";

export default async function ClassesPage() {
  const [years, classes, sections, subjects] = await Promise.all([
    getAcademicYears(),
    getClasses(),
    getSections(),
    getSubjects(),
  ]);

  return (
    <div>
      <PageHeader
        title="Academic Setup"
        description="Manage academic years, classes, sections, and subjects"
      />
      <AcademicSetup
        years={years}
        classes={classes}
        sections={sections}
        subjects={subjects}
      />
    </div>
  );
}
