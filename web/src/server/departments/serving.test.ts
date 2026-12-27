// Tests for the rules of serving in a department. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { canManage, onAdd, onCancel, onDecision, onLeave, onRequest, readNote } from "./serving.ts";

test("a member can ask once, and again after a decline or after leaving", () => {
  assert.deepEqual(onRequest(null, true), { status: "REQUESTED", clearLeft: true });
  assert.deepEqual(onRequest("DECLINED", true), { status: "REQUESTED", clearLeft: true });
  assert.deepEqual(onRequest("LEFT", true), { status: "REQUESTED", clearLeft: true });
  assert.ok("error" in onRequest("REQUESTED", true));
  assert.ok("error" in onRequest("SERVING", true));
  assert.ok("error" in onRequest(null, false));
});

test("only a waiting request can be cancelled", () => {
  assert.deepEqual(onCancel("REQUESTED"), { remove: true });
  for (const s of [null, "SERVING", "DECLINED", "LEFT"] as const) assert.ok("error" in onCancel(s));
});

test("leaving keeps the row and marks the day", () => {
  assert.deepEqual(onLeave("SERVING"), { status: "LEFT", setLeft: true });
  for (const s of [null, "REQUESTED", "DECLINED", "LEFT"] as const) assert.ok("error" in onLeave(s));
});

test("a leader can add anyone who is not serving already", () => {
  for (const s of [null, "REQUESTED", "DECLINED", "LEFT"] as const) assert.deepEqual(onAdd(s, true), { status: "SERVING", clearLeft: true });
  assert.ok("error" in onAdd("SERVING", true));
  assert.ok("error" in onAdd(null, false));
});

test("a leader accepts or declines a waiting request, and removes someone who serves", () => {
  assert.deepEqual(onDecision("accept", "REQUESTED"), { status: "SERVING", clearLeft: true });
  assert.deepEqual(onDecision("decline", "REQUESTED"), { status: "DECLINED" });
  assert.deepEqual(onDecision("remove", "SERVING"), { status: "LEFT", setLeft: true });
  assert.ok("error" in onDecision("accept", "SERVING"));
  assert.ok("error" in onDecision("decline", null));
  assert.ok("error" in onDecision("remove", "REQUESTED"));
  assert.ok("error" in onDecision("promote", "SERVING"));
});

test("the note is short or empty", () => {
  assert.deepEqual(readNote("  I sing.  "), { note: "I sing." });
  assert.deepEqual(readNote(undefined), { note: null });
  assert.ok("error" in readNote("x".repeat(301)));
});

test("the leader, the system administrator and the chairperson manage a department's people", () => {
  const dept = { headId: 7 };
  assert.equal(canManage({ id: 7, roles: [] }, dept), true);
  assert.equal(canManage({ id: 8, roles: ["SuperAdmin"] }, dept), true);
  assert.equal(canManage({ id: 8, roles: ["Chairperson"] }, dept), true);
  // leading ANOTHER department, or any other role, is not enough
  assert.equal(canManage({ id: 8, roles: ["DepartmentHead", "Teacher"] }, dept), false);
  assert.equal(canManage({ id: 8, roles: [] }, { headId: null }), false);
});
