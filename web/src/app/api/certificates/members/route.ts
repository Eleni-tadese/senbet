import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { levelBrief } from "@server/education/levels";
import { PROMOTION_ROLES } from "@server/education/promotion";
import { fullName } from "@server/followup/case-json";
import { json } from "@server/http";

// GET /api/certificates/members/?q=abel  : active members whose name matches, to pick whose certificate it is (at most 20).
export async function GET(request: Request) {
  const gate = await requireUser(request, ...PROMOTION_ROLES);
  if ("response" in gate) return gate.response;
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return json([]);
  const parts = q.split(/\s+/).slice(0, 3);
  const people = await db.user.findMany({
    where: { isActive: true, AND: parts.map((part) => ({ OR: [{ firstName: { contains: part, mode: "insensitive" as const } }, { middleName: { contains: part, mode: "insensitive" as const } }, { lastName: { contains: part, mode: "insensitive" as const } }] })) },
    include: { profile: { include: { level: true } } },
    take: 20,
  });
  return json(people.map((u) => ({ id: u.id, full_name: fullName(u), level: levelBrief(u.profile?.level) })));
}
