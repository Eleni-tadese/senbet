import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { syncHeadRole } from "@server/departments/head-role";
import { WITH_HEAD_AND_COUNT } from "@server/departments/queries";
import { checkDepartment, DEPARTMENT_MANAGERS, departmentJson } from "@server/departments/rules";
import { detail, fieldErrors, json, readBody } from "@server/http";

// PATCH /api/admin-console/service-departments/<id>/  : rename, describe, move, switch on or off, or change who leads it.
// A department is never deleted: people's service history points at it.
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireUser(request, ...DEPARTMENT_MANAGERS);
  if ("response" in gate) return gate.response;
  const id = Number.parseInt((await context.params).id, 10);
  const existing = Number.isFinite(id) ? await db.serviceDepartment.findUnique({ where: { id } }) : null;
  if (!existing) return detail("Department not found.", 404);

  const checked = checkDepartment(await readBody(request), false);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { headId, ...fields } = checked.changes;
  if (fields.name && (await db.serviceDepartment.findFirst({ where: { id: { not: id }, name: { equals: fields.name, mode: "insensitive" } } }))) {
    return fieldErrors({ name: ["A department with this name already exists."] });
  }
  if (headId && headId !== existing.headId && !(await db.user.findFirst({ where: { id: headId, isActive: true } }))) {
    return fieldErrors({ head: ["Choose an active person."] });
  }

  const saved = await db.$transaction(async (tx) => {
    await tx.serviceDepartment.update({ where: { id }, data: { ...fields, ...(headId !== undefined ? { headId } : {}) } });
    // the old head may lose the "Department head" role, the new one gets it
    if (headId !== undefined) await syncHeadRole(tx, [existing.headId, headId]);
    return tx.serviceDepartment.findUniqueOrThrow({ where: { id }, include: WITH_HEAD_AND_COUNT });
  });
  return json(departmentJson(saved, saved._count.members));
}
