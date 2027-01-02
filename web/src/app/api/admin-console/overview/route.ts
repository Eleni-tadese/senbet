import { requireUser, SUPER_ADMIN } from "@server/auth/guard";
import { db } from "@server/db";
import { attendanceSummary } from "@server/education/attendance";
import { json } from "@server/http";

// GET /api/admin-console/overview/  : the numbers on the administrator's first page, and what needs attention.
// Counts only. The follow-up part gives a number, never a name: the cases themselves are private to Member Affairs.
export async function GET(request: Request) {
  const gate = await requireUser(request, SUPER_ADMIN);
  if ("response" in gate) return gate.response;
  const now = new Date();
  const active = { isActive: true, NOT: { profile: { is: { status: "LEFT" as const } } } };
  const year = await db.academicYear.findFirst({ where: { isCurrent: true } });

  const [total, activeAccounts, members, noGrade, atRisk, byRole, levels, teachers, lessons, marks, tests, upcoming, published, drafts, openCases, hymns, library, notices] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { isActive: true } }),
    db.user.count({ where: active }),
    db.user.count({ where: { ...active, OR: [{ profile: { is: { levelId: null } } }, { profile: { is: null } }] } }),
    db.memberProfile.count({ where: { status: "AT_RISK", user: { isActive: true } } }),
    db.userRole.groupBy({ by: ["roleId"], where: { user: { isActive: true } }, _count: { _all: true } }),
    db.level.findMany({ where: { isActive: true }, select: { id: true, _count: { select: { members: true } } } }),
    year ? db.teachingAssignment.findMany({ where: { yearId: year.id }, select: { levelId: true, teacherId: true } }) : Promise.resolve([]),
    year ? db.lesson.count({ where: { yearId: year.id, status: "TAUGHT" } }) : Promise.resolve(0),
    year ? db.lessonAttendance.groupBy({ by: ["status"], where: { lesson: { yearId: year.id } }, _count: { _all: true } }) : Promise.resolve([]),
    year ? db.assessment.count({ where: { yearId: year.id } }) : Promise.resolve(0),
    db.event.count({ where: { status: "PUBLISHED", startsAt: { gte: now } } }),
    db.event.count({ where: { status: "PUBLISHED" } }),
    db.event.count({ where: { status: "DRAFT" } }),
    db.followupCase.count({ where: { status: "OPEN" } }),
    db.hymn.count({ where: { status: "PUBLISHED" } }),
    db.libraryItem.count({ where: { isActive: true } }),
    db.announcement.count({ where: { publishAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] } }),
  ]);
  const roles = await db.role.findMany();
  const nameOf = new Map(roles.map((r) => [r.id, r.name]));
  const taught = new Set(teachers.map((t) => t.levelId));
  // a grade that has members but nobody to teach it this year
  const gradesWithoutTeacher = levels.filter((l) => l._count.members > 0 && !taught.has(l.id)).length;
  const rate = attendanceSummary(marks.flatMap((m) => Array<string>(m._count._all).fill(m.status))).rate;

  return json({
    school_year: year?.year ?? null,
    users: { total, active: activeAccounts, by_role: Object.fromEntries(byRole.map((row) => [nameOf.get(row.roleId) ?? String(row.roleId), row._count._all])) },
    members: { total: members, no_grade: noGrade, at_risk: atRisk },
    education: { grades: levels.length, teachers: new Set(teachers.map((t) => t.teacherId)).size, lessons_taught: lessons, attendance_rate: rate, tests, grades_without_teacher: gradesWithoutTeacher },
    events: { upcoming, published, drafts },
    followup: { open: openCases },
    hymns,
    library,
    announcements: notices,
  });
}
