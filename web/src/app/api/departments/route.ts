import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { manages } from "@server/departments/access";
import { IN_ORDER, WITH_HEAD_AND_COUNT } from "@server/departments/queries";
import { departmentJson } from "@server/departments/rules";
import { json } from "@server/http";

// GET /api/departments/  : the service departments in use, in order, each with where I stand in it.
// For any signed-in person.
export async function GET(request: Request) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const [departments, mine] = await Promise.all([
    db.serviceDepartment.findMany({ where: { isActive: true }, orderBy: IN_ORDER, include: WITH_HEAD_AND_COUNT }),
    db.departmentMember.findMany({ where: { userId: gate.user.id } }),
  ]);
  const statusIn = new Map(mine.map((m) => [m.departmentId, m.status]));
  // how many requests wait for an answer, per department (shown only to those who may answer them)
  const waitingRows = await db.departmentMember.groupBy({ by: ["departmentId"], where: { status: "REQUESTED" }, _count: { _all: true } });
  const waiting = new Map(waitingRows.map((w) => [w.departmentId, w._count._all]));
  return json(
    departments.map((d) => ({
      ...departmentJson(d, d._count.members),
      my_status: statusIn.get(d.id) ?? null, // null, REQUESTED, SERVING, DECLINED or LEFT
      can_manage: manages(gate.user, d),
      ...(manages(gate.user, d) ? { waiting: waiting.get(d.id) ?? 0 } : {}),
    })),
  );
}
