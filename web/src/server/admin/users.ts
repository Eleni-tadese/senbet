import type { Prisma } from "../../generated/prisma/client";
import { db } from "../db";
import { levelBrief } from "../education/levels.ts";

export const USER_WITH_ALL = { roles: { include: { role: true } }, profile: { include: { level: true } } } satisfies Prisma.UserInclude;
export type FullUser = Prisma.UserGetPayload<{ include: typeof USER_WITH_ALL }>;

export const fullName = (u: { firstName: string; middleName: string; lastName: string; username: string }) =>
  [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username;

/** One person as the admin pages receive them. Never the password. */
export function adminUserJson(u: FullUser) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    full_name: fullName(u),
    first_name: u.firstName,
    middle_name: u.middleName,
    last_name: u.lastName,
    is_active: u.isActive,
    gender: u.gender,
    roles: u.roles.map((r) => r.role.name).sort(),
    date_joined: u.dateJoined,
    member_status: u.profile?.status ?? null,
    phone: u.profile?.phone ?? null,
    level: levelBrief(u.profile?.level),
    // Read by the older admin screen; they have no meaning in a Sunday school and go away with it.
    batch_year: null,
    department: "",
    dorm_block: null,
    section: null,
    service_group: null,
    service_groups: [],
    student_status: null,
    setup: null,
  };
}

/** The filters of the Users list, from the address (?search=…&role=…&status=…&gender=…). */
export function userFilter(params: URLSearchParams): Prisma.UserWhereInput {
  const where: Prisma.UserWhereInput = {};
  const search = (params.get("search") ?? "").trim();
  if (search) {
    const has = { contains: search, mode: "insensitive" as const };
    where.OR = [{ firstName: has }, { middleName: has }, { lastName: has }, { email: has }, { username: has }];
  }
  const role = params.get("role");
  if (role) where.roles = { some: { role: { name: role } } };
  const status = params.get("status");
  if (status === "active") where.isActive = true;
  if (status === "inactive") where.isActive = false;
  const gender = params.get("gender");
  if (gender === "M" || gender === "F") where.gender = gender;
  const level = params.get("level");
  if (level === "none") where.profile = { is: { levelId: null } };
  else if (level && /^\d+$/.test(level)) where.profile = { is: { levelId: Number(level) } };
  return where;
}

export const findFullUser = (id: number) => db.user.findUnique({ where: { id }, include: USER_WITH_ALL });
