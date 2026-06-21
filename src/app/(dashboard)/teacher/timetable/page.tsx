import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { syncClerkUser } from "@/lib/auth/session";
import { getActiveAcademicYear } from "@/lib/actions/academic";
import { getTimetableSlots } from "@/lib/actions/timetable";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { staff } from "@/lib/db/schema";
import { DAYS_OF_WEEK } from "@/lib/utils/helpers";

export default async function TeacherTimetablePage() {
  const user = await syncClerkUser();
  const activeYear = await getActiveAcademicYear();

  const [teacherStaff] = user
    ? await db.select().from(staff).where(eq(staff.userId, user.id)).limit(1)
    : [null];

  const slots =
    activeYear && teacherStaff
      ? await getTimetableSlots({
          academicYearId: activeYear.id,
          teacherId: teacherStaff.id,
        })
      : [];

  return (
    <div>
      <PageHeader title="My Timetable" description="Your weekly teaching schedule" />
      {slots.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-8 text-center">
            No timetable slots assigned yet
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5].map((day) => {
            const daySlots = slots.filter((s) => s.dayOfWeek === day);
            return (
              <Card key={day}>
                <CardHeader>
                  <CardTitle className="text-base">{DAYS_OF_WEEK[day]}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {daySlots.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No classes</p>
                  ) : (
                    daySlots.map((slot) => (
                      <div key={slot.id} className="rounded-lg border p-3 text-sm">
                        <p className="font-medium">{slot.subjectName}</p>
                        <p className="text-muted-foreground">
                          P{slot.periodNumber} · {slot.startTime}-{slot.endTime}
                        </p>
                        {slot.roomName && (
                          <p className="text-muted-foreground">{slot.roomName}</p>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
