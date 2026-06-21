import { getOrCreateAttendanceForm } from "@/lib/actions/attendance";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const classId = searchParams.get("classId");
  const sectionId = searchParams.get("sectionId");

  if (!date || !classId || !sectionId) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
  }

  try {
    const data = await getOrCreateAttendanceForm(date, classId, sectionId);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
