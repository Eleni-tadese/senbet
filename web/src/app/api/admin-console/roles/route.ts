import { ROLE_LABELS } from "@server/admin/role-rules";
import { requireUser, SUPER_ADMIN } from "@server/auth/guard";
import { db } from "@server/db";
import { json } from "@server/http";

// GET /api/admin-console/roles/  : the roles a Super Admin can give.
export async function GET(request: Request) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  const roles = await db.role.findMany({ orderBy: { id: "asc" } });
  return json(roles.map((r) => ({ name: r.name, label: ROLE_LABELS[r.name] ?? r.name, min_year: null, via_group: false })));
}
