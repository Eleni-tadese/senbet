import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { manages, MEMBER_WITH_PERSON, memberJson } from "@server/departments/access";
import { onDecision } from "@server/departments/serving";
import { detail, json, readBody } from "@server/http";

// PATCH /api/departments/<id>/members/<userId>/  { action: "accept" | "decline" | "remove" }
// A leader answers a request, or takes a person out of the department (the record stays, with the leaving date).
export async function PATCH(request: Request, context: { params: Promise<{ id: string; userId: string }> }) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const params = await context.params;
  const departmentId = Number.parseInt(params.id, 10);
  const userId = Number.parseInt(params.userId, 10);
  const department = Number.isFinite(departmentId) ? await db.serviceDepartment.findUnique({ where: { id: departmentId } }) : null;
  if (!department) return detail("Department not found.", 404);
  if (!manages(gate.user, department)) return detail("You do not have permission to perform this action.", 403);

  const key = { departmentId_userId: { departmentId, userId: Number.isFinite(userId) ? userId : -1 } };
  const current = await db.departmentMember.findUnique({ where: key });
  if (!current) return detail("This person is not in this department.", 404);
  const step = onDecision((await readBody(request)).action, current.status);
  if ("error" in step) return detail(step.error, 400);

  const today = new Date();
  const row = await db.departmentMember.update({
    where: key,
    data: {
      status: step.status,
      ...(step.status === "SERVING" ? { joinedOn: today, leftOn: null } : {}),
      ...(step.setLeft ? { leftOn: today } : {}),
    },
    include: MEMBER_WITH_PERSON,
  });
  return json(memberJson(row));
}
