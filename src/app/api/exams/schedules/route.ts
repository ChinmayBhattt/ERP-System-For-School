import { NextResponse } from "next/server";
import { getExamSchedules, getGradeEntryGrid } from "@/lib/actions/grades";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  if (searchParams.has("examId")) {
    try {
      const schedules = await getExamSchedules(searchParams.get("examId")!);
      return NextResponse.json(schedules);
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const scheduleId = searchParams.get("scheduleId");
  const sectionId = searchParams.get("sectionId");
  if (scheduleId && sectionId) {
    try {
      const grid = await getGradeEntryGrid(scheduleId, sectionId);
      return NextResponse.json(grid);
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
}
