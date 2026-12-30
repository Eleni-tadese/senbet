import type { Prisma } from "../../generated/prisma/client";
import { TEACHER } from "./teaching.ts";

/**
 * A person who is given something to teach gets the "Teacher" role, if they do not hold it yet.
 * The role is never taken away here: the administrator gives it to people who may teach
 * (Users & roles) and they stay in the list of teachers to choose from, also between assignments.
 * Called inside the same transaction that added an assignment.
 */
export async function giveTeacherRole(tx: Prisma.TransactionClient, userIds: number[]) {
  const role = await tx.role.findUnique({ where: { name: TEACHER } });
  if (!role) return;
  for (const userId of new Set(userIds)) {
    await tx.userRole.upsert({ where: { userId_roleId: { userId, roleId: role.id } }, update: {}, create: { userId, roleId: role.id } });
  }
}

export const TEACHING_WITH_NAMES = { level: true, subject: true, teacher: true } as const;
