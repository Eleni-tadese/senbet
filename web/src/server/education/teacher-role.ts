import type { Prisma } from "../../generated/prisma/client";
import { TEACHER } from "./teaching.ts";

/**
 * Keep the "Teacher" role in step with who really teaches:
 * a person with at least one assignment in the current school year holds the role, anyone else does not.
 * Called inside the same transaction that added or removed an assignment.
 */
export async function syncTeacherRole(tx: Prisma.TransactionClient, userIds: number[]) {
  const role = await tx.role.findUnique({ where: { name: TEACHER } });
  if (!role) return;
  for (const userId of new Set(userIds)) {
    const teaches = await tx.teachingAssignment.count({ where: { teacherId: userId, year: { isCurrent: true } } });
    if (teaches > 0) {
      await tx.userRole.upsert({ where: { userId_roleId: { userId, roleId: role.id } }, update: {}, create: { userId, roleId: role.id } });
    } else {
      await tx.userRole.deleteMany({ where: { userId, roleId: role.id } });
    }
  }
}

export const TEACHING_WITH_NAMES = { level: true, subject: true, teacher: true } as const;
