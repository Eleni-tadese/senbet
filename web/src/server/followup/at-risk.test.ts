// Tests for the at-risk rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { absencesInARow, readThreshold, riskOf } from "./at-risk.ts";

test("absences are counted back from the newest lesson until the member came", () => {
  assert.equal(absencesInARow(["ABSENT", "ABSENT", "ABSENT", "PRESENT", "ABSENT"]), 3);
  assert.equal(absencesInARow(["PRESENT", "ABSENT", "ABSENT"]), 0);
  assert.equal(absencesInARow(["LATE", "ABSENT"]), 0); // late is still coming
  assert.equal(absencesInARow([]), 0);
});

test("an excused absence is not counted and does not end the run", () => {
  assert.equal(absencesInARow(["ABSENT", "EXCUSED", "ABSENT", "PRESENT"]), 2);
  assert.equal(absencesInARow(["EXCUSED", "EXCUSED"]), 0);
});

test("the wanted number stays between 2 and 10; 3 when nothing is said", () => {
  assert.equal(readThreshold(null), 3);
  assert.equal(readThreshold("abc"), 3);
  assert.equal(readThreshold("1"), 2);
  assert.equal(readThreshold("4"), 4);
  assert.equal(readThreshold("99"), 10);
});

test("a member's line gives the count, when they last came and the newest marks", () => {
  const day = (d: string) => new Date(d + "T00:00:00Z");
  const marks = [
    { status: "ABSENT", date: day("2026-12-27") },
    { status: "ABSENT", date: day("2026-12-20") },
    { status: "ABSENT", date: day("2026-12-13") },
    { status: "LATE", date: day("2026-12-06") },
  ];
  assert.deepEqual(riskOf(marks, 3), {
    absences: 3,
    last_came: "2026-12-06",
    recent: [
      { date: "2026-12-27", status: "ABSENT" }, { date: "2026-12-20", status: "ABSENT" },
      { date: "2026-12-13", status: "ABSENT" }, { date: "2026-12-06", status: "LATE" },
    ],
  });
  assert.equal(riskOf(marks, 4), null);
  assert.equal(riskOf(marks.slice(0, 3), 3)!.last_came, null);
});
