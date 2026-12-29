// Tests for the teaching rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTeaching, teachingJson } from "./teaching.ts";

test("a level and a teacher are needed; the subject and the year are optional", () => {
  assert.deepEqual(checkTeaching({ level: 3, teacher: 9 }), { teaching: { levelId: 3, subjectId: null, teacherId: 9, yearId: null } });
  assert.deepEqual(checkTeaching({ level: "3", teacher: "9", subject: 5, year: 2 }), { teaching: { levelId: 3, subjectId: 5, teacherId: 9, yearId: 2 } });
  assert.deepEqual(checkTeaching({ level: 3, teacher: 9, subject: "", year: null }), { teaching: { levelId: 3, subjectId: null, teacherId: 9, yearId: null } });
  const empty = checkTeaching({});
  assert.ok("errors" in empty);
  assert.deepEqual(Object.keys(empty.errors).sort(), ["level", "teacher"]);
});

test("values that are not real numbers are refused", () => {
  const bad = checkTeaching({ level: "Grade 1", teacher: -4, subject: "Geez", year: 1.5 });
  assert.ok("errors" in bad);
  assert.deepEqual(Object.keys(bad.errors).sort(), ["level", "subject", "teacher", "year"]);
});

test("an assignment is sent with names only", () => {
  const level = { id: 3, name: "Grade 1", nameAm: "1ኛ ክፍል" };
  const teacher = { id: 9, firstName: "Sara", middleName: "", lastName: "Bekele", username: "sara@x", email: "sara@x" };
  const sent = teachingJson({ id: 1, yearId: 2, level, subject: null, teacher });
  assert.deepEqual(sent, { id: 1, year: 2, level: { id: 3, name: "Grade 1", name_am: "1ኛ ክፍል" }, subject: null, teacher: { id: 9, full_name: "Sara Bekele" } });
  assert.ok(!JSON.stringify(sent).includes("sara@x"));
});
