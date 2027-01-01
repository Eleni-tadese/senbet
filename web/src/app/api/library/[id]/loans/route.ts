import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { LIBRARY_ROLES, lendProblem } from "@server/catalogue/rules";
import { todayInEthiopia } from "@server/education/lessons";
import { fullName } from "@server/followup/case-json";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const find = async (context: Context) => {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? db.libraryItem.findUnique({ where: { id } }) : null;
};
const loansOf = async (itemId: number) =>
  (await db.libraryLoan.findMany({ where: { itemId }, include: { user: true }, orderBy: [{ returnedOn: { sort: "desc", nulls: "first" } }, { id: "desc" }], take: 100 }))
    .map((l) => ({ id: l.id, user: { id: l.user.id, full_name: fullName(l.user) }, lent_on: day(l.lentOn), due_on: day(l.dueOn), returned_on: day(l.returnedOn) }));

// GET /api/library/<id>/loans/  : who has this book now, and who had it before. For the library's managers.
export async function GET(request: Request, context: Context) {
  const gate = await requireUser(request, ...LIBRARY_ROLES);
  if ("response" in gate) return gate.response;
  const item = await find(context);
  if (!item) return detail("Library item not found.", 404);
  return json(await loansOf(item.id));
}

// POST /api/library/<id>/loans/  { user, due_on? }  : lend one copy of this book to a member, today.
export async function POST(request: Request, context: Context) {
  const gate = await requireUser(request, ...LIBRARY_ROLES);
  if ("response" in gate) return gate.response;
  const item = await find(context);
  if (!item) return detail("Library item not found.", 404);
  const body = await readBody(request);
  const userId = Number(body.user);
  const member = Number.isInteger(userId) ? await db.user.findFirst({ where: { id: userId, isActive: true } }) : null;
  if (!member) return fieldErrors({ user: ["Choose an active member."] });
  const today = todayInEthiopia();
  let dueOn: Date | null = null;
  if (body.due_on !== undefined && body.due_on !== null && body.due_on !== "") {
    const raw = typeof body.due_on === "string" ? body.due_on : "";
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + "T00:00:00Z") : null;
    if (!parsed || Number.isNaN(parsed.getTime()) || parsed.getTime() < today.getTime()) return fieldErrors({ due_on: ["The day to bring it back must be today or later."] });
    dueOn = parsed;
  }
  const out = await db.libraryLoan.count({ where: { itemId: item.id, returnedOn: null } });
  const problem = lendProblem(item, out);
  if (problem) return detail(problem, 409);
  if (await db.libraryLoan.findFirst({ where: { itemId: item.id, userId, returnedOn: null } })) return detail("This member already has this book.", 409);
  await db.libraryLoan.create({ data: { itemId: item.id, userId, lentOn: today, dueOn, recordedById: gate.user.id } });
  return json(await loansOf(item.id), 201);
}
