import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { departmentOf, manages, MEMBER_WITH_PERSON, memberJson } from "@server/departments/access";
import { onAdd } from "@server/departments/serving";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

// GET /api/departments/<id>/members/  : the people of this department (waiting, serving, and those who left).
// Only for its leader, the system administrator and the chairperson.
export async function GET(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const department = await departmentOf(context);
  if (!department) return detail("Department not found.", 404);
  if (!manages(gate.user, department)) return detail("You do not have permission to perform this action.", 403);
  const rows = await db.departmentMember.findMany({
    where: { departmentId: department.id, status: { not: "DECLINED" } },
    include: MEMBER_WITH_PERSON,
    orderBy: [{ user: { firstName: "asc" } }, { user: { lastName: "asc" } }],
  });
  return json(rows.map(memberJson));
}

// POST /api/departments/<id>/members/  { user: <id> }  : a leader adds a person directly.
export async function POST(request: Request, context: Context) {
  const gate = await requireUser(request);
  if ("response" in gate) return gate.response;
  const department = await departmentOf(context);
  if (!department) return detail("Department not found.", 404);
  if (!manages(gate.user, department)) return detail("You do not have permission to perform this action.", 403);

  const userId = Number((await readBody(request)).user);
  const person = Number.isInteger(userId) ? await db.user.findFirst({ where: { id: userId, isActive: true } }) : null;
  if (!person) return fieldErrors({ user: ["Choose an active person."] });

  const key = { departmentId_userId: { departmentId: department.id, userId: person.id } };
  const current = await db.departmentMember.findUnique({ where: key });
  const step = onAdd(current?.status ?? null, department.isActive);
  if ("error" in step) return detail(step.error, 400);
  const today = new Date();
  const row = await db.departmentMember.upsert({
    where: key,
    update: { status: step.status, joinedOn: today, leftOn: null },
    create: { departmentId: department.id, userId: person.id, status: step.status },
    include: MEMBER_WITH_PERSON,
  });
  return json(memberJson(row), 201);
}
