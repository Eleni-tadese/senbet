import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { IN_ORDER, WITH_HEAD_AND_COUNT } from "@server/departments/queries";
import { departmentJson } from "@server/departments/rules";
import { json } from "@server/http";

// GET /api/departments/  : the service departments in use, in order. For any signed-in person.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const departments = await db.serviceDepartment.findMany({ where: { isActive: true }, orderBy: IN_ORDER, include: WITH_HEAD_AND_COUNT });
  return json(departments.map((d) => departmentJson(d, d._count.members)));
}
