// The rules for announcements and for monthly contributions. No database code here.

export const ANNOUNCEMENT_ROLES = ["SuperAdmin", "Chairperson", "Secretary", "CommunicationOfficer"];
/** Who writes down contributions, and who may read the whole book. */
export const TREASURY_WRITERS = ["SuperAdmin", "Treasurer"];
export const TREASURY_READERS = ["SuperAdmin", "Treasurer", "Auditor", "Chairperson"];

const words = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const empty = (v: unknown) => v === null || v === undefined || v === "";
const moment = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v) : null);

export type AnnouncementFields = { title: string; body: string; audience: "PUBLIC" | "MEMBERS"; levelId: number | null; publishAt: Date; endsAt: Date | null };

/** Check what was sent for a new announcement or a change. Only the fields that were sent change. */
export function checkAnnouncement(sent: Record<string, unknown>, existing: AnnouncementFields | null, now: Date = new Date()): { announcement: AnnouncementFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  let title = existing?.title ?? "";
  if ("title" in sent || !existing) {
    title = words(sent.title);
    if (!title) errors.title = ["Give the announcement a title."];
    else if (title.length > 200) errors.title = ["The title is too long (200 characters at most)."];
  }
  let body = existing?.body ?? "";
  if ("body" in sent || !existing) {
    body = words(sent.body);
    if (!body) errors.body = ["Write the announcement."];
    else if (body.length > 10000) errors.body = ["The announcement is too long."];
  }
  let audience = existing?.audience ?? "MEMBERS";
  if ("audience" in sent && !empty(sent.audience)) {
    const a = words(sent.audience).toUpperCase();
    if (a === "PUBLIC" || a === "MEMBERS") audience = a;
    else errors.audience = ["Choose public or members only."];
  }
  let levelId = existing?.levelId ?? null;
  if ("level" in sent) {
    if (empty(sent.level)) levelId = null;
    else if (Number.isInteger(Number(sent.level)) && Number(sent.level) > 0) levelId = Number(sent.level);
    else errors.level = ["Choose a grade from the list, or leave it empty."];
  }
  let publishAt = existing?.publishAt ?? now;
  if ("publish_at" in sent && !empty(sent.publish_at)) {
    const m = moment(sent.publish_at);
    if (m) publishAt = m;
    else errors.publish_at = ["Enter a real date."];
  }
  let endsAt = existing?.endsAt ?? null;
  if ("ends_at" in sent) {
    if (empty(sent.ends_at)) endsAt = null;
    else if (moment(sent.ends_at)) endsAt = moment(sent.ends_at);
    else errors.ends_at = ["Enter a real date, or leave it empty."];
  }
  if (Object.keys(errors).length) return { errors };
  // a public notice is for everyone: it cannot be for one grade
  if (audience === "PUBLIC" && levelId) return { errors: { level: ["A public announcement is for everyone. Choose members only to send it to one grade."] } };
  if (endsAt && endsAt.getTime() <= publishAt.getTime()) return { errors: { ends_at: ["The end must be after the start."] } };
  return { announcement: { title, body, audience, levelId, publishAt, endsAt } };
}

/** Where an announcement stands now. */
export function announcementState(a: { publishAt: Date; endsAt: Date | null }, now: Date = new Date()): "SCHEDULED" | "SHOWN" | "ENDED" {
  if (a.publishAt.getTime() > now.getTime()) return "SCHEDULED";
  return a.endsAt && a.endsAt.getTime() <= now.getTime() ? "ENDED" : "SHOWN";
}

export type ContributionFields = { userId: number; ethYear: number; ethMonth: number; amount: number; receiptNo: string | null; paidOn: Date; note: string | null };

/** Check one contribution before it is written down. `today` = today's date at midnight (UTC). */
export function checkContribution(sent: Record<string, unknown>, today: Date): { contribution: ContributionFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  const userId = Number(sent.user);
  if (!Number.isInteger(userId) || userId <= 0) errors.user = ["Say which member."];
  const ethYear = Number(sent.year);
  if (!Number.isInteger(ethYear) || ethYear < 2000 || ethYear > 2100) errors.year = ["Enter the year in the Ethiopian calendar."];
  const ethMonth = Number(sent.month);
  if (!Number.isInteger(ethMonth) || ethMonth < 1 || ethMonth > 13) errors.month = ["Choose the month."];
  const amount = typeof sent.amount === "number" ? sent.amount : typeof sent.amount === "string" && sent.amount.trim() !== "" ? Number(sent.amount) : Number.NaN;
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) errors.amount = ["Enter the amount, a number above 0."];
  const receiptNo = words(sent.receipt_no);
  if (receiptNo.length > 50) errors.receipt_no = ["The receipt number is too long (50 characters at most)."];
  const note = words(sent.note);
  if (note.length > 200) errors.note = ["A note can have at most 200 characters."];
  let paidOn = today;
  if (!empty(sent.paid_on)) {
    const raw = words(sent.paid_on);
    const day = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + "T00:00:00Z") : null;
    if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== raw) errors.paid_on = ["Enter a real date."];
    else if (day.getTime() > today.getTime()) errors.paid_on = ["This day has not come yet."];
    else paidOn = day;
  }
  if (Object.keys(errors).length) return { errors };
  return { contribution: { userId, ethYear, ethMonth, amount: Math.round(amount * 100) / 100, receiptNo: receiptNo || null, paidOn, note: note || null } };
}
