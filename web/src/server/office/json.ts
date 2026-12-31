// How announcements and contributions are sent to the screens.
import { announcementState } from "./rules";

type Level = { id: number; name: string; nameAm: string | null };
export const announcementJson = (a: { id: number; title: string; body: string; audience: string; publishAt: Date; endsAt: Date | null; level?: Level | null }, now: Date = new Date()) => ({
  id: a.id, title: a.title, body: a.body, audience: a.audience,
  level: a.level ? { id: a.level.id, name: a.level.name, name_am: a.level.nameAm } : null,
  publish_at: a.publishAt.toISOString(), ends_at: a.endsAt ? a.endsAt.toISOString() : null, state: announcementState(a, now),
});

/** The announcements that are shown now. */
export const shownNow = (now: Date) => ({ publishAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] });

export const contributionJson = (c: { id: number; ethYear: number; ethMonth: number; amount: { toString(): string }; receiptNo: string | null; paidOn: Date; note: string | null; voidedAt: Date | null; voidReason: string | null }) => ({
  id: c.id, year: c.ethYear, month: c.ethMonth, amount: Number(c.amount.toString()), receipt_no: c.receiptNo, paid_on: c.paidOn.toISOString().slice(0, 10), note: c.note,
  voided: c.voidedAt !== null, void_reason: c.voidReason,
});
