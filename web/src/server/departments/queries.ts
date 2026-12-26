import type { Prisma } from "../../generated/prisma/client";

// What is read with a department: its head, and how many people serve in it now (not those who left).
export const WITH_HEAD_AND_COUNT = {
  head: true,
  _count: { select: { members: { where: { leftOn: null } } } },
} satisfies Prisma.ServiceDepartmentInclude;

export const IN_ORDER = [{ position: "asc" }, { id: "asc" }] satisfies Prisma.ServiceDepartmentOrderByWithRelationInput[];
