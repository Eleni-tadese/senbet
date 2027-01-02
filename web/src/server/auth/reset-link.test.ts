import assert from "node:assert/strict";
import { test } from "node:test";
import { makeResetToken, makeUid, mayMailAgain, readUid, resetTokenIsGood, RESET_MINUTES } from "./reset-link.ts";

process.env.AUTH_SECRET = "test-only-secret-test-only-secret-0123456789";
const HASH = "scrypt$16384$c2FsdA==$aGFzaA==";
const NOW = Date.UTC(2027, 0, 2, 9, 0, 0);
const MINUTE = 60_000;

test("the id in the link reads back, and nonsense does not", () => {
  assert.equal(readUid(makeUid(42)), 42);
  for (const bad of ["", "0", "abc", makeUid(0), Buffer.from("4 2").toString("base64url"), "x".repeat(40), "../1"]) assert.equal(readUid(bad), null, bad);
});

test("a fresh link works for its own person", () => {
  const token = makeResetToken(7, HASH, NOW);
  assert.equal(resetTokenIsGood(token, 7, HASH, NOW + 5 * MINUTE), true);
});

test("a link stops working after the time is over", () => {
  const token = makeResetToken(7, HASH, NOW);
  assert.equal(resetTokenIsGood(token, 7, HASH, NOW + (RESET_MINUTES - 1) * MINUTE), true);
  assert.equal(resetTokenIsGood(token, 7, HASH, NOW + (RESET_MINUTES + 1) * MINUTE), false);
});

test("a link works only once: after the password changes it is dead", () => {
  const token = makeResetToken(7, HASH, NOW);
  assert.equal(resetTokenIsGood(token, 7, "scrypt$16384$c2FsdA==$bmV3", NOW + MINUTE), false);
});

test("a link never opens another person's account", () => {
  const token = makeResetToken(7, HASH, NOW);
  assert.equal(resetTokenIsGood(token, 8, HASH, NOW + MINUTE), false);
});

test("a changed or made-up link is refused", () => {
  const token = makeResetToken(7, HASH, NOW);
  const [ends, sig] = token.split("-");
  const later = (Number.parseInt(ends, 36) + 60 * MINUTE).toString(36);
  for (const bad of ["", "abc", "-", `${ends}-`, `${later}-${sig}`, `${ends}-${sig.slice(0, -1)}A`, `${(NOW + 10 ** 12).toString(36)}-${sig}`]) {
    assert.equal(resetTokenIsGood(bad, 7, HASH, NOW + MINUTE), false, bad);
  }
});

test("one email per account in two minutes", () => {
  assert.equal(mayMailAgain(null, NOW), true);
  assert.equal(mayMailAgain(new Date(NOW - 1 * MINUTE), NOW), false);
  assert.equal(mayMailAgain(new Date(NOW - 3 * MINUTE), NOW), true);
});
