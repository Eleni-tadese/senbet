import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { levelBrief } from "@server/education/levels";
import { percentOf, readPassMark } from "@server/education/marks";
import { checkDecisions, nextLevelOf, proposalFor, PROMOTION_ROLES } from "@server/education/promotion";
import { detail, fieldErrors, json, readBody } from "@server/http";

const fullName = (u: { firstName: string; middleName: string; lastName: string; username: string }) =>
  [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username;

/** The promotion list of one level for the current school year. */
async function listFor(levelId: number, passMark: number) {
  const [year, level, levels] = await Promise.all([
    db.academicYear.findFirst({ where: { isCurrent: true } }),
    db.level.findUnique({ where: { id: levelId } }),
    db.level.findMany({ select: { id: true, position: true, isActive: true, name: true, nameAm: true } }),
  ]);
  if (!year || !level) return null;
  const nextId = nextLevelOf(levels, levelId);
  const [members, decided, marks] = await Promise.all([
    // who is in the level now and has no result for this year yet
    db.user.findMany({ where: { isActive: true, profile: { is: { levelId, status: { not: "LEFT" } } }, yearResults: { none: { yearId: year.id } } } }),
    // who was decided in this level this year (they may have moved up already)
    db.yearResult.findMany({ where: { yearId: year.id, levelId }, include: { user: true, nextLevel: true } }),
    db.mark.findMany({ where: { assessment: { yearId: year.id, levelId } }, select: { userId: true, score: true, assessment: { select: { maxScore: true } } } }),
  ]);
  const marksOf = new Map<number, { score: number; maxScore: number }[]>();
  for (const m of marks) marksOf.set(m.userId, [...(marksOf.get(m.userId) ?? []), { score: m.score, maxScore: m.assessment.maxScore }]);
  const person = (u: (typeof members)[number]) => ({ id: u.id, full_name: fullName(u), gender: u.gender });
  return {
    year,
    open: members.map((u) => u.id),
    nextId,
    body: {
      year: year.year,
      level: levelBrief(level),
      next_level: levelBrief(levels.find((l) => l.id === nextId)),
      pass_mark: passMark,
      // waiting for a decision, by name, with what the marks suggest
      members: members
        .map((u) => {
          const percent = percentOf(marksOf.get(u.id) ?? []);
          return { user: person(u), percent, tests: (marksOf.get(u.id) ?? []).length, proposal: proposalFor(percent, passMark) };
        })
        .sort((a, b) => a.user.full_name.localeCompare(b.user.full_name)),
      decided: decided
        .map((r) => ({ id: r.id, corrected: r.correctedAt !== null, user: person(r.user), percent: r.percent, outcome: r.outcome, next_level: levelBrief(r.nextLevel), decided_at: r.decidedAt.toISOString() }))
        .sort((a, b) => a.user.full_name.localeCompare(b.user.full_name)),
    },
  };
}

// GET /api/admin-console/promotion/?level=<id>&pass=60  : the members of a level with their percent of this
// school year and what it suggests, and the members already decided. For the administrator and the education head.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...PROMOTION_ROLES);
  if ("response" in gate) return gate.response;
  const params = new URL(request.url).searchParams;
  const levelId = Number.parseInt(params.get("level") ?? "", 10);
  if (!Number.isFinite(levelId)) return fieldErrors({ level: ["Say which level."] });
  const list = await listFor(levelId, readPassMark(params.get("pass")));
  if (!list) return detail("Level or school year not found.", 404);
  return json(list.body);
}

// POST /api/admin-console/promotion/  { level, pass?, decisions: [{ user, outcome: "PASSED" | "REPEAT" }] }
// Writes the year's result for each member. A member who passed moves to the next level at once.
// A year's result is decided once: it is the record of that year.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...PROMOTION_ROLES);
  if ("response" in gate) return gate.response;
  const body = await readBody(request);
  const levelId = Number(body.level);
  if (!Number.isInteger(levelId)) return fieldErrors({ level: ["Say which level."] });
  const passMark = readPassMark(body.pass === undefined ? null : String(body.pass));
  const list = await listFor(levelId, passMark);
  if (!list) return detail("Level or school year not found.", 404);
  const checked = checkDecisions(body.decisions, new Set(list.open));
  if ("error" in checked) return detail(checked.error, 400);
  const percentOfMember = new Map(list.body.members.map((m) => [m.user.id, m.percent]));

  try {
    await db.$transaction(async (tx) => {
      for (const d of checked.decisions) {
        const moves = d.outcome === "PASSED" ? list.nextId : null;
        await tx.yearResult.create({
          data: { yearId: list.year.id, userId: d.userId, levelId, percent: percentOfMember.get(d.userId) ?? null, outcome: d.outcome, nextLevelId: moves, decidedById: gate.user.id },
        });
        if (moves) await tx.memberProfile.update({ where: { userId: d.userId }, data: { levelId: moves } });
      }
    });
  } catch (e) {
    // two people decided the same member at the same moment: the database lets one through
    if ((e as { code?: string }).code === "P2002") return detail("Someone already decided one of these members. Open the list again.", 409);
    throw e;
  }
  return json((await listFor(levelId, passMark))!.body);
}
