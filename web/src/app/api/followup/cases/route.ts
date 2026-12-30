import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { FOLLOWUP_ROLES } from "@server/followup/at-risk";
import { CASE_WITH_PEOPLE, caseJson } from "@server/followup/case-json";
import { readReason } from "@server/followup/cases";
import { detail, fieldErrors, json, readBody } from "@server/http";

// GET /api/followup/cases/?state=open|closed  : the follow-up cases (the open ones by default), newest first.
// For Member Affairs and the chairperson only: the notes are private.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...FOLLOWUP_ROLES);
  if ("response" in gate) return gate.response;
  const closed = new URL(request.url).searchParams.get("state") === "closed";
  const cases = await db.followupCase.findMany({
    where: closed ? { status: { not: "OPEN" } } : { status: "OPEN" },
    include: CASE_WITH_PEOPLE,
    orderBy: closed ? [{ closedAt: "desc" }, { id: "desc" }] : [{ openedAt: "desc" }, { id: "desc" }],
    take: 200,
  });
  return json(cases.map((c) => caseJson(c)));
}

// POST /api/followup/cases/  { user, reason? }  : open a case for a member. The member becomes "at risk".
export async function POST(request: Request) {
  const gate = await requireUser(request, ...FOLLOWUP_ROLES);
  if ("response" in gate) return gate.response;
  const body = await readBody(request);
  const userId = typeof body.user === "number" && Number.isInteger(body.user) ? body.user : Number.NaN;
  if (!Number.isFinite(userId)) return fieldErrors({ user: ["Say which member."] });
  let reason = undefined;
  if (body.reason !== undefined && body.reason !== null && body.reason !== "") {
    reason = readReason(body.reason);
    if (!reason) return fieldErrors({ reason: ["Choose a reason from the list."] });
  }

  const member = await db.user.findFirst({ where: { id: userId, isActive: true }, include: { profile: true } });
  if (!member) return fieldErrors({ user: ["Choose an active member."] });
  if (member.id === gate.user.id) return fieldErrors({ user: ["You cannot open a case about yourself."] });
  const before = member.profile?.status ?? "LEARNER";
  if (before === "LEFT") return fieldErrors({ user: ["This member has left the Sunday school."] });
  const open = await db.followupCase.findFirst({ where: { userId, status: "OPEN" } });
  if (open) return json({ detail: "This member already has an open case.", case: open.id }, 409);

  try {
    // the case and the member's new status are written together, or not at all
    const [made] = await db.$transaction([
      db.followupCase.create({
        data: { userId, reason: reason ?? "UNKNOWN", statusBefore: before, openedById: gate.user.id, assignedToId: gate.user.id },
        include: CASE_WITH_PEOPLE,
      }),
      db.memberProfile.upsert({ where: { userId }, update: { status: "AT_RISK" }, create: { userId, status: "AT_RISK" } }),
    ]);
    return json({ ...caseJson(made, true), member: { ...caseJson(made).member, status: "AT_RISK" } }, 201);
  } catch (e) {
    // two servants pressed the button at the same moment: the database lets only one case through
    if ((e as { code?: string }).code === "P2002") return detail("This member already has an open case.", 409);
    throw e;
  }
}
