import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { departmentOf, manages } from "@server/departments/access";
import { levelBrief } from "@server/education/levels";
import { detail, json } from "@server/http";

// GET /api/departments/<id>/candidates/?search=abc  : people a leader could add (active, not serving here already).
// At least 2 letters, at most 10 answers, and only a name and grade: a leader is not given the whole member list.
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const department = await departmentOf(context);
  if (!department) return detail("Department not found.", 404);
  if (!manages(gate.user, department)) return detail("You do not have permission to perform this action.", 403);

  const search = (new URL(request.url).searchParams.get("search") ?? "").trim();
  if (search.length < 2) return json([]);
  const has = { contains: search, mode: "insensitive" as const };
  const people = await db.user.findMany({
    where: {
      isActive: true,
      OR: [{ firstName: has }, { middleName: has }, { lastName: has }],
      serves: { none: { departmentId: department.id, status: "SERVING" } },
    },
    include: { profile: { include: { level: true } } },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    take: 10,
  });
  return json(
    people.map((u) => ({
      id: u.id,
      full_name: [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username,
      level: levelBrief(u.profile?.level),
    })),
  );
}
