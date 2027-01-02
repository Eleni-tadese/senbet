// "Forgot password" by email, tested through the real API with the test database.
// No real email is sent: the test copy of the app writes each email to a file in MAIL_OUTBOX_DIR.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { after, test } from "node:test";
import { BASE, call, cleanUp, newEmail, signedIn, sql } from "./helpers.ts";

after(cleanUp);

const OUTBOX = process.env.MAIL_OUTBOX_DIR ?? "";
if (!OUTBOX) throw new Error("Run these tests with:  npm run test:api");
const OLD = "Good-pass-2026";
const NEW = "Better-pass-2027";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Mail = { to: string; subject: string; text: string; html?: string };

/** The emails written for this address so far. */
function mailsTo(email: string): Mail[] {
  if (!existsSync(OUTBOX)) return [];
  return readdirSync(OUTBOX).sort().map((name) => JSON.parse(readFileSync(path.join(OUTBOX, name), "utf8")) as Mail).filter((m) => m.to === email);
}

/** The email is sent after the answer, so wait until it is there (at most 40 seconds). */
async function mailFor(email: string, count = 1): Promise<Mail[]> {
  for (let i = 0; i < 80; i++) {
    const found = mailsTo(email);
    if (found.length >= count) return found;
    await wait(500);
  }
  return mailsTo(email);
}

/** The two parts of the link inside an email. */
function linkParts(mail: Mail) {
  const match = mail.text.match(/(https?:\/\/\S+)\/password-reset\/confirm\/([A-Za-z0-9_-]+)\/([A-Za-z0-9_-]+)/);
  assert.ok(match, "the email holds a reset link");
  return { site: match[1], uid: match[2], token: match[3] };
}

const signIn = (email: string, password: string) => call("POST", "/auth/jwt/create/", { username: email, password });

test("the forgot-password answer is the same for a known and an unknown email", async () => {
  assert.deepEqual((await call("GET", "/auth/users/reset_password/")).data, { available: true, wait_seconds: 60 });
  const me = await signedIn();
  const stranger = newEmail();
  const known = await call("POST", "/auth/users/reset_password/", { email: me.email });
  const unknown = await call("POST", "/auth/users/reset_password/", { email: stranger });
  assert.equal(known.status, 204);
  assert.equal(unknown.status, 204);
  assert.deepEqual(known.data, unknown.data);
  assert.equal((await call("POST", "/auth/users/reset_password/", { email: "not an email" })).status, 400);
  assert.equal((await call("POST", "/auth/users/reset_password/", {})).status, 400);

  assert.equal((await mailFor(me.email)).length, 1);
  assert.equal(mailsTo(stranger).length, 0, "no account, no email");
});

test("the link from the email sets a new password, once", async () => {
  const me = await signedIn();
  // capital letters in the typed email still find the account
  assert.equal((await call("POST", "/auth/users/reset_password/", { email: me.email.toUpperCase(), language: "am" })).status, 204);
  const [mail] = await mailFor(me.email);
  assert.ok(mail, "an email was written");
  assert.equal(mail.to, me.email);
  assert.ok(!mail.text.includes(OLD) && !mail.text.includes("scrypt"), "the email never holds a password");
  const { site, uid, token } = linkParts(mail);
  assert.equal(site, BASE, "the link points to this site");

  const confirm = (body: Record<string, unknown>) => call("POST", "/auth/users/reset_password_confirm/", body);
  // a changed link, and a weak password, change nothing
  const changed = await confirm({ uid, token: token.slice(0, -2) + "zz", new_password: NEW });
  assert.equal(changed.status, 400);
  assert.ok(changed.data.token);
  const weak = await confirm({ uid, token, new_password: "123" });
  assert.equal(weak.status, 400);
  assert.ok(weak.data.new_password);
  assert.equal((await signIn(me.email, OLD)).status, 200, "nothing changed so far");

  assert.equal((await confirm({ uid, token, new_password: NEW })).status, 204);
  assert.equal((await signIn(me.email, OLD)).status, 401);
  assert.equal((await signIn(me.email, NEW)).status, 200);

  // the same link a second time is dead
  const again = await confirm({ uid, token, new_password: "Another-pass-2028" });
  assert.equal(again.status, 400);
  assert.ok(again.data.token);
  assert.equal((await signIn(me.email, NEW)).status, 200);
});

test("a link never opens another person's account", async () => {
  const me = await signedIn();
  const other = await signedIn();
  await call("POST", "/auth/users/reset_password/", { email: me.email });
  const { token } = linkParts((await mailFor(me.email))[0]);
  const otherUid = Buffer.from(String(other.id)).toString("base64url");
  const stolen = await call("POST", "/auth/users/reset_password_confirm/", { uid: otherUid, token, new_password: NEW });
  assert.equal(stolen.status, 400);
  assert.equal((await signIn(other.email, OLD)).status, 200);
  for (const uid of ["", "abc", "../1", Buffer.from("999999999").toString("base64url")]) {
    assert.equal((await call("POST", "/auth/users/reset_password_confirm/", { uid, token, new_password: NEW })).status, 400, uid);
  }
});

test("quick asks give one email, asking again after the wait gives a second one, and a switched-off account gets none", async () => {
  const me = await signedIn();
  for (let i = 0; i < 3; i++) assert.equal((await call("POST", "/auth/users/reset_password/", { email: me.email })).status, 204);
  await mailFor(me.email);
  await wait(4000); // time for a wrong second email to show up
  assert.equal(mailsTo(me.email).length, 1);
  // "Send again" after the wait: a second email, and its link works
  await wait(52_000);
  assert.equal((await call("POST", "/auth/users/reset_password/", { email: me.email })).status, 204);
  const both = await mailFor(me.email, 2);
  assert.equal(both.length, 2);
  const { uid, token } = linkParts(both[1]);
  assert.equal((await call("POST", "/auth/users/reset_password_confirm/", { uid, token, new_password: NEW })).status, 204);
  // the first email's link died with the change
  const first = linkParts(both[0]);
  assert.equal((await call("POST", "/auth/users/reset_password_confirm/", { uid: first.uid, token: first.token, new_password: "Third-pass-2028" })).status, 400);

  const off = await signedIn();
  await sql(`UPDATE "users" SET "is_active" = false WHERE "email" = $1`, [off.email]);
  assert.equal((await call("POST", "/auth/users/reset_password/", { email: off.email })).status, 204);
  await wait(4000);
  assert.equal(mailsTo(off.email).length, 0);
});

test("a link made before the account was switched off no longer works", async () => {
  const me = await signedIn();
  await call("POST", "/auth/users/reset_password/", { email: me.email });
  const { uid, token } = linkParts((await mailFor(me.email))[0]);
  await sql(`UPDATE "users" SET "is_active" = false WHERE "email" = $1`, [me.email]);
  assert.equal((await call("POST", "/auth/users/reset_password_confirm/", { uid, token, new_password: NEW })).status, 400);
});
