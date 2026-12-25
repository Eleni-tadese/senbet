import { requireUser, SUPER_ADMIN } from "@server/auth/guard";
import { db } from "@server/db";
import { json } from "@server/http";

// GET /api/admin-console/overview/  : the numbers on the administrator's first page.
// Parts that are not built yet (events, questions, messages, contributions) answer 0 for now.
export async function GET(request: Request) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  const [total, active, members, byRole] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { isActive: true } }),
    db.memberProfile.count(),
    db.userRole.groupBy({ by: ["roleId"], where: { user: { isActive: true } }, _count: { _all: true } }),
  ]);
  const roles = await db.role.findMany();
  const nameOf = new Map(roles.map((r) => [r.id, r.name]));
  return json({
    users: {
      total, active, real: total, real_active: active, slips_used: 0, slips_unused: 0, students: members, students_real: members,
      by_role: Object.fromEntries(byRole.map((row) => [nameOf.get(row.roleId) ?? String(row.roleId), row._count._all])),
    },
    events: { upcoming: 0, total: 0 },
    families: { total: 0, unassigned_freshers: 0 },
    qa: { public_pending: 0, private_total: 0, private_unanswered: 0, needs_assignment: 0 },
    sms: { enabled: false, monthly_limit: 0, sent_this_month: 0 },
    email: { waiting: 0, failed: 0, sent_today: 0, daily_limit: 0 },
    donations: { collected: 0, completed: 0, pending: 0, failed: 0 },
  });
}
