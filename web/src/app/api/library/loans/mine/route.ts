import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { json } from "@server/http";

// GET /api/library/loans/mine/  : the books I have now (not yet returned).
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const loans = await db.libraryLoan.findMany({ where: { userId: gate.user.id, returnedOn: null }, include: { item: true }, orderBy: { lentOn: "asc" } });
  return json(loans.map((l) => ({ id: l.id, title: l.item.title, lent_on: l.lentOn.toISOString().slice(0, 10), due_on: l.dueOn ? l.dueOn.toISOString().slice(0, 10) : null })));
}
