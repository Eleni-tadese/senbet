import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { PLAN_WITH_HYMNS, planJson, planProblem } from "@server/catalogue/plan-json";
import { checkPlan, HYMN_ROLES } from "@server/catalogue/rules";
import { todayInEthiopia } from "@server/education/lessons";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/hymn-plans/?when=coming|past  : the hymn plans (coming = from today on, soonest first; past = newest first).
// Members see the published ones; the hymn department also its drafts.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const past = new URL(request.url).searchParams.get("when") === "past";
  const canManage = gate.user.roles.some((r) => HYMN_ROLES.includes(r.role.name));
  const today = todayInEthiopia();
  const plans = await db.servicePlan.findMany({
    where: { ...(canManage ? {} : { status: "PUBLISHED" }), date: past ? { lt: today } : { gte: today } },
    include: PLAN_WITH_HYMNS,
    orderBy: [{ date: past ? "desc" : "asc" }, { id: "asc" }],
    take: 100,
  });
  return json({ can_manage: canManage, plans: plans.map(planJson) });
}

// POST /api/hymn-plans/  { title, date, hymns?: [ids in order], note?, event?, status? }  : make a plan.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...HYMN_ROLES);
  if ("response" in gate) return gate.response;
  const checked = checkPlan(await readBody(request), null);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { hymnIds, ...plan } = checked.plan;
  const problem = await planProblem(hymnIds, plan.eventId);
  if (problem) return fieldErrors(problem);
  const made = await db.servicePlan.create({
    data: { ...plan, createdById: gate.user.id, hymns: { create: hymnIds.map((hymnId, i) => ({ hymnId, position: i + 1 })) } },
    include: PLAN_WITH_HYMNS,
  });
  return json(planJson(made), 201);
}
