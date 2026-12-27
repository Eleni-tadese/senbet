import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { departmentOf } from "@server/departments/access";
import { onLeave } from "@server/departments/serving";
import { detail, json } from "@server/http";

// POST /api/departments/<id>/leave/  : I stop serving in this department. The record stays, with today's date.
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const department = await departmentOf(context);
  if (!department) return detail("Department not found.", 404);
  const key = { departmentId_userId: { departmentId: department.id, userId: gate.user.id } };
  const current = await db.departmentMember.findUnique({ where: key });
  const step = onLeave(current?.status ?? null);
  if ("error" in step) return detail(step.error, 400);
  await db.departmentMember.update({ where: key, data: { status: step.status, leftOn: new Date() } });
  return json({ my_status: step.status });
}
