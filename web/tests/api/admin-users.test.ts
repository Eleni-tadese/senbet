// The administrator's "Users & roles" API and the make-admin command, on the test database.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { after, test } from "node:test";
import { call, cleanUp, newEmail, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
const USERS = "/api/admin-console/users/";
const rolesOf = async (id: number) =>
  (await sql(`SELECT r."name" FROM "user_roles" ur JOIN "roles" r ON r."id" = ur."role_id" WHERE ur."user_id" = $1 ORDER BY 1`, [id])).map((r) => r.name);

test("the admin pages are closed to visitors and to ordinary members", async () => {
  const member = await signedIn();
  for (const path of [USERS, "/api/admin-console/roles/", "/api/admin-console/overview/", `${USERS}${member.id}/`]) {
    assert.equal((await call("GET", path)).status, 401, path);
    assert.equal((await call("GET", path, undefined, member.access)).status, 403, path);
  }
  assert.equal((await call("PATCH", `${USERS}${member.id}/`, { roles: ["SuperAdmin"] }, member.access)).status, 403);
  assert.deepEqual(await rolesOf(member.id), []);
});

test("a Super Admin sees the list, one page at a time, and can search", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const other = await signedIn();
  const page = await call("GET", `${USERS}?page_size=2`, undefined, admin.access);
  assert.equal(page.status, 200);
  assert.ok(page.data.count >= 2);
  assert.equal(page.data.results.length, 2);
  assert.ok(page.data.next.includes("page=2"));
  assert.equal("password" in page.data.results[0], false);
  const found = await call("GET", `${USERS}?search=${encodeURIComponent(other.email)}`, undefined, admin.access);
  assert.equal(found.data.count, 1);
  assert.equal(found.data.results[0].id, other.id);
  const admins = await call("GET", `${USERS}?role=SuperAdmin&search=${encodeURIComponent(admin.email)}`, undefined, admin.access);
  assert.deepEqual(admins.data.results[0].roles, ["SuperAdmin"]);
});

test("a Super Admin gives and takes roles, and the person sees them", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const other = await signedIn();
  const given = await call("PATCH", `${USERS}${other.id}/`, { add_role: "EventOrganizer" }, admin.access);
  assert.equal(given.status, 200);
  assert.deepEqual(given.data.roles, ["EventOrganizer"]);
  assert.deepEqual((await call("GET", "/auth/users/me/", undefined, other.access)).data.roles, ["EventOrganizer"]);
  const replaced = await call("PATCH", `${USERS}${other.id}/`, { roles: ["Counselor", "EducationHead"] }, admin.access);
  assert.deepEqual(replaced.data.roles, ["Counselor", "EducationHead"]);
  const taken = await call("PATCH", `${USERS}${other.id}/`, { remove_role: "Counselor" }, admin.access);
  assert.deepEqual(await rolesOf(other.id), ["EducationHead"]);
  assert.equal(taken.status, 200);
});

test("an unknown role is refused and nothing changes", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const other = await signedInWithRoles("EventOrganizer");
  const bad = await call("PATCH", `${USERS}${other.id}/`, { roles: ["EventOrganizer", "King"], first_name: "Changed" }, admin.access);
  assert.equal(bad.status, 400);
  assert.deepEqual(await rolesOf(other.id), ["EventOrganizer"]);
  assert.equal((await sql(`SELECT "first_name" FROM "users" WHERE "id" = $1`, [other.id]))[0].first_name, "Abel");
});

test("a Super Admin cannot remove their own role or switch themselves off", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  assert.equal((await call("PATCH", `${USERS}${admin.id}/`, { roles: [] }, admin.access)).status, 400);
  assert.equal((await call("PATCH", `${USERS}${admin.id}/`, { remove_role: "SuperAdmin" }, admin.access)).status, 400);
  assert.equal((await call("PATCH", `${USERS}${admin.id}/`, { is_active: false }, admin.access)).status, 400);
  assert.deepEqual(await rolesOf(admin.id), ["SuperAdmin"]);
  // adding another role to themselves is fine
  assert.equal((await call("PATCH", `${USERS}${admin.id}/`, { add_role: "EventOrganizer" }, admin.access)).status, 200);
});

test("switching an account off stops its sign-in; the record stays", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const other = await signedIn();
  const off = await call("PATCH", `${USERS}${other.id}/`, { is_active: false }, admin.access);
  assert.equal(off.data.is_active, false);
  assert.equal((await call("POST", "/auth/jwt/create/", { username: other.email, password: "Good-pass-2026" })).status, 401);
  assert.equal((await sql(`SELECT 1 FROM "users" WHERE "id" = $1`, [other.id])).length, 1);
  const on = await call("PATCH", `${USERS}${other.id}/`, { is_active: true }, admin.access);
  assert.equal(on.data.is_active, true);
});

test("the overview counts people and roles", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const overview = await call("GET", "/api/admin-console/overview/", undefined, admin.access);
  assert.equal(overview.status, 200);
  assert.ok(overview.data.users.total >= 1);
  assert.ok(overview.data.users.by_role.SuperAdmin >= 1);
  // this system's own numbers are there, and nothing of the old system
  assert.equal(typeof overview.data.members.total, "number");
  assert.equal(typeof overview.data.members.no_grade, "number");
  assert.ok(overview.data.education.grades >= 14);
  assert.equal(typeof overview.data.events.upcoming, "number");
  assert.equal(typeof overview.data.followup.open, "number");
  for (const old of ["families", "qa", "sms", "donations", "email"]) assert.equal(old in overview.data, false, old);
  assert.equal(JSON.stringify(overview.data).includes("@"), false); // numbers only, no person
  const roles = await call("GET", "/api/admin-console/roles/", undefined, admin.access);
  assert.ok(roles.data.some((r: { name: string; label: string }) => r.name === "SuperAdmin" && r.label === "System administrator"));
});

test("the make-admin command previews first and changes only when confirmed", async () => {
  const me = await signedIn();
  const run = (confirm: boolean, email = me.email) =>
    spawnSync(process.execPath, ["scripts/make-admin.mjs", email, "--test"], { encoding: "utf8", env: { ...process.env, CONFIRM: confirm ? "yes" : "" } });
  const preview = run(false);
  assert.match(preview.stdout, /PREVIEW ONLY/);
  assert.match(preview.stdout, /TEST/);
  assert.deepEqual(await rolesOf(me.id), []);
  const done = run(true);
  assert.match(done.stdout, /DONE/);
  assert.deepEqual(await rolesOf(me.id), ["SuperAdmin"]);
  assert.match(run(true).stdout, /already a Super Admin/);
  assert.notEqual(run(true, "nobody@senbet-test.invalid").status, 0);
});

test("the create-admin command makes a Super Admin who can sign in", async () => {
  const email = newEmail();
  const run = (answers: string[], address = email) =>
    spawnSync(process.execPath, ["scripts/create-admin.mjs", address, "--test"], { encoding: "utf8", input: answers.join("\n") + "\n" });

  // passwords that differ, or a weak password: nothing is created
  assert.notEqual(run(["Hana", "Girma", "F", "Good-pass-2026", "Other-pass-2026"]).status, 0);
  assert.notEqual(run(["Hana", "Girma", "F", "123", "123"]).status, 0);
  assert.equal((await sql(`SELECT 1 FROM "users" WHERE "email" = $1`, [email])).length, 0);

  const done = run(["Hana", "Girma", "f", "Good-pass-2026", "Good-pass-2026"]);
  assert.equal(done.status, 0, done.stderr);
  assert.match(done.stdout, /DONE/);
  assert.ok(!done.stdout.includes("Good-pass-2026"));

  const row = (await sql(`SELECT "id", "password", "gender" FROM "users" WHERE "email" = $1`, [email]))[0];
  assert.ok(row.password.startsWith("scrypt$"));
  assert.equal(row.gender, "F");
  assert.deepEqual(await rolesOf(row.id), ["SuperAdmin"]);
  assert.equal((await sql(`SELECT 1 FROM "member_profiles" WHERE "user_id" = $1`, [row.id])).length, 1);

  // the new administrator signs in on the website and reaches the admin pages
  const tokens = await call("POST", "/auth/jwt/create/", { username: email, password: "Good-pass-2026" });
  assert.equal(tokens.status, 200);
  assert.equal((await call("GET", USERS, undefined, tokens.data.access)).status, 200);

  // the same email again is refused
  assert.notEqual(run(["Hana", "Girma", "F", "Good-pass-2026", "Good-pass-2026"]).status, 0);
});
