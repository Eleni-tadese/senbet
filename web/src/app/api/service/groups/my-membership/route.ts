import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { detail, json } from "@server/http";

// GET /api/service/groups/my-membership/  : the departments I serve in, as one line of text.
// (An older address the dashboard still reads; it answers 404 when I serve nowhere.)
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const rows = await db.departmentMember.findMany({
    where: { userId: gate.user.id, status: "SERVING", department: { isActive: true } },
    include: { department: true },
    orderBy: { department: { position: "asc" } },
  });
  if (rows.length === 0) return detail("You do not serve in a department yet.", 404);
  return json({
    service_group_name: rows.map((r) => r.department.name).join(", "),
    departments: rows.map((r) => ({ id: r.department.id, name: r.department.name, name_am: r.department.nameAm })),
  });
}
