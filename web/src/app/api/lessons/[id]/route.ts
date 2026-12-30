import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { LESSON_WITH_NAMES, personFor, yearOf } from "@server/education/lesson-access";
import { checkLesson, lessonJson, maySeeLevel, mayTeach } from "@server/education/lessons";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

async function find(context: Context) {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? db.lesson.findUnique({ where: { id }, include: LESSON_WITH_NAMES }) : null;
}

// GET /api/lessons/<id>/  : one lesson.
export async function GET(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const lesson = await find(context);
  if (!lesson) return detail("Lesson not found.", 404);
  const person = await personFor(gate.user, lesson.yearId);
  if (!maySeeLevel(person, lesson.levelId)) return detail("You do not have permission to perform this action.", 403);
  return json({ ...lessonJson(lesson), can_edit: mayTeach(person, lesson.levelId, lesson.subjectId) });
}

// PATCH /api/lessons/<id>/  : change the day, topic, subject, teacher, note, or say it was taught or skipped.
// The level of a lesson is not changed: add a new lesson for another level.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const lesson = await find(context);
  if (!lesson) return detail("Lesson not found.", 404);
  const person = await personFor(gate.user, lesson.yearId);
  if (!mayTeach(person, lesson.levelId, lesson.subjectId)) return detail("You can change only the lessons of what you teach.", 403);

  const checked = checkLesson(await readBody(request), { date: lesson.date, status: lesson.status });
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { levelId, ...c } = checked.changes;
  if (levelId !== undefined && levelId !== lesson.levelId) return fieldErrors({ level: ["The level of a lesson cannot be changed. Add a new lesson for the other level."] });

  if (c.subjectId !== undefined && c.subjectId !== lesson.subjectId) {
    if (c.subjectId && !(await db.levelSubject.findUnique({ where: { levelId_subjectId: { levelId: lesson.levelId, subjectId: c.subjectId } } }))) {
      return fieldErrors({ subject: ["This subject is not taught in this level."] });
    }
    // a subject teacher cannot move a lesson to a subject they do not teach
    if (!mayTeach(person, lesson.levelId, c.subjectId)) return fieldErrors({ subject: ["You do not teach this subject."] });
  }
  if (c.teacherId && c.teacherId !== lesson.teacherId && !(await db.user.findFirst({ where: { id: c.teacherId, isActive: true } }))) {
    return fieldErrors({ teacher: ["Choose an active person."] });
  }
  // a lesson whose attendance was taken is a record: it stays "taught" and keeps its day
  if ((c.status && c.status !== "TAUGHT") || (c.date && c.date.getTime() !== lesson.date.getTime())) {
    if ((await db.lessonAttendance.count({ where: { lessonId: lesson.id } })) > 0) {
      return fieldErrors({ [c.status && c.status !== "TAUGHT" ? "status" : "date"]: ["Attendance was taken for this lesson, so its day and its status cannot be changed."] });
    }
  }
  let yearId = lesson.yearId;
  if (c.date && c.date.getTime() !== lesson.date.getTime()) {
    const year = await yearOf(c.date);
    if (!year) return fieldErrors({ date: ["This day is not inside a school year."] });
    yearId = year.id;
  }
  const saved = await db.lesson.update({ where: { id: lesson.id }, data: { ...c, yearId }, include: LESSON_WITH_NAMES });
  return json({ ...lessonJson(saved), can_edit: true });
}

// DELETE /api/lessons/<id>/  : remove a lesson that was only planned (a mistake on the calendar).
// A lesson that was taught or skipped is a record and stays.
export async function DELETE(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const lesson = await find(context);
  if (!lesson) return detail("Lesson not found.", 404);
  const person = await personFor(gate.user, lesson.yearId);
  if (!mayTeach(person, lesson.levelId, lesson.subjectId)) return detail("You can change only the lessons of what you teach.", 403);
  if (lesson.status !== "PLANNED") return detail("Only a planned lesson can be removed. A lesson that was taught or skipped stays as a record.", 400);
  await db.lesson.delete({ where: { id: lesson.id } });
  return new Response(null, { status: 204 });
}
