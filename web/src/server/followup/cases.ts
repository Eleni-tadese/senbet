// The rules for a follow-up case. No database code here, so the rules can be tested on their own.
import { todayInEthiopia } from "../education/lessons.ts";

/** How a case can end. */
export const CASE_OUTCOMES = ["RETURNED", "INACTIVE", "LEFT"] as const;
export type CaseOutcome = (typeof CASE_OUTCOMES)[number];

export const CASE_REASONS = ["SCHOOL", "WORK", "MOVED", "FAMILY", "HEALTH", "MONEY", "SPIRITUAL", "OTHER", "UNKNOWN"] as const;
export type CaseReason = (typeof CASE_REASONS)[number];

export const ACTION_KINDS = ["CALL", "HOME_VISIT", "CHURCH_TALK", "COUNSELLING", "FAMILY_TALK", "REFERRAL"] as const;
export type ActionKind = (typeof ACTION_KINDS)[number];

export type MemberStatusName = "LEARNER" | "MEMBER" | "AT_RISK" | "INACTIVE" | "LEFT";

/** A member is not called inactive before this many tries were written down (the documentation's starting value). */
export const TRIES_BEFORE_INACTIVE = 3;

const pick = <T extends string>(list: readonly T[], raw: unknown): T | null =>
  typeof raw === "string" && (list as readonly string[]).includes(raw.trim().toUpperCase()) ? (raw.trim().toUpperCase() as T) : null;

export const readReason = (raw: unknown) => pick(CASE_REASONS, raw);
export const readOutcome = (raw: unknown) => pick(CASE_OUTCOMES, raw);

export type NewAction = { kind: ActionKind; date: Date; reached: boolean; note: string | null };

/** Check one try (a call, a visit…) before it is written down. */
export function checkAction(sent: Record<string, unknown>, today: Date = todayInEthiopia()): { action: NewAction } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  const kind = pick(ACTION_KINDS, sent.kind);
  if (!kind) errors.kind = ["Choose what was done (a call, a visit…)."];

  // the day it was done; today when nothing is sent. A try that has not happened yet cannot be written down.
  let date = today;
  if (sent.date !== undefined && sent.date !== null && sent.date !== "") {
    const raw = typeof sent.date === "string" ? sent.date.trim() : "";
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + "T00:00:00Z") : null;
    if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) errors.date = ["Enter a real date."];
    else if (parsed.getTime() > today.getTime()) errors.date = ["This day has not come yet."];
    else date = parsed;
  }

  const note = typeof sent.note === "string" ? sent.note.trim() : "";
  if (note.length > 2000) errors.note = ["The note is too long (2000 characters at most)."];

  if (Object.keys(errors).length) return { errors };
  return { action: { kind: kind!, date, reached: sent.reached === true || sent.reached === "true", note: note || null } };
}

/** Why the case cannot be closed this way, or null when it can. `tries` = how many tries were written down. */
export function closeProblem(outcome: CaseOutcome, tries: number): string | null {
  if (outcome === "INACTIVE" && tries < TRIES_BEFORE_INACTIVE) {
    return `Write down at least ${TRIES_BEFORE_INACTIVE} tries before a member is called inactive (${tries} so far).`;
  }
  return null;
}

/** The member's status after the case is closed. A member who returns gets back the status they had. */
export function statusAfterClose(outcome: CaseOutcome, before: MemberStatusName): MemberStatusName {
  if (outcome === "INACTIVE") return "INACTIVE";
  if (outcome === "LEFT") return "LEFT";
  return before === "LEARNER" ? "LEARNER" : "MEMBER";
}
