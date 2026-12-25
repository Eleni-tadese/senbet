import { roleChangeProblem, SUPER_ADMIN, switchOffProblem, wantedRoles } from "@server/admin/role-rules";
import { adminUserJson, findFullUser } from "@server/admin/users";
import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { detail, fieldErrors, json, readBody } from "@server/http";

type Context = { params: Promise<{ id: string }> };

async function target(context: Context) {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? findFullUser(id) : null;
}

// GET /api/admin-console/users/<id>/  : one person.
export async function GET(request: Request, context: Context) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  const user = await target(context);
  return user ? json(adminUserJson(user)) : detail("User not found.", 404);
}

// PATCH /api/admin-console/users/<id>/  : switch an account on or off, correct the name, change the roles.
export async function PATCH(request: Request, context: Context) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  const user = await target(context);
  if (!user) return detail("User not found.", 404);

  const body = await readBody(request);
  const isSelf = user.id === gate.user.id;
  const current = user.roles.map((r) => r.role.name);
  const data: { isActive?: boolean; firstName?: string; middleName?: string; lastName?: string; gender?: string } = {};

  // --- switching the account on or off
  if ("is_active" in body) {
    if (typeof body.is_active !== "boolean") return fieldErrors({ is_active: ["Must be true or false."] });
    if (!body.is_active && user.isActive) {
      const others = await db.user.count({ where: { id: { not: user.id }, isActive: true, roles: { some: { role: { name: SUPER_ADMIN } } } } });
      const problem = switchOffProblem({ isSelf, isSuperAdmin: current.includes(SUPER_ADMIN), otherActiveSuperAdmins: others });
      if (problem) return fieldErrors({ is_active: [problem] });
    }
    data.isActive = body.is_active;
  }

  // --- correcting the name or gender
  for (const [key, field, label, required] of [
    ["first_name", "firstName", "First name", true],
    ["middle_name", "middleName", "Middle name", false],
    ["last_name", "lastName", "Last name", true],
  ] as const) {
    if (!(key in body)) continue;
    const value = String(body[key] ?? "").split(/\s+/).filter(Boolean).join(" ");
    if ((required && !value) || value.length > 150) return fieldErrors({ [key]: [`${label} is required (at most 150 characters).`] });
    data[field] = value;
  }
  if ("gender" in body) {
    if (body.gender !== "M" && body.gender !== "F") return fieldErrors({ gender: ["Choose male or female."] });
    data.gender = body.gender;
  }

  // --- placing the person in a level (a grade); null takes them out
  let levelId: number | null | undefined;
  if ("level" in body) {
    if (body.level === null || body.level === "") levelId = null;
    else {
      const wantedLevel = Number(body.level);
      const found = Number.isInteger(wantedLevel) ? await db.level.findUnique({ where: { id: wantedLevel } }) : null;
      if (!found) return fieldErrors({ level: ["Choose a level from the list."] });
      if (!found.isActive && user.profile?.levelId !== found.id) return fieldErrors({ level: ["This level is switched off."] });
      levelId = found.id;
    }
  }

  // --- changing the roles
  const allRoles = await db.role.findMany();
  const wanted = wantedRoles(current, body, allRoles.map((r) => r.name));
  if ("error" in wanted) return fieldErrors({ roles: [wanted.error] });
  if (wanted.roles) {
    const others = await db.user.count({ where: { id: { not: user.id }, roles: { some: { role: { name: SUPER_ADMIN } } } } });
    const problem = roleChangeProblem({ isSelf, current, next: wanted.roles, otherSuperAdmins: others });
    if (problem) return fieldErrors({ roles: [problem] });
  }

  // --- save everything together: all of it, or none of it
  const next = wanted.roles;
  await db.$transaction(async (tx) => {
    if (Object.keys(data).length) await tx.user.update({ where: { id: user.id }, data });
    if (levelId !== undefined) {
      await tx.memberProfile.upsert({ where: { userId: user.id }, update: { levelId }, create: { userId: user.id, levelId } });
    }
    if (next) {
      const idOf = new Map(allRoles.map((r) => [r.name, r.id]));
      await tx.userRole.deleteMany({ where: { userId: user.id, role: { name: { notIn: next } } } });
      const add = next.filter((name) => !current.includes(name));
      if (add.length) await tx.userRole.createMany({ data: add.map((name) => ({ userId: user.id, roleId: idOf.get(name)! })) });
    }
  });
  return json(adminUserJson((await findFullUser(user.id))!));
}
