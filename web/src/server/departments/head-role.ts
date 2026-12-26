import type { Prisma } from "../../generated/prisma/client";
import { DEPARTMENT_HEAD } from "./rules.ts";

/**
 * Keep the "Department head" role in step with who really leads a department:
 * a person who leads at least one department holds the role, anyone else does not.
 * Called inside the same transaction that changed a department's head.
 */
export async function syncHeadRole(tx: Prisma.TransactionClient, userIds: (number | null | undefined)[]) {
  const role = await tx.role.findUnique({ where: { name: DEPARTMENT_HEAD } });
  if (!role) return;
  for (const userId of new Set(userIds.filter((id): id is number => typeof id === "number"))) {
    const leads = await tx.serviceDepartment.count({ where: { headId: userId } });
    if (leads > 0) {
      await tx.userRole.upsert({ where: { userId_roleId: { userId, roleId: role.id } }, update: {}, create: { userId, roleId: role.id } });
    } else {
      await tx.userRole.deleteMany({ where: { userId, roleId: role.id } });
    }
  }
}
