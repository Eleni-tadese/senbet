// Tests for the level rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkLevel, levelBrief, levelJson } from "./levels.ts";

test("a new level needs a name; spaces are tidied", () => {
  assert.ok("errors" in checkLevel({}, true));
  assert.ok("errors" in checkLevel({ name: "   " }, true));
  const ok = checkLevel({ name: "  Grade   13 ", name_am: " 13ኛ ክፍል " }, true);
  assert.ok("changes" in ok);
  assert.deepEqual(ok.changes, { name: "Grade 13", nameAm: "13ኛ ክፍል" });
});

test("a change touches only what was sent", () => {
  const ok = checkLevel({ is_active: false }, false);
  assert.ok("changes" in ok);
  assert.deepEqual(ok.changes, { isActive: false });
  const cleared = checkLevel({ name_am: "" }, false);
  assert.ok("changes" in cleared);
  assert.deepEqual(cleared.changes, { nameAm: null });
});

test("bad values are refused, each with its own message", () => {
  const bad = checkLevel({ name: "x".repeat(61), kind: "UNIVERSITY", position: -1, is_active: "yes" }, false);
  assert.ok("errors" in bad);
  assert.deepEqual(Object.keys(bad.errors).sort(), ["is_active", "kind", "name", "position"]);
  assert.ok("changes" in checkLevel({ kind: "COURSE", position: 30 }, false));
});

test("a level is sent to the screens in the agreed shape", () => {
  const level = { id: 3, name: "Grade 1", nameAm: "1ኛ ክፍል", kind: "GRADE", position: 11, isActive: true };
  assert.deepEqual(levelJson(level, 12), { id: 3, name: "Grade 1", name_am: "1ኛ ክፍል", kind: "GRADE", position: 11, is_active: true, members: 12 });
  assert.equal("members" in levelJson(level), false);
  assert.deepEqual(levelBrief(level), { id: 3, name: "Grade 1", name_am: "1ኛ ክፍል" });
  assert.equal(levelBrief(null), null);
});
