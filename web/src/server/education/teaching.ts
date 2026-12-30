// The rules for giving a teacher a level (and maybe a subject) for a school year.
// No database code here, so the rules can be tested on their own.

/** The roles that may decide who teaches what. */
export const TEACHING_MANAGERS = ["SuperAdmin", "EducationHead"];
/** The role of a person who may teach. Given by the administrator, or by itself with the first assignment. */
export const TEACHER = "Teacher";

export type NewTeaching = { levelId: number; subjectId: number | null; teacherId: number; yearId: number | null };

const whole = (value: unknown) => (Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : null);

/** Check what was sent for a new assignment: a level, a teacher, and optionally a subject and a year. */
export function checkTeaching(sent: Record<string, unknown>): { teaching: NewTeaching } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  const levelId = whole(sent.level);
  const teacherId = whole(sent.teacher);
  const noSubject = sent.subject === null || sent.subject === undefined || sent.subject === "";
  const subjectId = noSubject ? null : whole(sent.subject);
  const noYear = sent.year === null || sent.year === undefined || sent.year === "";
  const yearId = noYear ? null : whole(sent.year);

  if (!levelId) errors.level = ["Choose a level."];
  if (!teacherId) errors.teacher = ["Choose a teacher."];
  if (!noSubject && !subjectId) errors.subject = ["Choose a subject from the list, or leave it empty for the whole level."];
  if (!noYear && !yearId) errors.year = ["Choose a school year from the list."];
  if (Object.keys(errors).length) return { errors };
  return { teaching: { levelId: levelId!, subjectId, teacherId: teacherId!, yearId } };
}

type Named = { id: number; name: string; nameAm: string | null };
type Person = { id: number; firstName: string; middleName: string; lastName: string; username: string };

/** An assignment as the screens receive it. Only the teacher's name is given. */
export function teachingJson(a: { id: number; yearId: number; level: Named; subject: Named | null; teacher: Person }) {
  const brief = (n: Named) => ({ id: n.id, name: n.name, name_am: n.nameAm });
  return {
    id: a.id,
    year: a.yearId,
    level: brief(a.level),
    subject: a.subject ? brief(a.subject) : null, // null = the whole level
    teacher: { id: a.teacher.id, full_name: [a.teacher.firstName, a.teacher.middleName, a.teacher.lastName].filter(Boolean).join(" ") || a.teacher.username },
  };
}
