// The rules for a certificate record. No database code here.
import { readDay } from "./lessons.ts";

export type CertificateFields = { userId: number; title: string; number: string; issuedOn: Date; issuer: string; levelId: number | null; note: string | null };
const words = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Check a certificate before it is written down: whose it is, its title, number, date and issuer. */
export function checkCertificate(sent: Record<string, unknown>, today: Date): { certificate: CertificateFields } | { errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {};
  const userId = Number(sent.user);
  if (!Number.isInteger(userId) || userId <= 0) errors.user = ["Say which member."];
  const title = words(sent.title);
  if (!title) errors.title = ["Say what the certificate is for."];
  else if (title.length > 200) errors.title = ["Too long (200 characters at most)."];
  const number = words(sent.number);
  if (!number) errors.number = ["Enter the certificate's number."];
  else if (number.length > 50) errors.number = ["Too long (50 characters at most)."];
  const issuer = words(sent.issuer);
  if (!issuer) errors.issuer = ["Say who issued it."];
  else if (issuer.length > 200) errors.issuer = ["Too long (200 characters at most)."];
  const issuedOn = readDay(sent.issued_on);
  if (!issuedOn) errors.issued_on = ["Enter the day it was issued."];
  else if (issuedOn.getTime() > today.getTime()) errors.issued_on = ["This day has not come yet."];
  let levelId: number | null = null;
  if (sent.level !== undefined && sent.level !== null && sent.level !== "") {
    if (Number.isInteger(Number(sent.level)) && Number(sent.level) > 0) levelId = Number(sent.level);
    else errors.level = ["Choose a grade from the list, or leave it empty."];
  }
  const note = words(sent.note);
  if (note.length > 200) errors.note = ["A note can have at most 200 characters."];
  if (Object.keys(errors).length) return { errors };
  return { certificate: { userId, title, number, issuedOn: issuedOn!, issuer, levelId, note: note || null } };
}

type Row = { id: number; title: string; number: string; issuedOn: Date; issuer: string; note: string | null; level?: { id: number; name: string; nameAm: string | null } | null };
export const certificateJson = (c: Row) => ({
  id: c.id, title: c.title, number: c.number, issued_on: c.issuedOn.toISOString().slice(0, 10), issuer: c.issuer, note: c.note,
  level: c.level ? { id: c.level.id, name: c.level.name, name_am: c.level.nameAm } : null,
});
