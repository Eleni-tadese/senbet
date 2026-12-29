// Tests for the subject rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSubject, subjectJson } from "./subjects.ts";

test("a new subject needs a name; spaces are tidied", () => {
  assert.ok("errors" in checkSubject({}, true));
  const ok = checkSubject({ name: "  Church   law ", name_am: " ፍትሐ ነገሥት " }, true);
  assert.ok("changes" in ok);
  assert.deepEqual(ok.changes, { name: "Church law", nameAm: "ፍትሐ ነገሥት" });
});

test("the levels are a list of numbers, without repeats", () => {
  const ok = checkSubject({ levels: [3, 4, 3] }, false);
  assert.ok("changes" in ok);
  assert.deepEqual(ok.changes, { levelIds: [3, 4] });
  assert.deepEqual((checkSubject({ levels: [] }, false) as { changes: object }).changes, { levelIds: [] });
  assert.ok("errors" in checkSubject({ levels: "all" }, false));
  assert.ok("errors" in checkSubject({ levels: [1, "two"] }, false));
});

test("bad values are refused, each with its own message", () => {
  const bad = checkSubject({ name: "", position: -1, is_active: 1 }, false);
  assert.ok("errors" in bad);
  assert.deepEqual(Object.keys(bad.errors).sort(), ["is_active", "name", "position"]);
});

test("a subject is sent with its level ids in order", () => {
  const sent = subjectJson({ id: 1, name: "Ge'ez", nameAm: "ግእዝ", position: 6, isActive: true, levels: [{ levelId: 9 }, { levelId: 3 }] });
  assert.deepEqual(sent, { id: 1, name: "Ge'ez", name_am: "ግእዝ", position: 6, is_active: true, levels: [3, 9] });
});
