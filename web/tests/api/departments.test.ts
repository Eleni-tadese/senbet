// Service departments (ክፍላት), on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { BASE, call, cleanUp, newName, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
const ADMIN = "/api/admin-console/service-departments/";
const rolesOf = async (id: number) =>
  (await sql(`SELECT r."name" FROM "user_roles" ur JOIN "roles" r ON r."id" = ur."role_id" WHERE ur."user_id" = $1 ORDER BY 1`, [id])).map((r) => r.name);

test("the starting list has the thirteen departments, in order, for any signed-in person", async () => {
  const me = await signedIn();
  assert.equal((await call("GET", "/api/departments/")).status, 401);
  const list = (await call("GET", "/api/departments/", undefined, me.access)).data as { name: string; name_am: string; head: unknown; members: number }[];
  const names = list.map((d) => d.name);
  for (const expected of ["Education", "Hymn", "Arts", "Member Affairs", "Children", "Library", "Audio-visual"]) assert.ok(names.includes(expected), expected);
  assert.ok(names.indexOf("Education") < names.indexOf("Hymn"));
  assert.equal(list.find((d) => d.name === "Member Affairs")?.name_am, "አባላት ጉዳይ ክፍል");
});

test("only the system administrator and the chairperson manage departments", async () => {
  for (const role of ["Teacher", "DepartmentHead", "EducationHead"]) {
    const who = await signedInWithRoles(role);
    assert.equal((await call("GET", ADMIN, undefined, who.access)).status, 403, role);
    assert.equal((await call("POST", ADMIN, { name: newName() }, who.access)).status, 403, role);
  }
  const chair = await signedInWithRoles("Chairperson");
  assert.equal((await call("GET", ADMIN, undefined, chair.access)).status, 200);
});

test("a department can be added, described and switched off, but not duplicated", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const name = newName();
  const made = await call("POST", ADMIN, { name, name_am: "የሙከራ ክፍል", summary: "For a test." }, admin.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.members, 0);
  assert.equal(made.data.head, null);
  assert.equal((await call("POST", ADMIN, { name: name.toUpperCase() }, admin.access)).status, 400);

  const changed = await call("PATCH", `${ADMIN}${made.data.id}/`, { description: "Line one\nLine two", summary: "" }, admin.access);
  assert.equal(changed.data.description, "Line one\nLine two");
  assert.equal(changed.data.summary, null);
  assert.equal(changed.data.name_am, "የሙከራ ክፍል");

  const off = await call("PATCH", `${ADMIN}${made.data.id}/`, { is_active: false }, admin.access);
  assert.equal(off.data.is_active, false);
  const member = await signedIn();
  const inUse = (await call("GET", "/api/departments/", undefined, member.access)).data as { id: number }[];
  assert.equal(inUse.some((d) => d.id === made.data.id), false);
  assert.equal((await call("PATCH", `${ADMIN}999999/`, { name: "x" }, admin.access)).status, 404);
});

test("the person who leads a department gets the Department head role, and loses it when they lead none", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const first = await signedIn();
  const second = await signedIn();
  const a = (await call("POST", ADMIN, { name: newName(), head: first.id }, admin.access)).data;
  const b = (await call("POST", ADMIN, { name: newName() }, admin.access)).data;
  assert.equal(a.head.id, first.id);
  assert.equal("email" in a.head, false);
  assert.deepEqual(await rolesOf(first.id), ["DepartmentHead"]);

  // the same person leads a second department; taking one away keeps the role
  await call("PATCH", `${ADMIN}${b.id}/`, { head: first.id }, admin.access);
  await call("PATCH", `${ADMIN}${a.id}/`, { head: second.id }, admin.access);
  assert.deepEqual(await rolesOf(first.id), ["DepartmentHead"]);
  assert.deepEqual(await rolesOf(second.id), ["DepartmentHead"]);

  // leading nothing any more: the role goes
  const none = await call("PATCH", `${ADMIN}${b.id}/`, { head: null }, admin.access);
  assert.equal(none.data.head, null);
  assert.deepEqual(await rolesOf(first.id), []);

  // a change that is not about the head leaves the head alone
  const renamed = await call("PATCH", `${ADMIN}${a.id}/`, { summary: "Still led." }, admin.access);
  assert.equal(renamed.data.head.id, second.id);
});

test("only an active, existing person can lead a department", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const gone = await signedIn();
  await sql(`UPDATE "users" SET "is_active" = false WHERE "id" = $1`, [gone.id]);
  const dept = (await call("POST", ADMIN, { name: newName() }, admin.access)).data;
  assert.equal((await call("PATCH", `${ADMIN}${dept.id}/`, { head: gone.id }, admin.access)).status, 400);
  assert.equal((await call("PATCH", `${ADMIN}${dept.id}/`, { head: 99999999 }, admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, { name: newName(), head: gone.id }, admin.access)).status, 400);
});

test("a department's picture must be a picture; a text change sent as a form still works", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const dept = (await call("POST", ADMIN, { name: newName() }, admin.access)).data;
  const send = async (form: FormData) => {
    const response = await fetch(`${BASE}${ADMIN}${dept.id}/`, { method: "PATCH", headers: { Authorization: `JWT ${admin.access}` }, body: form });
    return { status: response.status, data: await response.json() };
  };
  const bad = new FormData();
  bad.append("photo", new Blob(["hello"], { type: "text/plain" }), "note.txt");
  const refused = await send(bad);
  assert.equal(refused.status, 400);
  assert.match(refused.data.photo[0], /JPG, PNG or WebP/);
  // the test app has no file storage: a real picture is refused too, and never uploaded
  const picture = new FormData();
  picture.append("photo", new Blob([new Uint8Array(2000)], { type: "image/png" }), "d.png");
  assert.match((await send(picture)).data.photo[0], /not set up/);
  const text = new FormData();
  text.append("summary", "Sent as a form.");
  text.append("is_active", "false");
  const changed = await send(text);
  assert.equal(changed.status, 200);
  assert.equal(changed.data.summary, "Sent as a form.");
  assert.equal(changed.data.is_active, false);
  assert.equal(changed.data.photo, null);
});
