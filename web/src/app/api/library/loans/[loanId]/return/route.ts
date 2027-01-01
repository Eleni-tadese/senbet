import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { LIBRARY_ROLES } from "@server/catalogue/rules";
import { todayInEthiopia } from "@server/education/lessons";
import { detail, json } from "@server/http";

type Context = { params: Promise<{ loanId: string }> };

// POST /api/library/loans/<loan id>/return/  : the book came back today. The loan stays in the record.
export async function POST(request: Request, context: Context) {
  const gate = await requireUser(request, ...LIBRARY_ROLES);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).loanId, 10);
  const loan = Number.isFinite(id) ? await db.libraryLoan.findUnique({ where: { id } }) : null;
  if (!loan) return detail("Loan not found.", 404);
  if (loan.returnedOn) return detail("This book was already returned.", 409);
  const saved = await db.libraryLoan.update({ where: { id }, data: { returnedOn: todayInEthiopia() } });
  return json({ id: saved.id, returned_on: saved.returnedOn!.toISOString().slice(0, 10) });
}
