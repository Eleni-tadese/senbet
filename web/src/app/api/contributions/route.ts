import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { todayInEthiopia } from "@server/education/lessons";
import { contributionJson } from "@server/office/json";
import { checkContribution, TREASURY_READERS, TREASURY_WRITERS } from "@server/office/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

const fullName = (u: { firstName: string; middleName: string; lastName: string; username: string }) =>
  [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username;

// GET /api/contributions/?year=2019&month=4  : every active member with whether they paid for that Ethiopian month.
// For the treasurer, the auditor, the chairperson and the administrator.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...TREASURY_READERS);
  if ("response" in gate) return gate.response;
  const params = new URL(request.url).searchParams;
  const year = Number.parseInt(params.get("year") ?? "", 10);
  const month = Number.parseInt(params.get("month") ?? "", 10);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 13) return fieldErrors({ month: ["Say which year and month."] });
  const [members, paid] = await Promise.all([
    db.user.findMany({ where: { isActive: true, NOT: { profile: { is: { status: "LEFT" } } } } }),
    db.contribution.findMany({ where: { ethYear: year, ethMonth: month, voidedAt: null }, include: { user: true } }),
  ]);
  const people = new Map(members.map((u) => [u.id, u]));
  paid.forEach((c) => people.set(c.userId, c.user)); // someone who paid stays on the list even after leaving
  const paidBy = new Map(paid.map((c) => [c.userId, c]));
  const rows = [...people.values()]
    .sort((a, b) => fullName(a).localeCompare(fullName(b)))
    .map((u) => ({ user: { id: u.id, full_name: fullName(u) }, paid: paidBy.has(u.id) ? contributionJson(paidBy.get(u.id)!) : null }));
  return json({
    year, month,
    can_write: gate.user.roles.some((r) => TREASURY_WRITERS.includes(r.role.name)),
    paid_count: paid.length,
    total: Math.round(paid.reduce((sum, c) => sum + Number(c.amount.toString()), 0) * 100) / 100,
    rows,
  });
}

// POST /api/contributions/  { user, year, month, amount, receipt_no?, paid_on?, note? }  : write down one member's contribution.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...TREASURY_WRITERS);
  if ("response" in gate) return gate.response;
  const checked = checkContribution(await readBody(request), todayInEthiopia());
  if ("errors" in checked) return fieldErrors(checked.errors);
  const c = checked.contribution;
  if (!(await db.user.findFirst({ where: { id: c.userId, isActive: true } }))) return fieldErrors({ user: ["Choose an active member."] });
  if (await db.contribution.findFirst({ where: { userId: c.userId, ethYear: c.ethYear, ethMonth: c.ethMonth, voidedAt: null } })) {
    return detail("This member's contribution for this month is already written down.", 409);
  }
  try {
    return json(contributionJson(await db.contribution.create({ data: { ...c, recordedById: gate.user.id } })), 201);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return detail("This member's contribution for this month is already written down.", 409);
    throw e;
  }
}
