import type { UserWithRoles } from "../auth/users";
import { db } from "../db";
import { levelBrief } from "../education/levels.ts";
import { canManage } from "./serving.ts";

/** The department named in the address, or null. */
export async function departmentOf(context: { params: Promise<{ id: string }> }) {
  const id = Number.parseInt((await context.params).id, 10);
  return Number.isFinite(id) ? db.serviceDepartment.findUnique({ where: { id } }) : null;
}

export const roleNames = (user: UserWithRoles) => user.roles.map((r) => r.role.name);

/** May this signed-in person manage the people of this department? */
export const manages = (user: UserWithRoles, department: { headId: number | null }) =>
  canManage({ id: user.id, roles: roleNames(user) }, department);

const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : null);

type Row = {
  status: string; note: string | null; joinedOn: Date; leftOn: Date | null;
  user: { id: number; firstName: string; middleName: string; lastName: string; username: string; gender: string | null;
    profile: { phone: string | null; level: { id: number; name: string; nameAm: string | null } | null } | null };
};

/** One person of a department, as its leader sees them (name, how to reach them, where they stand). */
export function memberJson(row: Row) {
  const u = row.user;
  return {
    user: {
      id: u.id,
      full_name: [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username,
      gender: u.gender,
      phone: u.profile?.phone ?? null,
      level: levelBrief(u.profile?.level),
    },
    status: row.status,
    note: row.note,
    joined_on: day(row.joinedOn),
    left_on: day(row.leftOn),
  };
}

export const MEMBER_WITH_PERSON = { user: { include: { profile: { include: { level: true } } } } } as const;
