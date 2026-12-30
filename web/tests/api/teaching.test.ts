// Who teaches what, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
const ADMIN = "/api/admin-console/teaching/";
type Named = { id: number; name: string };
const rolesOf = async (id: number) =>
  (await sql(`SELECT r."name" FROM "user_roles" ur JOIN "roles" r ON r."id" = ur."role_id" WHERE ur."user_id" = $1 ORDER BY 1`, [id])).map((r) => r.name);

async function setUp() {
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const subjects = (await call("GET", "/api/subjects/", undefined, admin.access)).data as (Named & { levels: number[] })[];
  const level = (name: string) => levels.find((l) => l.name === name)!.id;
  const subject = (name: string) => subjects.find((s) => s.name === name)!.id;
  return { admin, level, subject };
}

test("only the system administrator and the education head decide who teaches", async () => {
  const { level } = await setUp();
  const member = await signedIn();
  for (const role of ["Teacher", "Chairperson"]) {
    const who = await signedInWithRoles(role);
    assert.equal((await call("GET", ADMIN, undefined, who.access)).status, 403, role);
    assert.equal((await call("POST", ADMIN, { level: level("Grade 1"), teacher: member.id }, who.access)).status, 403, role);
  }
  const head = await signedInWithRoles("EducationHead");
  assert.equal((await call("GET", ADMIN, undefined, head.access)).status, 200);
});

test("a teacher is given a whole level or one subject, gets the Teacher role by itself, and keeps it", async () => {
  const { admin, level, subject } = await setUp();
  const teacher = await signedIn();
  assert.deepEqual((await call("GET", "/api/teaching/mine/", undefined, teacher.access)).data, []);

  const whole = await call("POST", ADMIN, { level: level("Grade 3"), teacher: teacher.id }, admin.access);
  assert.equal(whole.status, 201);
  assert.equal(whole.data.subject, null);
  assert.equal(whole.data.level.name, "Grade 3");
  assert.equal("email" in whole.data.teacher, false);
  assert.deepEqual(await rolesOf(teacher.id), ["Teacher"]);

  const one = await call("POST", ADMIN, { level: level("Grade 4"), subject: subject("Ge'ez"), teacher: teacher.id }, admin.access);
  assert.equal(one.status, 201);
  assert.equal(one.data.subject.name, "Ge'ez");

  // the same assignment twice is refused, with or without a subject
  assert.equal((await call("POST", ADMIN, { level: level("Grade 3"), teacher: teacher.id }, admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, { level: level("Grade 4"), subject: subject("Ge'ez"), teacher: teacher.id }, admin.access)).status, 400);

  const mine = (await call("GET", "/api/teaching/mine/", undefined, teacher.access)).data as { level: Named }[];
  assert.deepEqual(mine.map((m) => m.level.name), ["Grade 3", "Grade 4"]);
  const all = (await call("GET", ADMIN, undefined, admin.access)).data as { teacher: { id: number } }[];
  assert.equal(all.filter((a) => a.teacher.id === teacher.id).length, 2);

  // taking the assignments away does not take the role away: the person stays in the list of teachers
  assert.equal((await call("DELETE", `${ADMIN}${whole.data.id}/`, undefined, admin.access)).status, 204);
  assert.equal((await call("DELETE", `${ADMIN}${one.data.id}/`, undefined, admin.access)).status, 204);
  assert.deepEqual(await rolesOf(teacher.id), ["Teacher"]);
  assert.deepEqual((await call("GET", "/api/teaching/mine/", undefined, teacher.access)).data, []);
  // the administrator's list of people with the Teacher role still has them
  const teachers = await call("GET", `/api/admin-console/users/?role=Teacher&search=${encodeURIComponent(teacher.email)}`, undefined, admin.access);
  assert.equal(teachers.data.count, 1);
  assert.equal((await call("DELETE", `${ADMIN}${one.data.id}/`, undefined, admin.access)).status, 404);
});

test("the subject must be taught in that level; the person and the level must be in use", async () => {
  const { admin, level, subject } = await setUp();
  const teacher = await signedIn();
  // church history is not taught in grade 1, and no subject is taught in pre-school
  assert.equal((await call("POST", ADMIN, { level: level("Grade 1"), subject: subject("Church history"), teacher: teacher.id }, admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, { level: level("Pre-school A"), subject: subject("Ge'ez"), teacher: teacher.id }, admin.access)).status, 400);
  // but a whole pre-school class can have a teacher
  const pre = await call("POST", ADMIN, { level: level("Pre-school A"), teacher: teacher.id }, admin.access);
  assert.equal(pre.status, 201);
  await call("DELETE", `${ADMIN}${pre.data.id}/`, undefined, admin.access);

  assert.equal((await call("POST", ADMIN, { level: 99999999, teacher: teacher.id }, admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, { level: level("Grade 1"), teacher: 99999999 }, admin.access)).status, 400);
  await sql(`UPDATE "users" SET "is_active" = false WHERE "id" = $1`, [teacher.id]);
  assert.equal((await call("POST", ADMIN, { level: level("Grade 1"), teacher: teacher.id }, admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, {}, admin.access)).status, 400);
});
