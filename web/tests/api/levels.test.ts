// Levels (pre-school classes and grades) and a member's level, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
const ADMIN = "/api/admin-console/levels/";
const USERS = "/api/admin-console/users/";

test("the starting list has pre-school and grades 1 to 12, in order", async () => {
  const me = await signedIn();
  assert.equal((await call("GET", "/api/levels/")).status, 401);
  const levels = (await call("GET", "/api/levels/", undefined, me.access)).data as { name: string; name_am: string; kind: string }[];
  const names = levels.map((l) => l.name);
  for (const expected of ["Pre-school A", "Pre-school B", "Grade 1", "Grade 12"]) assert.ok(names.includes(expected), expected);
  assert.ok(names.indexOf("Pre-school A") < names.indexOf("Grade 1"));
  assert.ok(names.indexOf("Grade 2") < names.indexOf("Grade 10"));
  assert.equal(levels.find((l) => l.name === "Grade 1")?.name_am, "1ኛ ክፍል");
  assert.equal(levels.find((l) => l.name === "Pre-school A")?.kind, "PRESCHOOL");
});

test("only the system administrator and the education head manage levels", async () => {
  const member = await signedIn();
  const teacher = await signedInWithRoles("Teacher");
  for (const who of [member, teacher]) {
    assert.equal((await call("GET", ADMIN, undefined, who.access)).status, 403);
    assert.equal((await call("POST", ADMIN, { name: newName() }, who.access)).status, 403);
  }
  const head = await signedInWithRoles("EducationHead");
  assert.equal((await call("GET", ADMIN, undefined, head.access)).status, 200);
});

test("a level can be added, renamed and switched off, but not duplicated", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const name = newName();
  const made = await call("POST", ADMIN, { name, name_am: "ቀዳማይ", kind: "COURSE" }, admin.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.kind, "COURSE");
  assert.equal(made.data.members, 0);
  assert.equal((await call("POST", ADMIN, { name: name.toUpperCase() }, admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, { name: "" }, admin.access)).status, 400);

  const renamed = await call("PATCH", `${ADMIN}${made.data.id}/`, { name: name + "-b" }, admin.access);
  assert.equal(renamed.data.name, name + "-b");
  assert.equal(renamed.data.name_am, "ቀዳማይ");

  const off = await call("PATCH", `${ADMIN}${made.data.id}/`, { is_active: false }, admin.access);
  assert.equal(off.data.is_active, false);
  const member = await signedIn();
  const inUse = (await call("GET", "/api/levels/", undefined, member.access)).data as { id: number }[];
  assert.equal(inUse.some((l) => l.id === made.data.id), false);
  const all = (await call("GET", ADMIN, undefined, admin.access)).data as { id: number }[];
  assert.ok(all.some((l) => l.id === made.data.id));
  assert.equal((await call("PATCH", `${ADMIN}999999/`, { name: "x" }, admin.access)).status, 404);
});

test("an administrator places a member in a level; the member sees it but cannot change it", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const member = await signedIn();
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as { id: number; name: string }[];
  const grade3 = levels.find((l) => l.name === "Grade 3")!;
  const grade4 = levels.find((l) => l.name === "Grade 4")!;

  const placed = await call("PATCH", `${USERS}${member.id}/`, { level: grade3.id }, admin.access);
  assert.equal(placed.status, 200);
  assert.equal(placed.data.level.name, "Grade 3");
  const mine = await call("GET", "/api/student/profiles/me/", undefined, member.access);
  assert.deepEqual(mine.data.level, { id: grade3.id, name: "Grade 3", name_am: "3ኛ ክፍል" });

  // the member tries to move themselves: ignored
  const tried = await call("PATCH", "/api/student/profiles/me/", { level: grade4.id, level_id: grade4.id }, member.access);
  assert.equal(tried.data.level.id, grade3.id);

  // the list can be filtered by level, and the level counts its members
  const inGrade3 = await call("GET", `${USERS}?level=${grade3.id}&search=${encodeURIComponent(member.email)}`, undefined, admin.access);
  assert.equal(inGrade3.data.count, 1);
  const counted = (await call("GET", ADMIN, undefined, admin.access)).data as { id: number; members: number }[];
  assert.ok(counted.find((l) => l.id === grade3.id)!.members >= 1);

  // unknown level refused; null takes the member out
  assert.equal((await call("PATCH", `${USERS}${member.id}/`, { level: 999999 }, admin.access)).status, 400);
  const out = await call("PATCH", `${USERS}${member.id}/`, { level: null }, admin.access);
  assert.equal(out.data.level, null);
  const none = await call("GET", `${USERS}?level=none&search=${encodeURIComponent(member.email)}`, undefined, admin.access);
  assert.equal(none.data.count, 1);
});

test("a member cannot be placed in a switched-off level", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const member = await signedIn();
  const made = await call("POST", ADMIN, { name: newName() }, admin.access);
  await call("PATCH", `${ADMIN}${made.data.id}/`, { is_active: false }, admin.access);
  assert.equal((await call("PATCH", `${USERS}${member.id}/`, { level: made.data.id }, admin.access)).status, 400);
});
