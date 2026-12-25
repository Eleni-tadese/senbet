// Register and sign-in, tested through the real API with the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newEmail, person, signedIn, sql } from "./helpers.ts";

after(cleanUp);

test("register makes an account, stored with a scrambled password", async () => {
  const email = newEmail();
  const made = await call("POST", "/auth/users/", person(email));
  assert.equal(made.status, 201);
  assert.equal(made.data.email, email);
  assert.equal(made.data.first_name, "Abel");
  assert.equal("password" in made.data, false);

  // The row is really in the TEST database (this also proves the app uses the test database).
  const rows = await sql(`SELECT "password", "is_active" FROM "users" WHERE "email" = $1`, [email]);
  assert.equal(rows.length, 1);
  assert.ok(rows[0].password.startsWith("scrypt$"));
  assert.ok(!rows[0].password.includes("Good-pass-2026"));
  assert.equal(rows[0].is_active, true);
});

test("the same email cannot register twice, whatever the capital letters", async () => {
  const email = newEmail();
  assert.equal((await call("POST", "/auth/users/", person(email))).status, 201);
  const again = await call("POST", "/auth/users/", person(email.toUpperCase()));
  assert.equal(again.status, 400);
  assert.ok(again.data.email);
});

test("a form with problems is refused and nothing is saved", async () => {
  const email = newEmail();
  const bad = await call("POST", "/auth/users/", person(email, { password: "123", last_name: "" }));
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.data).sort(), ["last_name", "password"]);
  assert.equal((await sql(`SELECT 1 FROM "users" WHERE "email" = $1`, [email])).length, 0);
});

test("sign-in gives two tokens and remembers the time", async () => {
  const me = await signedIn();
  assert.ok(me.access && me.refresh);
  const rows = await sql(`SELECT "last_login" FROM "users" WHERE "email" = $1`, [me.email]);
  assert.ok(rows[0].last_login);
});

test("a wrong password and an unknown email get the same answer", async () => {
  const me = await signedIn();
  const wrong = await call("POST", "/auth/jwt/create/", { username: me.email, password: "Wrong-pass-2026" });
  const unknown = await call("POST", "/auth/jwt/create/", { username: newEmail(), password: "Good-pass-2026" });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(wrong.data, unknown.data);
});

test("a switched-off account cannot sign in", async () => {
  const me = await signedIn();
  await sql(`UPDATE "users" SET "is_active" = false WHERE "email" = $1`, [me.email]);
  assert.equal((await call("POST", "/auth/jwt/create/", { username: me.email, password: "Good-pass-2026" })).status, 401);
  assert.equal((await call("GET", "/auth/users/me/", undefined, me.access)).status, 401);
});

test("who-am-I needs a token and gives the person without the password", async () => {
  assert.equal((await call("GET", "/auth/users/me/")).status, 401);
  assert.equal((await call("GET", "/auth/users/me/", undefined, "not-a-token")).status, 401);
  const me = await signedIn();
  const answer = await call("GET", "/auth/users/me/", undefined, me.access);
  assert.equal(answer.status, 200);
  assert.equal(answer.data.email, me.email);
  assert.deepEqual(answer.data.roles, []);
  assert.equal("password" in answer.data, false);
});

test("a refresh token gives a new access token, an access token does not", async () => {
  const me = await signedIn();
  const renewed = await call("POST", "/auth/jwt/refresh/", { refresh: me.refresh });
  assert.equal(renewed.status, 200);
  assert.equal((await call("GET", "/auth/users/me/", undefined, renewed.data.access)).status, 200);
  assert.equal((await call("POST", "/auth/jwt/refresh/", { refresh: me.access })).status, 401);
  // and a refresh token cannot be used as an access token
  assert.equal((await call("GET", "/auth/users/me/", undefined, me.refresh)).status, 401);
});
