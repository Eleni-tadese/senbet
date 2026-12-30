// Tests for the follow-up case rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkAction, closeProblem, readOutcome, readReason, statusAfterClose } from "./cases.ts";

const today = new Date("2026-12-31T00:00:00Z");

test("a try needs a kind; the day is today when none is given", () => {
  const bad = checkAction({}, today);
  assert.ok("errors" in bad && bad.errors.kind);
  const ok = checkAction({ kind: "call", reached: true, note: "  spoke with the mother " }, today);
  assert.ok("action" in ok);
  assert.deepEqual(ok.action, { kind: "CALL", date: today, reached: true, note: "spoke with the mother" });
});

test("a try cannot be written down for a day that has not come, or a day that does not exist", () => {
  const future = checkAction({ kind: "HOME_VISIT", date: "2027-01-01" }, today);
  assert.ok("errors" in future && future.errors.date);
  const unreal = checkAction({ kind: "CALL", date: "2026-02-30" }, today);
  assert.ok("errors" in unreal && unreal.errors.date);
  const past = checkAction({ kind: "CALL", date: "2026-12-20" }, today);
  assert.ok("action" in past && past.action.date.toISOString().startsWith("2026-12-20") && past.action.reached === false && past.action.note === null);
});

test("a member is called inactive only after three tries; returning needs none", () => {
  assert.match(closeProblem("INACTIVE", 2)!, /at least 3/);
  assert.equal(closeProblem("INACTIVE", 3), null);
  assert.equal(closeProblem("RETURNED", 0), null);
  assert.equal(closeProblem("LEFT", 0), null);
});

test("a member who returns gets back the status they had", () => {
  assert.equal(statusAfterClose("RETURNED", "LEARNER"), "LEARNER");
  assert.equal(statusAfterClose("RETURNED", "MEMBER"), "MEMBER");
  assert.equal(statusAfterClose("RETURNED", "AT_RISK"), "MEMBER");
  assert.equal(statusAfterClose("RETURNED", "INACTIVE"), "MEMBER");
  assert.equal(statusAfterClose("INACTIVE", "MEMBER"), "INACTIVE");
  assert.equal(statusAfterClose("LEFT", "MEMBER"), "LEFT");
});

test("only known reasons and endings are read", () => {
  assert.equal(readReason("health"), "HEALTH");
  assert.equal(readReason("bored"), null);
  assert.equal(readOutcome("returned"), "RETURNED");
  assert.equal(readOutcome("OPEN"), null);
});
