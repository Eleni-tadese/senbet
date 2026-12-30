import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { levelBrief } from "@server/education/levels";
import { FOLLOWUP_ROLES, readThreshold, riskOf } from "@server/followup/at-risk";
import { json } from "@server/http";

// GET /api/followup/at-risk/?n=3  : members who missed n lessons in a row (3 by default), most absences first.
// For Member Affairs and the chairperson only: it shows how to reach the member and their guardian.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...FOLLOWUP_ROLES);
  if ("response" in gate) return gate.response;
  const threshold = readThreshold(new URL(request.url).searchParams.get("n"));

  const year = await db.academicYear.findFirst({ where: { isCurrent: true } });
  if (!year) return json({ threshold, members: [] });
  // every mark of the current school year, newest lesson first, for members who are still active
  const rows = await db.lessonAttendance.findMany({
    where: { lesson: { yearId: year.id }, user: { isActive: true, profile: { is: { status: { notIn: ["LEFT", "INACTIVE"] } } } } },
    select: { userId: true, status: true, lesson: { select: { date: true } } },
    orderBy: [{ lesson: { date: "desc" } }, { id: "desc" }],
  });
  const marks = new Map<number, { status: string; date: Date }[]>();
  for (const row of rows) marks.set(row.userId, [...(marks.get(row.userId) ?? []), { status: row.status, date: row.lesson.date }]);

  const risky = [...marks.entries()].map(([userId, list]) => ({ userId, risk: riskOf(list, threshold) })).filter((x) => x.risk !== null);
  const people = await db.user.findMany({ where: { id: { in: risky.map((r) => r.userId) } }, include: { profile: { include: { level: true } } } });
  const byId = new Map(people.map((u) => [u.id, u]));
  // who already has an open follow-up case
  const open = await db.followupCase.findMany({ where: { status: "OPEN", userId: { in: risky.map((r) => r.userId) } }, select: { id: true, userId: true } });
  const caseOf = new Map(open.map((c) => [c.userId, c.id]));

  const members = risky
    .map(({ userId, risk }) => {
      const u = byId.get(userId)!;
      return {
        user: {
          id: u.id,
          full_name: [u.firstName, u.middleName, u.lastName].filter(Boolean).join(" ") || u.username,
          gender: u.gender,
          phone: u.profile?.phone ?? null,
          level: levelBrief(u.profile?.level),
          guardian_name: u.profile?.guardianName ?? null,
          guardian_phone: u.profile?.guardianPhone ?? null,
        },
        ...risk!,
        open_case: caseOf.get(userId) ?? null,
      };
    })
    .sort((a, b) => b.absences - a.absences || a.user.full_name.localeCompare(b.user.full_name));
  return json({ threshold, members });
}
