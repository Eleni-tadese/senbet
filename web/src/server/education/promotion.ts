// The rules for the end of the school year: who passes, who repeats, and where a passing member goes.
// No database code here, so the rules can be tested on their own.

/** The roles that decide the year's results. */
export const PROMOTION_ROLES = ["SuperAdmin", "EducationHead"];
export const OUTCOMES = ["PASSED", "REPEAT"] as const;
export type Outcome = (typeof OUTCOMES)[number];

/** What the marks suggest. No marks = no suggestion (null): the education head decides. */
export function proposalFor(percent: number | null, passMark: number): Outcome | null {
  if (percent === null) return null;
  return percent >= passMark ? "PASSED" : "REPEAT";
}

type LevelStep = { id: number; position: number; isActive: boolean };

/** The level after this one: the next level in use, in the order of the list. Null = this is the last level. */
export function nextLevelOf(levels: LevelStep[], currentId: number): number | null {
  const sorted = [...levels].sort((a, b) => a.position - b.position || a.id - b.id);
  const at = sorted.findIndex((l) => l.id === currentId);
  if (at < 0) return null;
  return sorted.slice(at + 1).find((l) => l.isActive)?.id ?? null;
}

export type Decision = { userId: number; outcome: Outcome };

/**
 * Check the decisions that were sent: [{ user, outcome }], each member once.
 * `open` = the members of the level who have no result for this year yet.
 */
export function checkDecisions(sent: unknown, open: Set<number>): { decisions: Decision[] } | { error: string } {
  if (!Array.isArray(sent) || sent.length === 0) return { error: "Send the list of members with the decision for each." };
  const decisions: Decision[] = [];
  const seen = new Set<number>();
  for (const item of sent) {
    const row = (item ?? {}) as Record<string, unknown>;
    const userId = Number(row.user);
    if (!Number.isInteger(userId) || !open.has(userId)) return { error: "The list has a person who is not in this grade, or whose year was already decided." };
    if (seen.has(userId)) return { error: "The list has the same person twice." };
    const outcome = typeof row.outcome === "string" ? row.outcome.trim().toUpperCase() : "";
    if (!(OUTCOMES as readonly string[]).includes(outcome)) return { error: "Each person needs PASSED or REPEAT." };
    seen.add(userId);
    decisions.push({ userId, outcome: outcome as Outcome });
  }
  return { decisions };
}

/**
 * Where a member must be for a wrong decision to be corrected, and where they go.
 * PASSED -> REPEAT: the member must still be in the level they moved to, and goes back.
 * REPEAT -> PASSED: the member must still be in the old level, and moves up.
 * Null = nothing to move (the last level has no next one).
 */
export function correctionMove(was: Outcome, levelId: number, nextLevelId: number | null, nextOfLevel: number | null): { mustBeIn: number; goesTo: number | null; newNext: number | null } {
  if (was === "PASSED") return { mustBeIn: nextLevelId ?? levelId, goesTo: nextLevelId ? levelId : null, newNext: null };
  return { mustBeIn: levelId, goesTo: nextOfLevel, newNext: nextOfLevel };
}
