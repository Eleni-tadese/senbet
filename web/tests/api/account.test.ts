// A signed-in person changes their own password, tested through the real API with the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, signedIn, sql } from "./helpers.ts";

after(cleanUp);

const OLD = "Good-pass-2026";
const NEW = "Better-pass-2027";
const signIn = (email: string, password: string) => call("POST", "/auth/jwt/create/", { username: email, password });

test("a signed-in person changes their own password, with the current one as proof", async () => {
  const me = await signedIn();
  const url = "/api/account/change-password/";
  assert.equal((await call("POST", url, { current_password: OLD, new_password: NEW })).status, 401);

  const wrong = await call("POST", url, { current_password: "not-my-password", new_password: NEW }, me.access);
  assert.equal(wrong.status, 400);
  assert.ok(wrong.data.current_password);
  for (const weak of ["short1", "1234567890", OLD]) {
    const bad = await call("POST", url, { current_password: OLD, new_password: weak }, me.access);
    assert.equal(bad.status, 400, weak);
    assert.ok(bad.data.new_password, weak);
  }
  assert.equal((await signIn(me.email, OLD)).status, 200, "nothing changed so far");

  const good = await call("POST", url, { current_password: OLD, new_password: NEW }, me.access);
  assert.equal(good.status, 200);
  assert.equal((await signIn(me.email, OLD)).status, 401);
  assert.equal((await signIn(me.email, NEW)).status, 200);
  const rows = await sql(`SELECT "password" FROM "users" WHERE "email" = $1`, [me.email]);
  assert.ok(rows[0].password.startsWith("scrypt$") && !rows[0].password.includes(NEW));
});
