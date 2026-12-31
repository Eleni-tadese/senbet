import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { ASSESSMENT_WITH_NAMES, assessmentJson } from "@server/education/assessment-json";
import { personFor } from "@server/education/lesson-access";
import { mayTeach, todayInEthiopia } from "@server/education/lessons";
import { checkScores, marksProblem } from "@server/education/marks";
import { detail, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };
const fullName = (u: { firstName: string; middleName: string; lastName: string; username: string }) =>
  [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username;

async function open(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return { response: gate.response };
  const id = Number.parseInt((await context.params).id, 10);
  const found = Number.isFinite(id) ? await db.assessment.findUnique({ where: { id }, include: ASSESSMENT_WITH_NAMES }) : null;
  if (!found) return { response: detail("Test not found.", 404) };
  const person = await personFor(gate.user, found.yearId);
  if (!mayTeach(person, found.levelId, found.subjectId)) return { response: detail("Only the teacher of this test writes its marks.", 403) };
  return { found, user: gate.user };
}

/** The members who are in the grade now, plus anyone already marked, by name. */
async function listFor(assessmentId: number, levelId: number) {
  const [members, written] = await Promise.all([
    db.user.findMany({ where: { isActive: true, profile: { is: { levelId, status: { not: "LEFT" } } } } }),
    db.mark.findMany({ where: { assessmentId }, include: { user: true } }),
  ]);
  const people = new Map(members.map((u) => [u.id, u]));
  written.forEach((row) => people.set(row.userId, row.user));
  const markOf = new Map(written.map((row) => [row.userId, row]));
  return [...people.values()]
    .sort((a, b) => fullName(a).localeCompare(fullName(b)))
    .map((u) => ({ user: { id: u.id, full_name: fullName(u), gender: u.gender }, score: markOf.get(u.id)?.score ?? null, note: markOf.get(u.id)?.note ?? null }));
}

// GET /api/assessments/<id>/marks/  : the grade's list for this test, with the scores written so far.
export async function GET(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  const { found } = opened;
  return json({ assessment: assessmentJson(found), locked: marksProblem(found, todayInEthiopia()), rows: await listFor(found.id, found.levelId) });
}

// PUT /api/assessments/<id>/marks/  { entries: [{ user, score, note? }] }  : write down or correct scores.
export async function PUT(request: Request, context: Context) {
  const opened = await open(request, context);
  if ("response" in opened) return opened.response;
  const { found, user } = opened;
  const problem = marksProblem(found, todayInEthiopia());
  if (problem) return detail(problem, 400);
  const allowed = new Set((await listFor(found.id, found.levelId)).map((r) => r.user.id));
  const checked = checkScores((await readBody(request)).entries, allowed, found.maxScore);
  if ("error" in checked) return detail(checked.error, 400);
  await db.$transaction(async (tx) => {
    for (const e of checked.entries) {
      await tx.mark.upsert({
        where: { assessmentId_userId: { assessmentId: found.id, userId: e.userId } },
        update: { score: e.score, note: e.note, recordedById: user.id },
        create: { assessmentId: found.id, userId: e.userId, score: e.score, note: e.note, recordedById: user.id },
      });
    }
  });
  return json({ assessment: assessmentJson(found), locked: null, rows: await listFor(found.id, found.levelId) });
}
