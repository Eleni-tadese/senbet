import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { contributionJson } from "@server/office/json";
import { TREASURY_WRITERS } from "@server/office/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

// POST /api/contributions/<id>/void/  { reason }  : cancel a contribution that was written down wrongly.
// The row stays in the book with the reason; a money record is never deleted or changed.
export async function POST(request: Request, context: Context) {
  const gate = await requireUser(request, ...TREASURY_WRITERS);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const found = Number.isFinite(id) ? await db.contribution.findUnique({ where: { id } }) : null;
  if (!found) return detail("Contribution not found.", 404);
  if (found.voidedAt) return detail("This contribution is already cancelled.", 409);
  const body = await readBody(request);
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!reason) return fieldErrors({ reason: ["Say why it is cancelled."] });
  if (reason.length > 200) return fieldErrors({ reason: ["The reason is too long (200 characters at most)."] });
  return json(contributionJson(await db.contribution.update({ where: { id }, data: { voidedAt: new Date(), voidedById: gate.user.id, voidReason: reason } })));
}
