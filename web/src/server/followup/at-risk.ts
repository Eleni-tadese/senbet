// Who needs a follow-up: members who missed several lessons in a row.
// No database code here, so the rules can be tested on their own.

/** The roles that do the follow-up of members. Their notes are private to them. */
export const FOLLOWUP_ROLES = ["MemberAffairs", "Chairperson"];

/** How many absences in a row start a follow-up, when nothing else is said (the documentation's starting value). */
export const DEFAULT_ABSENCES_IN_A_ROW = 3;

/**
 * How many lessons in a row a member missed, counted back from the newest lesson.
 * An excused absence is neither counted nor does it end the run: the reason was accepted.
 * A lesson where the member came (present or late) ends the run.
 */
export function absencesInARow(statusesNewestFirst: string[]): number {
  let count = 0;
  for (const status of statusesNewestFirst) {
    if (status === "ABSENT") count += 1;
    else if (status === "EXCUSED") continue;
    else break;
  }
  return count;
}

/** The wanted number of absences from the address (?n=), kept between 2 and 10. */
export function readThreshold(raw: string | null): number {
  const n = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(n)) return DEFAULT_ABSENCES_IN_A_ROW;
  return Math.min(10, Math.max(2, n));
}

type Mark = { status: string; date: Date };

/** One member's line in the list, from their marks (newest first). Null when they are not at risk. */
export function riskOf(marks: Mark[], threshold: number) {
  const absences = absencesInARow(marks.map((m) => m.status));
  if (absences < threshold) return null;
  const came = marks.find((m) => m.status === "PRESENT" || m.status === "LATE");
  const day = (d: Date) => d.toISOString().slice(0, 10);
  return {
    absences,
    last_came: came ? day(came.date) : null, // null = never came in the period looked at
    recent: marks.slice(0, 6).map((m) => ({ date: day(m.date), status: m.status })),
  };
}
