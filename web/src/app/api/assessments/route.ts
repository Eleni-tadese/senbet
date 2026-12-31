import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { ASSESSMENT_WITH_NAMES, assessmentJson } from "@server/education/assessment-json";
import { personFor, yearOf } from "@server/education/lesson-access";
import { mayTeach } from "@server/education/lessons";
import { checkAssessment } from "@server/education/marks";
import { detail, fieldErrors, json, readBody } from "@server/http";

// GET /api/assessments/?level=<id>  : the tests of one level in the current school year, newest first.
// For the managers and the teachers of that level. A teacher of one subject sees the tests they may mark.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const levelId = Number.parseInt(new URL(request.url).searchParams.get("level") ?? "", 10);
  if (!Number.isFinite(levelId)) return fieldErrors({ level: ["Say which level."] });
  const year = await db.academicYear.findFirst({ where: { isCurrent: true } });
  if (!year) return json([]);
  const person = await personFor(gate.user, year.id);
  const all = await db.assessment.findMany({
    where: { levelId, yearId: year.id },
    include: { ...ASSESSMENT_WITH_NAMES, _count: { select: { marks: true } } },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
  const mine = all.filter((a) => mayTeach(person, a.levelId, a.subjectId));
  // someone who teaches nothing here gets a refusal, not an empty list
  if (mine.length === 0 && !mayTeach(person, levelId, null) && !person.teaches.some((t) => t.levelId === levelId)) {
    return detail("You do not have permission to perform this action.", 403);
  }
  return json(mine.map((a) => ({ ...assessmentJson(a), marked: a._count.marks })));
}

// POST /api/assessments/  { level, kind, title, date, max_score, subject? }  : add a test.
export async function POST(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const checked = checkAssessment(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const a = checked.assessment;
  const year = await yearOf(a.date);
  if (!year) return fieldErrors({ date: ["This day is not inside a school year. Add the year first (Academic year)."] });
  const person = await personFor(gate.user, year.id);
  if (!mayTeach(person, a.levelId, a.subjectId)) return detail("You can add tests only for what you teach.", 403);
  if (!(await db.level.findFirst({ where: { id: a.levelId, isActive: true } }))) return fieldErrors({ level: ["Choose a level that is in use."] });
  if (a.subjectId && !(await db.levelSubject.findUnique({ where: { levelId_subjectId: { levelId: a.levelId, subjectId: a.subjectId } } }))) {
    return fieldErrors({ subject: ["This subject is not taught in this level."] });
  }
  const made = await db.assessment.create({ data: { ...a, yearId: year.id, createdById: gate.user.id }, include: ASSESSMENT_WITH_NAMES });
  return json({ ...assessmentJson(made), marked: 0 }, 201);
}
