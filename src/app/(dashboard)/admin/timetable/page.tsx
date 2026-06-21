import { PageHeader } from "@/components/layout/dashboard-shell";
import { TimetableManagement } from "@/components/modules/timetable-management";
import { getActiveAcademicYear, getClasses, getSections, getSubjects } from "@/lib/actions/academic";
import { getPeriods, getRooms, getTimetableSlots, getTeachers } from "@/lib/actions/timetable";

export default async function TimetablePage() {
  const activeYear = await getActiveAcademicYear();
  const [periods, rooms, classes, sections, subjects, teachers, slots] =
    await Promise.all([
      getPeriods(),
      getRooms(),
      getClasses(),
      getSections(),
      getSubjects(),
      getTeachers(),
      activeYear
        ? getTimetableSlots({ academicYearId: activeYear.id })
        : Promise.resolve([]),
    ]);

  return (
    <div>
      <PageHeader title="Timetable" description="Manage school periods and weekly schedules" />
      <TimetableManagement
        periods={periods}
        rooms={rooms}
        slots={slots}
        classes={classes}
        sections={sections}
        subjects={subjects}
        teachers={teachers}
        academicYearId={activeYear?.id}
      />
    </div>
  );
}
