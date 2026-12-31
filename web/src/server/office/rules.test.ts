// Tests for the announcement and contribution rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { announcementState, checkAnnouncement, checkContribution } from "./rules.ts";

const now = new Date("2026-12-31T09:00:00Z");

test("an announcement needs a title and a text; it is for members and starts now unless said otherwise", () => {
  const bad = checkAnnouncement({}, null, now);
  assert.ok("errors" in bad && bad.errors.title && bad.errors.body);
  const ok = checkAnnouncement({ title: "Timket", body: "We meet at 6." }, null, now);
  assert.ok("announcement" in ok);
  assert.deepEqual(ok.announcement, { title: "Timket", body: "We meet at 6.", audience: "MEMBERS", levelId: null, publishAt: now, endsAt: null });
});

test("a public announcement cannot be for one grade; the end must be after the start", () => {
  const r = checkAnnouncement({ title: "x", body: "y", audience: "public", level: 3 }, null, now);
  assert.ok("errors" in r && r.errors.level);
  const end = checkAnnouncement({ title: "x", body: "y", ends_at: "2026-12-30T00:00:00Z" }, null, now);
  assert.ok("errors" in end && end.errors.ends_at);
  const grade = checkAnnouncement({ title: "x", body: "y", level: 3 }, null, now);
  assert.ok("announcement" in grade && grade.announcement.levelId === 3);
});

test("an announcement is scheduled, shown or ended by its dates", () => {
  assert.equal(announcementState({ publishAt: new Date("2027-01-05T00:00:00Z"), endsAt: null }, now), "SCHEDULED");
  assert.equal(announcementState({ publishAt: new Date("2026-12-01T00:00:00Z"), endsAt: null }, now), "SHOWN");
  assert.equal(announcementState({ publishAt: new Date("2026-12-01T00:00:00Z"), endsAt: new Date("2026-12-31T09:00:00Z") }, now), "ENDED");
});

test("a contribution needs a member, an Ethiopian month, and an amount above 0", () => {
  const today = new Date("2026-12-31T00:00:00Z");
  const bad = checkContribution({}, today);
  assert.ok("errors" in bad && bad.errors.user && bad.errors.year && bad.errors.month && bad.errors.amount);
  assert.ok("errors" in checkContribution({ user: 1, year: 2019, month: 14, amount: 20 }, today));
  assert.ok("errors" in checkContribution({ user: 1, year: 2019, month: 4, amount: 0 }, today));
  assert.ok("errors" in checkContribution({ user: 1, year: 2019, month: 4, amount: 20, paid_on: "2027-01-01" }, today)); // not yet
  const ok = checkContribution({ user: 1, year: 2019, month: 13, amount: "20.555", receipt_no: " R-17 " }, today);
  assert.ok("contribution" in ok);
  assert.deepEqual(ok.contribution, { userId: 1, ethYear: 2019, ethMonth: 13, amount: 20.56, receiptNo: "R-17", paidOn: today, note: null });
});
