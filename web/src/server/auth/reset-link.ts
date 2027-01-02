import { createHmac, timingSafeEqual } from "node:crypto";

// The link in a "forgot password" email carries two things: who (uid) and a signed token.
// Nothing is stored for it. The token is a signature made with AUTH_SECRET over:
//   the person, the time the link ends, and the person's CURRENT stored password hash.
// So it cannot be made or changed by anybody else, it ends by itself after RESET_MINUTES,
// and it works only once: after the password changes, the old signature no longer matches.
export const RESET_MINUTES = 30;
/** One email per account in this many minutes, so nobody can fill another person's inbox. */
export const RESET_MAIL_GAP_MINUTES = 2;

function signature(userId: number, endsAt: number, passwordHash: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET is missing or shorter than 32 characters (see web/README.md).");
  return createHmac("sha256", secret).update(`password-reset|${userId}|${endsAt}|${passwordHash}`).digest("base64url");
}

/** The person's id in the form that goes into the link. */
export function makeUid(userId: number): string {
  return Buffer.from(String(userId)).toString("base64url");
}

/** The person's id from the link, or null when it is not one. */
export function readUid(uid: string): number | null {
  if (!/^[A-Za-z0-9_-]{1,24}$/.test(uid)) return null;
  const text = Buffer.from(uid, "base64url").toString("utf8");
  return /^[1-9]\d{0,9}$/.test(text) ? Number(text) : null;
}

export function makeResetToken(userId: number, passwordHash: string, now = Date.now()): string {
  const endsAt = now + RESET_MINUTES * 60_000;
  return `${endsAt.toString(36)}-${signature(userId, endsAt, passwordHash)}`;
}

/** Is this token the right one for this person, and still in time? */
export function resetTokenIsGood(token: string, userId: number, passwordHash: string, now = Date.now()): boolean {
  const dash = token.indexOf("-");
  if (dash < 1) return false;
  const endsAt = Number.parseInt(token.slice(0, dash), 36);
  if (!Number.isFinite(endsAt) || endsAt < now || endsAt > now + RESET_MINUTES * 60_000) return false;
  const given = Buffer.from(token.slice(dash + 1));
  const expected = Buffer.from(signature(userId, endsAt, passwordHash));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** May a new reset email go to this account now? (lastSent = when the last one went) */
export function mayMailAgain(lastSent: Date | null, now = Date.now()): boolean {
  return !lastSent || now - lastSent.getTime() >= RESET_MAIL_GAP_MINUTES * 60_000;
}
