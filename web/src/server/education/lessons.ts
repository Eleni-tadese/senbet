// The rules for a lesson. No database code here, so the rules can be tested on their own.

export const LESSON_STATUSES = ["PLANNED", "TAUGHT", "SKIPPED"] as const;
export type LessonStatusName = (typeof LESSON_STATUSES)[number];

/** The roles that may manage the lessons of every level. */
export const LESSON_MANAGERS = ["SuperAdmin", "EducationHead"];

export type LessonChanges = {
  levelId?: number;
  subjectId?: number | null;
  date?: Date;
  startTime?: string | null;
  topic?: string;
  note?: string | null;
  teacherId?: number | null;
  status?: LessonStatusName;
};

const whole = (value: unknown) => (Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : null);
const empty = (value: unknown) => value === null || value === undefined || value === "";

/** "2026-12-30" as a date at midnight (UTC), or null when it is not a real day. */
export function readDay(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

/** Today's date in Ethiopia (UTC+3), at midnight, so "today" matches the calendar on the wall there. */
export function todayInEthiopia(now: Date = new Date()): Date {
  return new Date(new Date(now.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10) + "T00:00:00Z");
}

/**
 * Check what was sent for a new lesson or a change. Only fields that were sent are looked at.
 * `existing` is the lesson being changed (its date and status are needed for the "not yet" rule).
 */
export function checkLesson(
  sent: Record<string, unknown>,
  existing: { date: Date; status: LessonStatusName } | null,
  today: Date = todayInEthiopia(),
): { changes: LessonChanges } | { errors: Record<string, string[]> } {
  const changes: LessonChanges = {};
  const errors: Record<string, string[]> = {};
  const isNew = !existing;

  if ("level" in sent || isNew) {
    const levelId = whole(sent.level);
    if (levelId) changes.levelId = levelId;
    else errors.level = ["Choose a level."];
  }
  if ("subject" in sent) {
    if (empty(sent.subject)) changes.subjectId = null;
    else if (whole(sent.subject)) changes.subjectId = whole(sent.subject);
    else errors.subject = ["Choose a subject from the list, or leave it empty."];
  }
  if ("date" in sent || isNew) {
    const date = readDay(sent.date);
    if (date) changes.date = date;
    else errors.date = ["Choose the day of the lesson."];
  }
  if ("start_time" in sent) {
    if (empty(sent.start_time)) changes.startTime = null;
    else if (typeof sent.start_time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(sent.start_time)) changes.startTime = sent.start_time;
    else errors.start_time = ["Write the time as hours and minutes, like 08:30."];
  }
  if ("topic" in sent || isNew) {
    const topic = String(sent.topic ?? "").split(/\s+/).filter(Boolean).join(" ");
    if (!topic) errors.topic = ["Write the topic of the lesson."];
    else if (topic.length > 200) errors.topic = ["The topic can have at most 200 characters."];
    else changes.topic = topic;
  }
  if ("note" in sent) {
    const note = String(sent.note ?? "").trim();
    if (note.length > 2000) errors.note = ["The note can have at most 2000 characters."];
    else changes.note = note || null;
  }
  if ("teacher" in sent) {
    if (empty(sent.teacher)) changes.teacherId = null;
    else if (whole(sent.teacher)) changes.teacherId = whole(sent.teacher);
    else errors.teacher = ["Choose a teacher from the list."];
  }
  if ("status" in sent) {
    if (LESSON_STATUSES.includes(sent.status as LessonStatusName)) changes.status = sent.status as LessonStatusName;
    else errors.status = [`Must be one of: ${LESSON_STATUSES.join(", ")}.`];
  }

  // Nothing is recorded as given before its day has come.
  const date = changes.date ?? existing?.date;
  const status = changes.status ?? existing?.status ?? "PLANNED";
  if (date && status === "TAUGHT" && date.getTime() > today.getTime() && !errors.date && !errors.status) {
    errors.status = ["A lesson cannot be marked as taught before its day."];
  }
  return Object.keys(errors).length ? { errors } : { changes };
}

/** What a person teaches in a year: a level, with one subject or the whole level (subjectId null). */
export type Teaches = { levelId: number; subjectId: number | null };

/**
 * May this person write lessons for this level and subject?
 * A manager may always. A teacher may for a level they have as a whole, or for the very subject they were given.
 */
export function mayTeach(person: { roles: string[]; teaches: Teaches[] }, levelId: number, subjectId: number | null): boolean {
  if (person.roles.some((r) => LESSON_MANAGERS.includes(r))) return true;
  return person.teaches.some((t) => t.levelId === levelId && (t.subjectId === null || t.subjectId === subjectId));
}

/** May this person see the lessons of this level? Managers, its teachers, and the members who are in it. */
export function maySeeLevel(person: { roles: string[]; teaches: Teaches[]; ownLevelId: number | null }, levelId: number): boolean {
  if (person.roles.some((r) => LESSON_MANAGERS.includes(r))) return true;
  return person.ownLevelId === levelId || person.teaches.some((t) => t.levelId === levelId);
}

type Named = { id: number; name: string; nameAm: string | null };
type Person = { id: number; firstName: string; middleName: string; lastName: string; username: string };

/** A lesson as the screens receive it. */
export function lessonJson(l: {
  id: number; yearId: number; date: Date; startTime: string | null; topic: string; note: string | null; status: string;
  level: Named; subject: Named | null; teacher: Person | null;
}) {
  const brief = (n: Named) => ({ id: n.id, name: n.name, name_am: n.nameAm });
  return {
    id: l.id,
    year: l.yearId,
    level: brief(l.level),
    subject: l.subject ? brief(l.subject) : null,
    date: l.date.toISOString().slice(0, 10),
    start_time: l.startTime,
    topic: l.topic,
    note: l.note,
    status: l.status,
    teacher: l.teacher ? { id: l.teacher.id, full_name: [l.teacher.firstName, l.teacher.middleName, l.teacher.lastName].filter(Boolean).join(" ") || l.teacher.username } : null,
  };
}
