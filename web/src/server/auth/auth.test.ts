// Tests for the sign-in building blocks. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPassword, hashPassword, passwordProblems } from "./password.ts";
import { checkNewUser } from "./register.ts";
import { makeToken, readToken } from "./tokens.ts";

process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-123456";

const form = {
  email: " Abel@Example.com ",
  username: "Abel@Example.com",
  first_name: "Abel",
  middle_name: "Tesfaye",
  last_name: "Kebede",
  gender: "M",
  password: "good-pass-2026",
};

test("a password is stored scrambled and still matches", async () => {
  const stored = await hashPassword("good-pass-2026");
  assert.ok(stored.startsWith("scrypt$"));
  assert.ok(!stored.includes("good-pass-2026"));
  assert.equal(await checkPassword("good-pass-2026", stored), true);
  assert.equal(await checkPassword("wrong-pass-2026", stored), false);
});

test("the same password scrambles differently each time", async () => {
  assert.notEqual(await hashPassword("good-pass-2026"), await hashPassword("good-pass-2026"));
});

test("a broken stored value never matches", async () => {
  assert.equal(await checkPassword("anything", ""), false);
  assert.equal(await checkPassword("anything", "plain-text"), false);
});

test("weak passwords are refused", () => {
  assert.equal(passwordProblems("short").length, 1);
  assert.equal(passwordProblems("1234567890").length, 1);
  assert.equal(passwordProblems("good-pass-2026").length, 0);
});

test("a good sign-up form is accepted, email in small letters", () => {
  const result = checkNewUser(form);
  assert.ok("user" in result);
  assert.equal(result.user.email, "abel@example.com");
  assert.equal(result.user.username, "abel@example.com");
  assert.equal(result.user.firstName, "Abel");
});

test("missing fields are reported one by one", () => {
  const result = checkNewUser({ email: "abel@example.com", password: "good-pass-2026" });
  assert.ok("errors" in result);
  assert.deepEqual(Object.keys(result.errors).sort(), ["first_name", "gender", "last_name"]);
});

test("first and last name are enough (no middle name)", () => {
  const result = checkNewUser({ ...form, middle_name: "" });
  assert.ok("user" in result);
  assert.equal(result.user.middleName, "");
});

test("a bad email, gender or password is refused", () => {
  const result = checkNewUser({ ...form, email: "not-an-email", gender: "X", password: "123" });
  assert.ok("errors" in result);
  assert.deepEqual(Object.keys(result.errors).sort(), ["email", "gender", "password"]);
});

test("a token gives back its user, only for its own kind", async () => {
  const access = await makeToken(7, "access");
  assert.equal(await readToken(access, "access"), 7);
  assert.equal(await readToken(access, "refresh"), null);
  const refresh = await makeToken(7, "refresh");
  assert.equal(await readToken(refresh, "refresh"), 7);
});

test("a changed or foreign token is refused", async () => {
  const access = await makeToken(7, "access");
  assert.equal(await readToken(access.slice(0, -3) + "abc", "access"), null);
  assert.equal(await readToken("not.a.token", "access"), null);
  process.env.AUTH_SECRET = "another-secret-another-secret-another-123";
  assert.equal(await readToken(access, "access"), null);
  process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-123456";
});
