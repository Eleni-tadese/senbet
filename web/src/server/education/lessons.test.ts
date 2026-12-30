// Tests for the lesson rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkLesson, mayTeach, maySeeLevel, readDay, todayInEthiopia } from "./lessons.ts";

const today = new Date("2026-12-30T00:00:00Z");
const check = (sent: Record<string, unknown>, existing: Parameters<typeof checkLesson>[1] = null) => checkLesson(sent, existing, today);
const good = { level: 3, date: "2026-12-27", topic: "The creation" };

test("a new lesson needs a level, a day and a topic", () => {
  const ok = check({ ...good, topic: "  The   creation " });
  assert.ok("changes" in ok);
  assert.equal(ok.changes.topic, "The creation");
  assert.equal(ok.changes.levelId, 3);
  const empty = check({});
  assert.ok("errors" in empty);
  assert.deepEqual(Object.keys(empty.errors).sort(), ["date", "level", "topic"]);
});

test("the day must be a real day and the time a real time", () => {
  assert.equal(readDay("2026-02-30"), null);
  assert.equal(readDay("30/12/2026"), null);
  assert.ok("errors" in check({ ...good, date: "2026-13-01" }));
  assert.ok("errors" in check({ ...good, start_time: "25:00" }));
  assert.ok("errors" in check({ ...good, start_time: "8:30" }));
  const ok = check({ ...good, start_time: "08:30", subject: "", teacher: null, note: "" });
  assert.ok("changes" in ok);
  assert.deepEqual([ok.changes.startTime, ok.changes.subjectId, ok.changes.teacherId, ok.changes.note], ["08:30", null, null, null]);
});

test("a lesson cannot be marked as taught before its day", () => {
  assert.ok("errors" in check({ ...good, date: "2026-12-31", status: "TAUGHT" }));
  assert.ok("changes" in check({ ...good, date: "2026-12-30", status: "TAUGHT" })); // today is fine
  assert.ok("changes" in check({ ...good, date: "2026-12-31", status: "PLANNED" }));
  assert.ok("changes" in check({ ...good, date: "2026-12-31", status: "SKIPPED" }));
  // changing an existing lesson: both ways are caught
  const future = { date: new Date("2027-01-03T00:00:00Z"), status: "PLANNED" as const };
  assert.ok("errors" in check({ status: "TAUGHT" }, future));
  const taught = { date: new Date("2026-12-27T00:00:00Z"), status: "TAUGHT" as const };
  assert.ok("errors" in check({ date: "2027-01-10" }, taught));
  assert.ok("changes" in check({ topic: "Corrected topic" }, taught));
});

test("today is counted in Ethiopia, three hours ahead", () => {
  assert.equal(todayInEthiopia(new Date("2026-12-30T20:59:00Z")).toISOString().slice(0, 10), "2026-12-30");
  assert.equal(todayInEthiopia(new Date("2026-12-30T21:00:00Z")).toISOString().slice(0, 10), "2026-12-31");
});

test("a teacher writes lessons only for what they were given; managers for everything", () => {
  const whole = { roles: ["Teacher"], teaches: [{ levelId: 3, subjectId: null }] };
  assert.equal(mayTeach(whole, 3, null), true);
  assert.equal(mayTeach(whole, 3, 8), true);
  assert.equal(mayTeach(whole, 4, null), false);
  const one = { roles: ["Teacher"], teaches: [{ levelId: 3, subjectId: 8 }] };
  assert.equal(mayTeach(one, 3, 8), true);
  assert.equal(mayTeach(one, 3, 9), false);
  assert.equal(mayTeach(one, 3, null), false);
  assert.equal(mayTeach({ roles: ["EducationHead"], teaches: [] }, 9, 2), true);
  assert.equal(mayTeach({ roles: ["Teacher"], teaches: [] }, 3, null), false); // the role alone is not enough
});

test("the lessons of a level are seen by managers, its teachers and its own members", () => {
  assert.equal(maySeeLevel({ roles: [], teaches: [], ownLevelId: 3 }, 3), true);
  assert.equal(maySeeLevel({ roles: [], teaches: [], ownLevelId: 4 }, 3), false);
  assert.equal(maySeeLevel({ roles: ["Teacher"], teaches: [{ levelId: 3, subjectId: 8 }], ownLevelId: null }, 3), true);
  assert.equal(maySeeLevel({ roles: ["SuperAdmin"], teaches: [], ownLevelId: null }, 3), true);
  assert.equal(maySeeLevel({ roles: ["Treasurer"], teaches: [], ownLevelId: null }, 3), false);
});
