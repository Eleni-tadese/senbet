import { requireUser } from "@server/auth/guard";
import { db } from "@server/db";
import { syncTeacherRole, TEACHING_WITH_NAMES } from "@server/education/teacher-role";
import { checkTeaching, TEACHING_MANAGERS, teachingJson } from "@server/education/teaching";
import { detail, fieldErrors, json, readBody } from "@server/http";

/** The school year to work in: the one named, or the current one. */
async function yearFor(id: number | null) {
  return id ? db.academicYear.findUnique({ where: { id } }) : db.academicYear.findFirst({ where: { isCurrent: true } });
}

// GET /api/admin-console/teaching/?year=<id>  : who teaches what in a school year (the current one by default).
export async function GET(request: Request) {
  const gate = await requireUser(request, ...TEACHING_MANAGERS);
  if ("response" in gate) return gate.response;
  const wanted = Number.parseInt(new URL(request.url).searchParams.get("year") ?? "", 10);
  const year = await yearFor(Number.isFinite(wanted) ? wanted : null);
  if (!year) return json([]);
  const rows = await db.teachingAssignment.findMany({
    where: { yearId: year.id },
    include: TEACHING_WITH_NAMES,
    orderBy: [{ level: { position: "asc" } }, { subject: { position: "asc" } }, { teacher: { firstName: "asc" } }],
  });
  return json(rows.map(teachingJson));
}

// POST /api/admin-console/teaching/  { level, teacher, subject?, year? }  : give a teacher a level (and maybe a subject).
export async function POST(request: Request) {
  const gate = await requireUser(request, ...TEACHING_MANAGERS);
  if ("response" in gate) return gate.response;
  const checked = checkTeaching(await readBody(request));
  if ("errors" in checked) return fieldErrors(checked.errors);
  const { levelId, subjectId, teacherId, yearId } = checked.teaching;

  const year = await yearFor(yearId);
  if (!year) return yearId ? fieldErrors({ year: ["Choose a school year from the list."] }) : detail("There is no current school year. Add one first.", 400);
  const level = await db.level.findFirst({ where: { id: levelId, isActive: true } });
  if (!level) return fieldErrors({ level: ["Choose a level that is in use."] });
  if (!(await db.user.findFirst({ where: { id: teacherId, isActive: true } }))) return fieldErrors({ teacher: ["Choose an active person."] });
  if (subjectId) {
    const taught = await db.levelSubject.findUnique({ where: { levelId_subjectId: { levelId, subjectId } }, include: { subject: true } });
    if (!taught || !taught.subject.isActive) return fieldErrors({ subject: ["This subject is not taught in this level."] });
  }
  if (await db.teachingAssignment.findFirst({ where: { yearId: year.id, levelId, subjectId, teacherId } })) {
    return fieldErrors({ teacher: ["This person already has this assignment."] });
  }

  const made = await db.$transaction(async (tx) => {
    const created = await tx.teachingAssignment.create({ data: { yearId: year.id, levelId, subjectId, teacherId }, include: TEACHING_WITH_NAMES });
    await syncTeacherRole(tx, [teacherId]);
    return created;
  });
  return json(teachingJson(made), 201);
}
