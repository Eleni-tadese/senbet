// Tests for the service department rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkDepartment, departmentJson } from "./rules.ts";

test("a new department needs a name; spaces are tidied", () => {
  assert.ok("errors" in checkDepartment({}, true));
  const ok = checkDepartment({ name: "  Hymn   two ", name_am: " መዝሙር ክፍል ", summary: "Sings." }, true);
  assert.ok("changes" in ok);
  assert.deepEqual(ok.changes, { name: "Hymn two", nameAm: "መዝሙር ክፍል", summary: "Sings." });
});

test("a change touches only what was sent; an empty text clears it", () => {
  const ok = checkDepartment({ summary: "", is_active: false }, false);
  assert.ok("changes" in ok);
  assert.deepEqual(ok.changes, { summary: null, isActive: false });
});

test("a description keeps its lines", () => {
  const ok = checkDepartment({ description: "Line one\nLine two\n" }, false);
  assert.ok("changes" in ok);
  assert.equal(ok.changes.description, "Line one\nLine two");
});

test("the head is a person's number, or nobody", () => {
  assert.deepEqual((checkDepartment({ head: 12 }, false) as { changes: object }).changes, { headId: 12 });
  assert.deepEqual((checkDepartment({ head: null }, false) as { changes: object }).changes, { headId: null });
  assert.ok("errors" in checkDepartment({ head: "Abel" }, false));
  assert.ok("errors" in checkDepartment({ head: -3 }, false));
});

test("bad values are refused, each with its own message", () => {
  const bad = checkDepartment({ name: "x".repeat(101), summary: "y".repeat(201), position: 2.5, is_active: "no" }, false);
  assert.ok("errors" in bad);
  assert.deepEqual(Object.keys(bad.errors).sort(), ["is_active", "name", "position", "summary"]);
});

test("a department is sent with the head's name only", () => {
  const head = { id: 5, firstName: "Sara", middleName: "", lastName: "Bekele", username: "sara@x", email: "sara@x", password: "secret" };
  const sent = departmentJson({ id: 1, name: "Hymn", nameAm: "መዝሙር ክፍል", summary: null, description: null, position: 2, isActive: true, head }, 7);
  assert.deepEqual(sent.head, { id: 5, full_name: "Sara Bekele" });
  assert.equal(sent.members, 7);
  assert.ok(!JSON.stringify(sent).includes("secret"));
  assert.ok(!JSON.stringify(sent).includes("sara@x"));
});
