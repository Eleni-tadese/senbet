import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { attendanceProblem, checkEntries, countByStatus } from "@server/education/attendance";
import { LESSON_WITH_NAMES, personFor } from "@server/education/lesson-access";
import { lessonJson, mayTeach, todayInEthiopia } from "@server/education/lessons";
import { detail, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };
const fullName = (u: { firstName: string; middleName: string; lastName: string; username: string }) =>
  [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username;

/** The lesson, and whether this person teaches it. */
async function open(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return { response: gate.response };
  const id = Number.parseInt((await context.params).id, 10);
  const lesson = Number.isFinite(id) ? await db.lesson.findUnique({ where: { id }, include: LESSON_WITH_NAMES }) : null;
  if (!lesson) return { response: detail("Lesson not found.", 404) };
  const person = await personFor(gate.user, lesson.yearId);
  if (!mayTeach(person, lesson.levelId, lesson.subjectId)) return { response: detail("Only the teacher of this lesson takes its attendance.", 403) };
  return { lesson, user: gate.user };
}

/** The list for a lesson: the members who are in the grade now, plus anyone already written down for it. */
async function listFor(lessonId: number, levelId: number) {
  const [members, written] = await Promise.all([
    db.user.findMany({ where: { isActive: true, profile: { is: { levelId, status: { not: "LEFT" } } } } }),
    db.lessonAttendance.findMany({ where: { lessonId }, include: { user: true } }),
  ]);
  const people = new Map(members.map((u) => [u.id, u]));
  written.forEach((row) => people.set(row.userId, row.user)); // a member who moved grade since keeps their old row
  const statusOf = new Map(written.map((row) => [row.userId, row]));
  return [...people.values()]
    .sort((a, b) => fullName(a).localeCompare(fullName(b)))
    .map((u) => ({ user: { id: u.id, full_name: fullName(u), gender: u.gender }, status: statusOf.get(u.id)?.status ?? null, note: statusOf.get(u.id)?.note ?? null }));
}

// GET /api/lessons/<id>/attendance/  : the list of the grade for this lesson, with what was written down so far.
export async function GET(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  const { lesson } = opened;
  const rows = await listFor(lesson.id, lesson.levelId);
  return json({
    lesson: lessonJson(lesson),
    // null when it can be taken; otherwise the reason it cannot
    locked: attendanceProblem(lesson, todayInEthiopia()),
    summary: countByStatus(rows.map((r) => r.status ?? "")),
    rows,
  });
}

// PUT /api/lessons/<id>/attendance/  { entries: [{ user, status, note? }] }  : write down or correct the attendance.
// Taking attendance also marks the lesson as taught.
export async function PUT(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  const { lesson, user } = opened;
  const problem = attendanceProblem(lesson, todayInEthiopia());
  if (problem) return detail(problem, 400);

  const allowed = new Set((await listFor(lesson.id, lesson.levelId)).map((r) => r.user.id));
  const checked = checkEntries((await readBody(request)).entries, allowed);
  if ("error" in checked) return detail(checked.error, 400);

  await db.$transaction(async (tx) => {
    for (const entry of checked.entries) {
      await tx.lessonAttendance.upsert({
        where: { lessonId_userId: { lessonId: lesson.id, userId: entry.userId } },
        update: { status: entry.status, note: entry.note, recordedById: user.id },
        create: { lessonId: lesson.id, userId: entry.userId, status: entry.status, note: entry.note, recordedById: user.id },
      });
    }
    if (lesson.status !== "TAUGHT") await tx.lesson.update({ where: { id: lesson.id }, data: { status: "TAUGHT" } });
  });
  const rows = await listFor(lesson.id, lesson.levelId);
  return json({ lesson: { ...lessonJson(lesson), status: "TAUGHT" }, locked: null, summary: countByStatus(rows.map((r) => r.status ?? "")), rows });
}
