import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { syncHeadRole } from "@server/departments/head-role";
import { IN_ORDER, WITH_HEAD_AND_COUNT } from "@server/departments/queries";
import { checkDepartment, DEPARTMENT_MANAGERS, departmentJson } from "@server/departments/rules";
import { fieldErrors, json, readBody } from "@server/http";

// GET /api/admin-console/service-departments/  : every department, also the switched-off ones.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...DEPARTMENT_MANAGERS);
  if ("response" in gate) return gate.response;
  const departments = await db.serviceDepartment.findMany({ orderBy: IN_ORDER, include: WITH_HEAD_AND_COUNT });
  return json(departments.map((d) => departmentJson(d, d._count.members)));
}

// POST /api/admin-console/service-departments/  : add a department.
export async function POST(request: Request) {
  const gate = await requireUser(request, ...DEPARTMENT_MANAGERS);
  if ("response" in gate) return gate.response;
  const checked = checkDepartment(await readBody(request), true);
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { headId, ...fields } = checked.changes;
  const name = fields.name!;
  if (await db.serviceDepartment.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) {
    return fieldErrors({ name: ["A department with this name already exists."] });
  }
  if (headId && !(await db.user.findFirst({ where: { id: headId, isActive: true } }))) return fieldErrors({ head: ["Choose an active person."] });

  const made = await db.$transaction(async (tx) => {
    const last = await tx.serviceDepartment.aggregate({ _max: { position: true } });
    const created = await tx.serviceDepartment.create({
      data: { ...fields, name, position: fields.position ?? (last._max.position ?? 0) + 1, headId: headId ?? null },
    });
    await syncHeadRole(tx, [headId]);
    return tx.serviceDepartment.findUniqueOrThrow({ where: { id: created.id }, include: WITH_HEAD_AND_COUNT });
  });
  return json(departmentJson(made, made._count.members), 201);
}
