// The rules for taking attendance at a lesson. No database code here, so the rules can be tested on their own.

export const ATTENDANCE_STATUSES = ["PRESENT", "LATE", "EXCUSED", "ABSENT"] as const;
export type AttendanceStatusName = (typeof ATTENDANCE_STATUSES)[number];
export type Entry = { userId: number; status: AttendanceStatusName; note: string | null };

/**
 * Why attendance cannot be taken for this lesson, or null when it can.
 * Nobody, not even an administrator, takes attendance for something that has not started.
 */
export function attendanceProblem(lesson: { date: Date; status: string }, today: Date): string | null {
  if (lesson.date.getTime() > today.getTime()) return "Attendance cannot be taken before the day of the lesson.";
  if (lesson.status === "SKIPPED") return "This lesson did not take place, so it has no attendance.";
  return null;
}

/**
 * Check the list that was sent: one entry per member, each with a status.
 * `allowed` holds the ids of the members who belong to the lesson's list.
 */
export function checkEntries(sent: unknown, allowed: Set<number>): { entries: Entry[] } | { error: string } {
  if (!Array.isArray(sent) || sent.length === 0) return { error: "Send the list of members with their attendance." };
  const entries: Entry[] = [];
  const seen = new Set<number>();
  for (const item of sent) {
    const row = (item ?? {}) as Record<string, unknown>;
    const userId = Number(row.user);
    if (!Number.isInteger(userId) || !allowed.has(userId)) return { error: "The list has a person who is not in this grade." };
    if (seen.has(userId)) return { error: "The list has the same person twice." };
    if (!ATTENDANCE_STATUSES.includes(row.status as AttendanceStatusName)) return { error: `Each person needs one of: ${ATTENDANCE_STATUSES.join(", ")}.` };
    const note = String(row.note ?? "").trim();
    if (note.length > 200) return { error: "A note can have at most 200 characters." };
    seen.add(userId);
    entries.push({ userId, status: row.status as AttendanceStatusName, note: note || null });
  }
  return { entries };
}

/** How many of each kind, for a summary line. */
export function countByStatus(statuses: string[]) {
  const counts = { present: 0, late: 0, excused: 0, absent: 0 };
  for (const s of statuses) {
    if (s === "PRESENT") counts.present += 1;
    else if (s === "LATE") counts.late += 1;
    else if (s === "EXCUSED") counts.excused += 1;
    else if (s === "ABSENT") counts.absent += 1;
  }
  return counts;
}

/**
 * A member's attendance in one line: how many of each, and the rate.
 * Present and late both count as "came"; excused and absent do not. No lessons yet = no rate (null), not 0%.
 */
export function attendanceSummary(statuses: string[]) {
  const counts = countByStatus(statuses);
  const total = counts.present + counts.late + counts.excused + counts.absent;
  return { ...counts, total, rate: total === 0 ? null : Math.round(((counts.present + counts.late) / total) * 100) };
}
