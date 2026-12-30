// Tests for the attendance rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { attendanceProblem, attendanceSummary, checkEntries, countByStatus } from "./attendance.ts";

const today = new Date("2026-12-30T00:00:00Z");
const day = (d: string) => new Date(d + "T00:00:00Z");

test("attendance is never taken before the day, and not for a lesson that did not take place", () => {
  assert.ok(attendanceProblem({ date: day("2026-12-31"), status: "PLANNED" }, today));
  assert.equal(attendanceProblem({ date: day("2026-12-30"), status: "PLANNED" }, today), null);
  assert.equal(attendanceProblem({ date: day("2026-12-01"), status: "TAUGHT" }, today), null);
  assert.ok(attendanceProblem({ date: day("2026-12-01"), status: "SKIPPED" }, today));
});

test("a good list is accepted and notes are tidied", () => {
  const ok = checkEntries([{ user: 1, status: "PRESENT" }, { user: 2, status: "ABSENT", note: "  sick " }, { user: 3, status: "LATE", note: "" }], new Set([1, 2, 3]));
  assert.ok("entries" in ok);
  assert.deepEqual(ok.entries, [
    { userId: 1, status: "PRESENT", note: null },
    { userId: 2, status: "ABSENT", note: "sick" },
    { userId: 3, status: "LATE", note: null },
  ]);
});

test("a list with a stranger, a repeat or a bad status is refused as a whole", () => {
  const allowed = new Set([1, 2]);
  assert.ok("error" in checkEntries([{ user: 1, status: "PRESENT" }, { user: 9, status: "PRESENT" }], allowed));
  assert.ok("error" in checkEntries([{ user: 1, status: "PRESENT" }, { user: 1, status: "LATE" }], allowed));
  assert.ok("error" in checkEntries([{ user: 1, status: "HERE" }], allowed));
  assert.ok("error" in checkEntries([{ user: 1, status: "PRESENT", note: "x".repeat(201) }], allowed));
  assert.ok("error" in checkEntries([], allowed));
  assert.ok("error" in checkEntries("everyone", allowed));
});

test("the summary counts each kind", () => {
  assert.deepEqual(countByStatus(["PRESENT", "PRESENT", "LATE", "ABSENT", "EXCUSED", "PRESENT"]), { present: 3, late: 1, excused: 1, absent: 1 });
  assert.deepEqual(countByStatus([]), { present: 0, late: 0, excused: 0, absent: 0 });
});

test("the rate counts present and late as came; nothing yet gives no rate", () => {
  assert.deepEqual(attendanceSummary(["PRESENT", "PRESENT", "LATE", "ABSENT"]), { present: 2, late: 1, excused: 0, absent: 1, total: 4, rate: 75 });
  assert.equal(attendanceSummary(["EXCUSED", "ABSENT", "ABSENT"]).rate, 0);
  assert.equal(attendanceSummary(["PRESENT"]).rate, 100);
  assert.equal(attendanceSummary([]).rate, null);
});
