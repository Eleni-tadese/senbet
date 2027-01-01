import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { FOLLOWUP_ROLES } from "@server/followup/at-risk";
import { fullName } from "@server/followup/case-json";
import { json } from "@server/http";

// GET /api/followup/servants/  : the people a follow-up case can be handed to (Member Affairs servants and the chairperson).
export async function GET(request: Request) {
  const gate = await requireUser(request, ...FOLLOWUP_ROLES);
  if ("response" in gate) return gate.response;
  const people = await db.user.findMany({ where: { isActive: true, roles: { some: { role: { name: { in: FOLLOWUP_ROLES } } } } } });
  return json(people.map((u) => ({ id: u.id, full_name: fullName(u) })).sort((a, b) => a.full_name.localeCompare(b.full_name)));
}
