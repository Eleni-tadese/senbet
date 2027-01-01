import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { PLAN_WITH_HYMNS, planJson, planProblem } from "@server/catalogue/plan-json";
import { checkPlan, HYMN_ROLES } from "@server/catalogue/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };
const find = async (context: Context) => {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? db.servicePlan.findUnique({ where: { id }, include: PLAN_WITH_HYMNS }) : null;
};

// PATCH /api/hymn-plans/<id>/  : change a plan, its hymns, or publish it.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request, ...HYMN_ROLES);
  if ("response" in gate) return gate.response;
  const found = await find(context);
  if (!found) return detail("Plan not found.", 404);
  const before = { title: found.title, date: found.date, note: found.note, status: found.status, eventId: found.eventId, hymnIds: found.hymns.map((h) => h.hymnId) };
  const checked = checkPlan(await readBody(request), before);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { hymnIds, ...plan } = checked.plan;
  const problem = await planProblem(hymnIds, plan.eventId);
  if (problem) return fieldErrors(problem);
  await db.$transaction([
    db.servicePlanHymn.deleteMany({ where: { planId: found.id } }),
    db.servicePlan.update({ where: { id: found.id }, data: { ...plan, hymns: { create: hymnIds.map((hymnId, i) => ({ hymnId, position: i + 1 })) } } }),
  ]);
  return json(planJson((await find(context))!));
}

// DELETE /api/hymn-plans/<id>/  : remove a draft plan. A published plan stays as the record of what was sung.
export async function DELETE(request: Request, context: Context) {
  const gate = await requireUser(request, ...HYMN_ROLES);
  if ("response" in gate) return gate.response;
  const found = await find(context);
  if (!found) return detail("Plan not found.", 404);
  if (found.status !== "DRAFT") return detail("A published plan cannot be removed.", 409);
  await db.servicePlan.delete({ where: { id: found.id } });
  return new Response(null, { status: 204 });
}
