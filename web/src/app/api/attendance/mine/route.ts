import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { attendanceSummary } from "@server/education/attendance";
import { json } from "@server/http";

// GET /api/attendance/mine/?year=<id>  : my own attendance at lessons in a school year (the current one by default),
// newest first, with a summary. A person only ever sees their own.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const wanted = Number.parseInt(new URL(request.url).searchParams.get("year") ?? "", 10);
  const year = Number.isFinite(wanted) ? await db.academicYear.findUnique({ where: { id: wanted } }) : await db.academicYear.findFirst({ where: { isCurrent: true } });
  if (!year) return json({ year: null, summary: attendanceSummary([]), rows: [] });

  const rows = await db.lessonAttendance.findMany({
    where: { userId: gate.user.id, lesson: { yearId: year.id } },
    include: { lesson: { include: { level: true, subject: true } } },
    orderBy: [{ lesson: { date: "desc" } }, { id: "desc" }],
  });
  const brief = (n: { id: number; name: string; nameAm: string | null }) => ({ id: n.id, name: n.name, name_am: n.nameAm });
  return json({
    year: year.year,
    summary: attendanceSummary(rows.map((r) => r.status)),
    rows: rows.map((r) => ({
      status: r.status,
      note: r.note,
      lesson: {
        id: r.lesson.id,
        date: r.lesson.date.toISOString().slice(0, 10),
        topic: r.lesson.topic,
        level: brief(r.lesson.level),
        subject: r.lesson.subject ? brief(r.lesson.subject) : null,
      },
    })),
  });
}
