import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { FOLLOWUP_ROLES } from "@server/followup/at-risk";
import { CASE_WITH_PEOPLE, caseJson } from "@server/followup/case-json";
import { closeProblem, readOutcome, readReason, statusAfterClose } from "@server/followup/cases";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

async function find(context: Context) {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? db.followupCase.findUnique({ where: { id }, include: CASE_WITH_PEOPLE }) : null;
}

// GET /api/followup/cases/<id>/  : one case with every try written down for it.
export async function GET(request: Request, context: Context) {
  const gate = await requireUser(request, ...FOLLOWUP_ROLES);
  if ("response" in gate) return gate.response;
  const found = await find(context);
  if (!found) return detail("Case not found.", 404);
  return json(caseJson(found, true));
}

// PATCH /api/followup/cases/<id>/  { reason? }  or  { close: "RETURNED" | "INACTIVE" | "LEFT", closing_note? }
// A closed case is not changed any more: open a new case if the member stops coming again.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request, ...FOLLOWUP_ROLES);
  if ("response" in gate) return gate.response;
  const found = await find(context);
  if (!found) return detail("Case not found.", 404);
  if (found.status !== "OPEN") return detail("This case is closed. It cannot be changed.", 409);
  const body = await readBody(request);

  let reason = undefined;
  if ("reason" in body) {
    reason = readReason(body.reason);
    if (!reason) return fieldErrors({ reason: ["Choose a reason from the list."] });
  }

  // hand the case to another servant (someone who holds a follow-up role)
  let assignedToId: number | undefined;
  if ("assigned_to" in body) {
    const wanted = Number(body.assigned_to);
    const servant = Number.isInteger(wanted) ? await db.user.findFirst({ where: { id: wanted, isActive: true, roles: { some: { role: { name: { in: FOLLOWUP_ROLES } } } } } }) : null;
    if (!servant) return fieldErrors({ assigned_to: ["Choose a Member Affairs servant or the chairperson."] });
    assignedToId = servant.id;
  }

  if (!("close" in body)) {
    if (!reason && assignedToId === undefined) return fieldErrors({ reason: ["Nothing to change."] });
    await db.followupCase.update({ where: { id: found.id }, data: { ...(reason ? { reason } : {}), ...(assignedToId !== undefined ? { assignedToId } : {}) } });
    return json(caseJson((await find(context))!, true));
  }

  const outcome = readOutcome(body.close);
  if (!outcome) return fieldErrors({ close: ["Choose how the case ends: returned, inactive or left."] });
  const problem = closeProblem(outcome, found.actions.length);
  if (problem) return fieldErrors({ close: [problem] });
  const note = typeof body.closing_note === "string" ? body.closing_note.trim() : "";
  if (note.length > 2000) return fieldErrors({ closing_note: ["The note is too long (2000 characters at most)."] });

  const status = statusAfterClose(outcome, found.statusBefore);
  await db.$transaction([
    db.followupCase.update({
      where: { id: found.id },
      data: { status: outcome, closedAt: new Date(), closedById: gate.user.id, closingNote: note || null, ...(reason ? { reason } : {}) },
    }),
    db.memberProfile.upsert({ where: { userId: found.userId }, update: { status }, create: { userId: found.userId, status } }),
  ]);
  return json(caseJson((await find(context))!, true));
}
