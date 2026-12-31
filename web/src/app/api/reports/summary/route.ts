import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { attendanceSummary } from "@server/education/attendance";
import { json } from "@server/http";
import { REPORT_ROLES } from "@server/reports/roles";

// GET /api/reports/summary/?eth_year=2019  : the numbers of the Sunday school for the report to the parish council.
// Counts only: no names. Attendance, marks and results are those of the current school year;
// contributions are those of the Ethiopian year asked for.
export async function GET(request: Request) {
  const gate = await requireUser(request, ...REPORT_ROLES);
  if ("response" in gate) return gate.response;
  const ethYear = Number.parseInt(new URL(request.url).searchParams.get("eth_year") ?? "", 10);
  const year = await db.academicYear.findFirst({ where: { isCurrent: true } });
  const active = { isActive: true, NOT: { profile: { is: { status: "LEFT" as const } } } };

  const [total, byGender, byStatus, levels, perLevel, marks, lessons, cases, events, came, results, money, hymns, library] = await Promise.all([
    db.user.count({ where: active }),
    db.user.groupBy({ by: ["gender"], where: active, _count: { _all: true } }),
    db.memberProfile.groupBy({ by: ["status"], where: { user: { isActive: true } }, _count: { _all: true } }),
    db.level.findMany({ where: { isActive: true }, orderBy: [{ position: "asc" }, { id: "asc" }] }),
    db.memberProfile.groupBy({ by: ["levelId"], where: { user: active }, _count: { _all: true } }),
    year ? db.lessonAttendance.groupBy({ by: ["status"], where: { lesson: { yearId: year.id } }, _count: { _all: true } }) : Promise.resolve([]),
    year ? db.lesson.count({ where: { yearId: year.id, status: "TAUGHT" } }) : Promise.resolve(0),
    db.followupCase.groupBy({ by: ["status"], _count: { _all: true } }),
    db.event.count({ where: { status: "PUBLISHED" } }),
    db.eventAttendance.count({ where: { present: true } }),
    year ? db.yearResult.groupBy({ by: ["levelId", "outcome"], where: { yearId: year.id }, _count: { _all: true } }) : Promise.resolve([]),
    Number.isInteger(ethYear) ? db.contribution.groupBy({ by: ["ethMonth"], where: { ethYear, voidedAt: null }, _sum: { amount: true }, _count: { _all: true } }) : Promise.resolve([]),
    db.hymn.count({ where: { status: "PUBLISHED" } }),
    db.libraryItem.count({ where: { isActive: true } }),
  ]);

  const count = (rows: { status: string; _count: { _all: number } }[], status: string) => rows.find((r) => r.status === status)?._count._all ?? 0;
  // attendanceSummary wants one status per mark: give it the counts as repeated names
  const statuses = marks.flatMap((m) => Array<string>(m._count._all).fill(m.status));
  const inLevel = new Map(perLevel.map((p) => [p.levelId, p._count._all]));
  const outcome = (levelId: number, o: string) => results.find((r) => r.levelId === levelId && r.outcome === o)?._count._all ?? 0;

  return json({
    school_year: year?.year ?? null,
    members: {
      total,
      male: byGender.find((g) => g.gender === "M")?._count._all ?? 0,
      female: byGender.find((g) => g.gender === "F")?._count._all ?? 0,
      by_status: { learner: count(byStatus, "LEARNER"), member: count(byStatus, "MEMBER"), at_risk: count(byStatus, "AT_RISK"), inactive: count(byStatus, "INACTIVE"), left: count(byStatus, "LEFT") },
      no_grade: inLevel.get(null) ?? 0,
    },
    levels: levels.map((l) => ({ id: l.id, name: l.name, name_am: l.nameAm, members: inLevel.get(l.id) ?? 0, passed: outcome(l.id, "PASSED"), repeat: outcome(l.id, "REPEAT") })),
    attendance: { lessons_taught: lessons, ...attendanceSummary(statuses) },
    followup: { open: count(cases, "OPEN"), returned: count(cases, "RETURNED"), inactive: count(cases, "INACTIVE"), left: count(cases, "LEFT") },
    events: { published: events, attendances: came },
    hymns,
    library,
    contributions: {
      eth_year: Number.isInteger(ethYear) ? ethYear : null,
      months: money.map((m) => ({ month: m.ethMonth, paid: m._count._all, total: Number((m._sum.amount ?? 0).toString()) })).sort((a, b) => a.month - b.month),
      total: Math.round(money.reduce((sum, m) => sum + Number((m._sum.amount ?? 0).toString()), 0) * 100) / 100,
    },
  });
}
