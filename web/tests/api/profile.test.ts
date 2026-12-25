// The member's own profile, tested through the real API with the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { BASE, call, cleanUp, signedIn, sql } from "./helpers.ts";

after(cleanUp);
const ME = "/api/student/profiles/me/";

test("the profile needs a sign-in", async () => {
  assert.equal((await call("GET", ME)).status, 401);
  assert.equal((await call("PATCH", ME, { baptismal_name: "X" })).status, 401);
});

test("a new account already has an empty profile, as a learner", async () => {
  const me = await signedIn();
  const answer = await call("GET", ME, undefined, me.access);
  assert.equal(answer.status, 200);
  assert.equal(answer.data.user_email, me.email);
  assert.equal(answer.data.first_name, "Abel");
  assert.equal(answer.data.status, "LEARNER");
  assert.equal(answer.data.baptismal_name, null);
  assert.equal((await sql(`SELECT 1 FROM "member_profiles" WHERE "user_id" = $1`, [me.id])).length, 1);
});

test("an older account without a profile gets one when it is first read", async () => {
  const me = await signedIn();
  await sql(`DELETE FROM "member_profiles" WHERE "user_id" = $1`, [me.id]);
  assert.equal((await call("GET", ME, undefined, me.access)).status, 200);
  assert.equal((await sql(`SELECT 1 FROM "member_profiles" WHERE "user_id" = $1`, [me.id])).length, 1);
});

test("saving changes only what was sent", async () => {
  const me = await signedIn();
  const first = await call("PATCH", ME, { baptismal_name: "Gebre Mariam", personal_phone: "0911223344", confession_father: "Aba Tekle" }, me.access);
  assert.equal(first.status, 200);
  assert.equal(first.data.personal_phone, "+251911223344");
  const second = await call("PATCH", ME, { confession_father: "", home_address: "Bole" }, me.access);
  assert.equal(second.data.baptismal_name, "Gebre Mariam");
  assert.equal(second.data.confession_father, null);
  assert.equal(second.data.home_address, "Bole");
});

test("the profile page's form (not JSON) is understood", async () => {
  const me = await signedIn();
  const form = new FormData();
  form.append("telegram_username", "abel_t");
  form.append("sms_opt_in", "false");
  form.append("batch_year", "3"); // sent by the old screen: ignored
  const response = await fetch(BASE + ME, { method: "PATCH", headers: { Authorization: `JWT ${me.access}` }, body: form });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).telegram_username, "abel_t");
});

test("a child needs a guardian; with one it is saved", async () => {
  const me = await signedIn();
  const alone = await call("PATCH", ME, { birth_date: "2015-05-01" }, me.access);
  assert.equal(alone.status, 400);
  assert.deepEqual(Object.keys(alone.data).sort(), ["guardian_name", "guardian_phone"]);
  const ok = await call("PATCH", ME, { birth_date: "2015-05-01", guardian_name: "Tesfaye Kebede", guardian_phone: "0911223344" }, me.access);
  assert.equal(ok.status, 200);
  assert.equal(ok.data.birth_date, "2015-05-01");
});

test("a member cannot change their own status or someone else's profile", async () => {
  const me = await signedIn();
  const other = await signedIn();
  const tried = await call("PATCH", ME, { status: "MEMBER", user: other.id, baptismal_name: "Mine" }, me.access);
  assert.equal(tried.status, 200);
  assert.equal(tried.data.status, "LEARNER");
  assert.equal(tried.data.user, me.id);
  assert.equal((await call("GET", ME, undefined, other.access)).data.baptismal_name, null);
});

test("a photo must be a picture; without file storage it is refused and nothing else is saved", async () => {
  const me = await signedIn();
  const send = async (file: Blob, name: string) => {
    const form = new FormData();
    form.append("baptismal_name", "Should not be saved");
    form.append("profile_image", file, name);
    const response = await fetch(BASE + ME, { method: "PATCH", headers: { Authorization: `JWT ${me.access}` }, body: form });
    return { status: response.status, data: await response.json() };
  };
  const notPicture = await send(new Blob(["hello"], { type: "application/pdf" }), "note.pdf");
  assert.equal(notPicture.status, 400);
  assert.match(notPicture.data.profile_image[0], /JPG, PNG or WebP/);
  // a real-looking picture, but the test app has no file storage: refused, never uploaded
  const picture = await send(new Blob([new Uint8Array(2000)], { type: "image/png" }), "me.png");
  assert.equal(picture.status, 400);
  assert.match(picture.data.profile_image[0], /not set up/);
  const now = await call("GET", ME, undefined, me.access);
  assert.equal(now.data.baptismal_name, null);
  assert.equal(now.data.profile_image, null);
});
