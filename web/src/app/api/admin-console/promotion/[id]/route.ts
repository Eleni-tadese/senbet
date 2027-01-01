import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { correctionMove, nextLevelOf, PROMOTION_ROLES } from "@server/education/promotion";
import { detail, json } from "@server/http";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/admin-console/promotion/<result id>/  : correct a wrong decision of the current school year
// (passed becomes repeat, or repeat becomes passed). The member moves back or up, and the row keeps who corrected it and when.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request, ...PROMOTION_ROLES);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const result = Number.isFinite(id) ? await db.yearResult.findUnique({ where: { id }, include: { year: true, user: { include: { profile: true } } } }) : null;
  if (!result) return detail("Result not found.", 404);
  if (!result.year.isCurrent) return detail("Only a result of the current school year can be corrected.", 409);

  const levels = await db.level.findMany({ select: { id: true, position: true, isActive: true } });
  const move = correctionMove(result.outcome, result.levelId, result.nextLevelId, nextLevelOf(levels, result.levelId));
  if ((result.user.profile?.levelId ?? null) !== move.mustBeIn) {
    return detail("This member was moved to another grade since the decision. Put the member in the right grade by hand (Users & roles).", 409);
  }
  const outcome = result.outcome === "PASSED" ? "REPEAT" : "PASSED";
  await db.$transaction([
    db.yearResult.update({ where: { id }, data: { outcome, nextLevelId: move.newNext, correctedById: gate.user.id, correctedAt: new Date() } }),
    ...(move.goesTo ? [db.memberProfile.update({ where: { userId: result.userId }, data: { levelId: move.goesTo } })] : []),
  ]);
  return json({ id, outcome, corrected: true });
}
