// The rules for tests and marks. No database code here, so the rules can be tested on their own.
import { readDay } from "./lessons.ts";

export const ASSESSMENT_KINDS = ["QUIZ", "ASSIGNMENT", "ORAL", "EXAM", "DIOCESE_EXAM", "NATIONAL_EXAM"] as const;
export type AssessmentKindName = (typeof ASSESSMENT_KINDS)[number];

/** The pass mark in percent, when nothing else is said (the documentation's starting value; the committee decides). */
export const DEFAULT_PASS_MARK = 60;

export type AssessmentFields = { levelId: number; subjectId: number | null; kind: AssessmentKindName; title: string; date: Date; maxScore: number };
const whole = (value: unknown) => (Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : null);
const empty = (value: unknown) => value === null || value === undefined || value === "";

/**
 * Check what was sent for a new test or a change. Only the fields that were sent change.
 * The level of a test is not changed afterwards. `highestGiven` = the highest score already written down for it.
 */
export function checkAssessment(sent: Record<string, unknown>, existing: AssessmentFields | null, highestGiven = 0): { assessment: AssessmentFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  let levelId = existing?.levelId ?? 0;
  if (!existing) {
    levelId = whole(sent.level) ?? 0;
    if (!levelId) errors.level = ["Choose a level."];
  }
  let subjectId = existing?.subjectId ?? null;
  if ("subject" in sent) {
    if (empty(sent.subject)) subjectId = null;
    else if (whole(sent.subject)) subjectId = whole(sent.subject);
    else errors.subject = ["Choose a subject from the list, or leave it empty."];
  }
  let kind = existing?.kind ?? "QUIZ";
  if ("kind" in sent || !existing) {
    const k = typeof sent.kind === "string" ? sent.kind.trim().toUpperCase() : "";
    if ((ASSESSMENT_KINDS as readonly string[]).includes(k)) kind = k as AssessmentKindName;
    else errors.kind = ["Choose the kind of test from the list."];
  }
  let title = existing?.title ?? "";
  if ("title" in sent || !existing) {
    title = typeof sent.title === "string" ? sent.title.trim() : "";
    if (!title) errors.title = ["Give the test a name."];
    else if (title.length > 200) errors.title = ["The name is too long (200 characters at most)."];
  }
  let date = existing?.date ?? new Date(0);
  if ("date" in sent || !existing) {
    const day = readDay(sent.date);
    if (day) date = day;
    else errors.date = ["Choose the day of the test."];
  }
  let maxScore = existing?.maxScore ?? 0;
  if ("max_score" in sent || !existing) {
    const max = whole(sent.max_score);
    if (!max || max > 1000) errors.max_score = ["Enter the highest score, a whole number from 1 to 1000."];
    else if (max < highestGiven) errors.max_score = [`A score of ${highestGiven} is already written down. The highest score cannot be lower.`];
    else maxScore = max;
  }
  if (Object.keys(errors).length) return { errors };
  return { assessment: { levelId, subjectId, kind, title, date, maxScore } };
}

/** Why marks cannot be written for this test, or null when they can: not before its day, for anyone. */
export function marksProblem(assessment: { date: Date }, today: Date): string | null {
  return assessment.date.getTime() > today.getTime() ? "Marks cannot be written before the day of the test." : null;
}

export type ScoreEntry = { userId: number; score: number; note: string | null };

/** Check the list that was sent: [{ user, score, note? }], each member once, each score from 0 to the highest score. */
export function checkScores(sent: unknown, allowed: Set<number>, maxScore: number): { entries: ScoreEntry[] } | { error: string } {
  if (!Array.isArray(sent) || sent.length === 0) return { error: "Send the list of members with their scores." };
  const entries: ScoreEntry[] = [];
  const seen = new Set<number>();
  for (const item of sent) {
    const row = (item ?? {}) as Record<string, unknown>;
    const userId = Number(row.user);
    if (!Number.isInteger(userId) || !allowed.has(userId)) return { error: "The list has a person who is not in this grade." };
    if (seen.has(userId)) return { error: "The list has the same person twice." };
    const score = typeof row.score === "number" ? row.score : typeof row.score === "string" && row.score.trim() !== "" ? Number(row.score) : Number.NaN;
    if (!Number.isFinite(score) || score < 0 || score > maxScore) return { error: `Each score must be a number from 0 to ${maxScore}.` };
    const note = String(row.note ?? "").trim();
    if (note.length > 200) return { error: "A note can have at most 200 characters." };
    seen.add(userId);
    entries.push({ userId, score: Math.round(score * 100) / 100, note: note || null });
  }
  return { entries };
}

/** Scores as one percent: all points got out of all points possible. No marks yet = null, not 0%. */
export function percentOf(marks: { score: number; maxScore: number }[]): number | null {
  const possible = marks.reduce((sum, m) => sum + m.maxScore, 0);
  if (possible === 0) return null;
  return Math.round((marks.reduce((sum, m) => sum + m.score, 0) / possible) * 1000) / 10;
}

/** The pass mark from the address (?pass=), kept between 1 and 100. */
export function readPassMark(raw: string | null): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? Math.min(100, Math.max(1, n)) : DEFAULT_PASS_MARK;
}
