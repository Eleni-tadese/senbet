import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { FOLLOWUP_ROLES } from "@server/followup/at-risk";
import { CASE_WITH_PEOPLE, caseJson } from "@server/followup/case-json";
import { checkAction } from "@server/followup/cases";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

// POST /api/followup/cases/<id>/actions/  { kind, date?, reached?, note? }  : write down one try (a call, a visit…).
// A try is never changed or deleted afterwards: it is the record of what was done.
export async function POST(request: Request, context: Context) {
  const gate = await requireUser(request, ...FOLLOWUP_ROLES);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const found = Number.isFinite(id) ? await db.followupCase.findUnique({ where: { id } }) : null;
  if (!found) return detail("Case not found.", 404);
  if (found.status !== "OPEN") return detail("This case is closed. It cannot be changed.", 409);

  const checked = checkAction(await readBody(request));
  if ("errors" in checked) return fieldErrors(checked.errors);
  const openedDay = new Date(found.openedAt.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  if (checked.action.date.toISOString().slice(0, 10) < openedDay) return fieldErrors({ date: ["This day is before the case was opened."] });

  await db.followupAction.create({ data: { caseId: found.id, ...checked.action, recordedById: gate.user.id } });
  const fresh = await db.followupCase.findUnique({ where: { id: found.id }, include: CASE_WITH_PEOPLE });
  return json(caseJson(fresh!, true), 201);
}
