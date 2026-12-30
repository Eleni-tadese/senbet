import type { UserWithRoles } from "../auth/users";
import { db } from "../db";

export const LESSON_WITH_NAMES = { level: true, subject: true, teacher: true } as const;

/** What the rules need to know about the signed-in person, for one school year. */
export async function personFor(user: UserWithRoles, yearId: number | null) {
  const [assignments, profile] = await Promise.all([
    yearId ? db.teachingAssignment.findMany({ where: { teacherId: user.id, yearId } }) : Promise.resolve([]),
    db.memberProfile.findUnique({ where: { userId: user.id } }),
  ]);
  return {
    roles: user.roles.map((r) => r.role.name),
    teaches: assignments.map((a) => ({ levelId: a.levelId, subjectId: a.subjectId })),
    ownLevelId: profile?.levelId ?? null,
  };
}

/** The school year a day falls in, or null when it is outside every year. */
export const yearOf = (date: Date) => db.academicYear.findFirst({ where: { startDate: { lte: date }, endDate: { gte: date } } });
