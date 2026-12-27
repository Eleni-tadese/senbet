import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { departmentOf } from "@server/departments/access";
import { onCancel, onRequest, readNote } from "@server/departments/serving";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

// POST /api/departments/<id>/request/  : I ask to serve in this department. A leader answers later.
export async function POST(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const department = await departmentOf(context);
  if (!department) return detail("Department not found.", 404);
  const noted = readNote((await readBody(request)).note);
  if ("error" in noted) return fieldErrors({ note: [noted.error] });

  const key = { departmentId_userId: { departmentId: department.id, userId: gate.user.id } };
  const current = await db.departmentMember.findUnique({ where: key });
  const step = onRequest(current?.status ?? null, department.isActive);
  if ("error" in step) return detail(step.error, 400);
  const today = new Date();
  await db.departmentMember.upsert({
    where: key,
    update: { status: step.status, note: noted.note, joinedOn: today, leftOn: null },
    create: { departmentId: department.id, userId: gate.user.id, status: step.status, note: noted.note },
  });
  return json({ my_status: step.status }, 201);
}

// DELETE /api/departments/<id>/request/  : I take back a request that has not been answered yet.
export async function DELETE(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const department = await departmentOf(context);
  if (!department) return detail("Department not found.", 404);
  const key = { departmentId_userId: { departmentId: department.id, userId: gate.user.id } };
  const current = await db.departmentMember.findUnique({ where: key });
  const step = onCancel(current?.status ?? null);
  if ("error" in step) return detail(step.error, 400);
  await db.departmentMember.delete({ where: key }); // an unanswered request is not service history
  return json({ my_status: null });
}
