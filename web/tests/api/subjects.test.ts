// Subjects and the levels they are taught in, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
const ADMIN = "/api/admin-console/subjects/";
type Subject = { id: number; name: string; name_am: string; levels: number[]; is_active: boolean };
type Level = { id: number; name: string };

test("the starting list has the eight subject areas; church history starts in grade 2", async () => {
  const me = await signedIn();
  assert.equal((await call("GET", "/api/subjects/")).status, 401);
  const subjects = (await call("GET", "/api/subjects/", undefined, me.access)).data as Subject[];
  const levels = (await call("GET", "/api/levels/", undefined, me.access)).data as Level[];
  const id = (name: string) => levels.find((l) => l.name === name)!.id;
  for (const expected of ["Basic faith (dogma)", "Holy scripture study", "Christian ethics", "Church order", "Church history", "Ge'ez", "Chant and hymn", "Arts and life skills"]) {
    assert.ok(subjects.some((s) => s.name === expected), expected);
  }
  assert.equal(subjects.find((s) => s.name === "Ge'ez")!.name_am, "ግእዝ");
  const history = subjects.find((s) => s.name === "Church history")!;
  assert.equal(history.levels.includes(id("Grade 1")), false);
  assert.equal(history.levels.includes(id("Grade 2")), true);
  assert.equal(subjects.find((s) => s.name === "Ge'ez")!.levels.includes(id("Pre-school A")), false);

  const grade1 = (await call("GET", `/api/subjects/?level=${id("Grade 1")}`, undefined, me.access)).data as Subject[];
  assert.equal(grade1.some((s) => s.name === "Church history"), false);
  assert.equal(grade1.some((s) => s.name === "Ge'ez"), true);
  assert.deepEqual((await call("GET", `/api/subjects/?level=${id("Pre-school A")}`, undefined, me.access)).data, []);
});

test("only the system administrator and the education head manage subjects", async () => {
  for (const role of ["Teacher", "Chairperson"]) {
    const who = await signedInWithRoles(role);
    assert.equal((await call("GET", ADMIN, undefined, who.access)).status, 403, role);
    assert.equal((await call("POST", ADMIN, { name: newName() }, who.access)).status, 403, role);
  }
  const head = await signedInWithRoles("EducationHead");
  assert.equal((await call("GET", ADMIN, undefined, head.access)).status, 200);
});

test("a subject can be added with its levels, changed, and switched off", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Level[];
  const [a, b, c] = levels.slice(2, 5).map((l) => l.id);
  const name = newName();
  const made = await call("POST", ADMIN, { name, name_am: "የሙከራ ትምህርት", levels: [a, b] }, admin.access);
  assert.equal(made.status, 201);
  assert.deepEqual(made.data.levels, [a, b].sort((x, y) => x - y));
  assert.equal((await call("POST", ADMIN, { name: name.toUpperCase() }, admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, { name: newName(), levels: [99999999] }, admin.access)).status, 400);

  // the list sent replaces the old one
  const moved = await call("PATCH", `${ADMIN}${made.data.id}/`, { levels: [b, c] }, admin.access);
  assert.deepEqual(moved.data.levels, [b, c].sort((x, y) => x - y));
  // a change that is not about levels leaves them alone
  const renamed = await call("PATCH", `${ADMIN}${made.data.id}/`, { name_am: "" }, admin.access);
  assert.equal(renamed.data.name_am, null);
  assert.deepEqual(renamed.data.levels, [b, c].sort((x, y) => x - y));

  await call("PATCH", `${ADMIN}${made.data.id}/`, { is_active: false }, admin.access);
  const member = await signedIn();
  const inUse = (await call("GET", `/api/subjects/?level=${b}`, undefined, member.access)).data as Subject[];
  assert.equal(inUse.some((s) => s.id === made.data.id), false);
  assert.equal((await call("PATCH", `${ADMIN}999999/`, { name: "x" }, admin.access)).status, 404);
});
