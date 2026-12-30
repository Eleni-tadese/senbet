import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { LESSON_WITH_NAMES, personFor, yearOf } from "@server/education/lesson-access";
import { checkLesson, lessonJson, maySeeLevel, mayTeach } from "@server/education/lessons";
import { detail, fieldErrors, json, readBody } from "@server/http";

// GET /api/lessons/?level=<id>&year=<id>  : the lessons of one level in a school year (the current one by default),
// newest first. For the managers, the teachers of that level and the members who are in it.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const params = new URL(request.url).searchParams;
  const levelId = Number.parseInt(params.get("level") ?? "", 10);
  if (!Number.isFinite(levelId)) return fieldErrors({ level: ["Say which level."] });
  const wantedYear = Number.parseInt(params.get("year") ?? "", 10);
  const year = Number.isFinite(wantedYear) ? await db.academicYear.findUnique({ where: { id: wantedYear } }) : await db.academicYear.findFirst({ where: { isCurrent: true } });
  if (!year) return json([]);

  const person = await personFor(gate.user, year.id);
  if (!maySeeLevel(person, levelId)) return detail("You do not have permission to perform this action.", 403);
  const lessons = await db.lesson.findMany({
    where: { levelId, yearId: year.id },
    include: { ...LESSON_WITH_NAMES, _count: { select: { attendance: true } } },
    orderBy: [{ date: "desc" }, { startTime: "desc" }, { id: "desc" }],
  });
  return json(
    lessons.map((lesson) => {
      const canEdit = mayTeach(person, lesson.levelId, lesson.subjectId);
      // how many members were written down: told to the teacher only
      return { ...lessonJson(lesson), can_edit: canEdit, ...(canEdit ? { attendance_taken: lesson._count.attendance } : {}) };
    }),
  );
}

// POST /api/lessons/  { level, date, topic, subject?, start_time?, note?, teacher?, status? }  : add a lesson.
export async function POST(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const checked = checkLesson(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const c = checked.changes;
  const levelId = c.levelId!;
  const subjectId = c.subjectId ?? null;

  const year = await yearOf(c.date!);
  if (!year) return fieldErrors({ date: ["This day is not inside a school year. Add the year first (Academic year)."] });
  const person = await personFor(gate.user, year.id);
  if (!mayTeach(person, levelId, subjectId)) return detail("You can add lessons only for what you teach.", 403);

  if (!(await db.level.findFirst({ where: { id: levelId, isActive: true } }))) return fieldErrors({ level: ["Choose a level that is in use."] });
  if (subjectId && !(await db.levelSubject.findUnique({ where: { levelId_subjectId: { levelId, subjectId } } }))) {
    return fieldErrors({ subject: ["This subject is not taught in this level."] });
  }
  // the teacher: the one named; otherwise the person adding it, when they teach this level
  let teacherId = c.teacherId;
  if (teacherId === undefined) teacherId = person.teaches.some((t) => t.levelId === levelId) ? gate.user.id : null;
  if (teacherId && !(await db.user.findFirst({ where: { id: teacherId, isActive: true } }))) return fieldErrors({ teacher: ["Choose an active person."] });

  const lesson = await db.lesson.create({
    data: { yearId: year.id, levelId, subjectId, date: c.date!, startTime: c.startTime ?? null, topic: c.topic!, note: c.note ?? null, teacherId, status: c.status ?? "PLANNED" },
    include: LESSON_WITH_NAMES,
  });
  return json({ ...lessonJson(lesson), can_edit: true }, 201);
}
