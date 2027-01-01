// Tests for the promotion rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkDecisions, nextLevelOf, proposalFor } from "./promotion.ts";

test("the marks suggest passed or repeat; no marks suggest nothing", () => {
  assert.equal(proposalFor(60, 60), "PASSED");
  assert.equal(proposalFor(59.9, 60), "REPEAT");
  assert.equal(proposalFor(null, 60), null);
});

test("the next level is the next one in use, in list order; the last level has none", () => {
  const levels = [{ id: 5, position: 3, isActive: true }, { id: 1, position: 1, isActive: true }, { id: 9, position: 2, isActive: false }, { id: 7, position: 4, isActive: true }];
  assert.equal(nextLevelOf(levels, 1), 5); // the switched-off level 9 is skipped
  assert.equal(nextLevelOf(levels, 5), 7);
  assert.equal(nextLevelOf(levels, 7), null);
  assert.equal(nextLevelOf(levels, 123), null);
});

test("each decision is for an undecided member of the grade, once, with a known outcome", () => {
  const open = new Set([1, 2]);
  assert.deepEqual(checkDecisions([{ user: 1, outcome: "passed" }, { user: 2, outcome: "REPEAT" }], open), { decisions: [{ userId: 1, outcome: "PASSED" }, { userId: 2, outcome: "REPEAT" }] });
  assert.ok("error" in checkDecisions([], open));
  assert.ok("error" in checkDecisions([{ user: 3, outcome: "PASSED" }], open));
  assert.ok("error" in checkDecisions([{ user: 1, outcome: "PASSED" }, { user: 1, outcome: "REPEAT" }], open));
  assert.ok("error" in checkDecisions([{ user: 1, outcome: "MAYBE" }], open));
});

test("correcting a decision moves the member back or up, from where they must still be", async () => {
  const { correctionMove } = await import("./promotion.ts");
  // passed by mistake: the member is in grade 6 (id 6) and goes back to grade 5 (id 5)
  assert.deepEqual(correctionMove("PASSED", 5, 6, 6), { mustBeIn: 6, goesTo: 5, newNext: null });
  // repeat by mistake: the member is still in grade 5 and moves up to grade 6
  assert.deepEqual(correctionMove("REPEAT", 5, null, 6), { mustBeIn: 5, goesTo: 6, newNext: 6 });
  // the last level: passed had no move, so the correction moves nobody
  assert.deepEqual(correctionMove("PASSED", 12, null, null), { mustBeIn: 12, goesTo: null, newNext: null });
});
