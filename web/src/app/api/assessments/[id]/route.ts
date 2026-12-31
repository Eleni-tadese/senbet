import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { ASSESSMENT_WITH_NAMES, assessmentJson } from "@server/education/assessment-json";
import { personFor, yearOf } from "@server/education/lesson-access";
import { mayTeach } from "@server/education/lessons";
import { checkAssessment } from "@server/education/marks";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

/** The test, if this person may mark it. */
async function open(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return { response: gate.response };
  const id = Number.parseInt((await context.params).id, 10);
  const found = Number.isFinite(id) ? await db.assessment.findUnique({ where: { id }, include: { ...ASSESSMENT_WITH_NAMES, _count: { select: { marks: true } } } }) : null;
  if (!found) return { response: detail("Test not found.", 404) };
  const person = await personFor(gate.user, found.yearId);
  if (!mayTeach(person, found.levelId, found.subjectId)) return { response: detail("You can change only the tests of what you teach.", 403) };
  return { found, person };
}

// PATCH /api/assessments/<id>/  : change the name, kind, day, subject or highest score. The level is not changed.
export async function PATCH(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  const { found, person } = opened;
  const highest = (await db.mark.aggregate({ where: { assessmentId: found.id }, _max: { score: true } }))._max.score ?? 0;
  const checked = checkAssessment(await readBody(request), found, highest);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const a = checked.assessment;
  const year = await yearOf(a.date);
  if (!year || year.id !== found.yearId) return fieldErrors({ date: ["The day must stay inside the same school year."] });
  if (!mayTeach(person, a.levelId, a.subjectId)) return detail("You can add tests only for what you teach.", 403);
  if (a.subjectId && a.subjectId !== found.subjectId && !(await db.levelSubject.findUnique({ where: { levelId_subjectId: { levelId: a.levelId, subjectId: a.subjectId } } }))) {
    return fieldErrors({ subject: ["This subject is not taught in this level."] });
  }
  const saved = await db.assessment.update({ where: { id: found.id }, data: { subjectId: a.subjectId, kind: a.kind, title: a.title, date: a.date, maxScore: a.maxScore }, include: ASSESSMENT_WITH_NAMES });
  return json({ ...assessmentJson(saved), marked: found._count.marks });
}

// DELETE /api/assessments/<id>/  : remove a test that has no marks yet. Marks are never deleted.
export async function DELETE(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  if (opened.found._count.marks > 0) return detail("This test has marks. Marks are never deleted.", 409);
  await db.assessment.delete({ where: { id: opened.found.id } });
  return new Response(null, { status: 204 });
}
