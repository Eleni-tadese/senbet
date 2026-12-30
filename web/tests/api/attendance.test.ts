// Attendance at lessons, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
type Named = { id: number; name: string };
type Row = { user: { id: number; full_name: string }; status: string | null; note: string | null };
const PAST = "2026-12-20";
const FUTURE = "2027-08-30";

/** A grade with a teacher, two members and one past lesson. Each test uses its own grade name. */
async function setUp(gradeName: string) {
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const level = levels.find((l) => l.name === gradeName)!.id;
  const teacher = await signedIn();
  await call("POST", "/api/admin-console/teaching/", { level, teacher: teacher.id }, admin.access);
  const a = await signedIn();
  const b = await signedIn();
  for (const m of [a, b]) await call("PATCH", `/api/admin-console/users/${m.id}/`, { level }, admin.access);
  const lesson = (await call("POST", "/api/lessons/", { level, date: PAST, topic: newName() }, teacher.access)).data as { id: number };
  return { admin, level, teacher, a, b, lesson, path: `/api/lessons/${lesson.id}/attendance/` };
}
const mine = (rows: Row[], ...who: { id: number }[]) => rows.filter((r) => who.some((w) => w.id === r.user.id));

test("the teacher sees the grade's list and writes down the attendance; the lesson becomes taught", async () => {
  const { teacher, a, b, lesson, path } = await setUp("Grade 11");
  const before = await call("GET", path, undefined, teacher.access);
  assert.equal(before.status, 200);
  assert.equal(before.data.locked, null);
  const rows = mine(before.data.rows, a, b);
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => r.status === null));
  assert.equal("email" in rows[0].user, false);

  const saved = await call("PUT", path, { entries: [{ user: a.id, status: "PRESENT" }, { user: b.id, status: "ABSENT", note: "sick" }] }, teacher.access);
  assert.equal(saved.status, 200);
  assert.equal(saved.data.lesson.status, "TAUGHT");
  assert.equal(mine(saved.data.rows, b)[0].note, "sick");
  assert.ok(saved.data.summary.present >= 1 && saved.data.summary.absent >= 1);
  assert.equal((await sql(`SELECT "status" FROM "lessons" WHERE "id" = $1`, [lesson.id]))[0].status, "TAUGHT");
  assert.equal((await sql(`SELECT "recorded_by_id" FROM "lesson_attendance" WHERE "lesson_id" = $1 AND "user_id" = $2`, [lesson.id, a.id]))[0].recorded_by_id, teacher.id);

  // correcting later changes the same row, it does not add one
  await call("PUT", path, { entries: [{ user: b.id, status: "EXCUSED", note: "" }] }, teacher.access);
  const after = await sql(`SELECT "status", "note" FROM "lesson_attendance" WHERE "lesson_id" = $1 AND "user_id" = $2`, [lesson.id, b.id]);
  assert.deepEqual(after, [{ status: "EXCUSED", note: null }]);
  // the list of lessons tells the teacher that two were written down
  const list = (await call("GET", `/api/lessons/?level=${(await sql(`SELECT "level_id" FROM "lessons" WHERE "id" = $1`, [lesson.id]))[0].level_id}`, undefined, teacher.access)).data as { id: number; attendance_taken: number }[];
  assert.equal(list.find((l) => l.id === lesson.id)!.attendance_taken, 2);
});

test("attendance is never taken before the day of the lesson, by anyone", async () => {
  const { admin, level, teacher, a } = await setUp("Grade 12");
  const future = (await call("POST", "/api/lessons/", { level, date: FUTURE, topic: newName() }, teacher.access)).data as { id: number };
  const path = `/api/lessons/${future.id}/attendance/`;
  assert.ok((await call("GET", path, undefined, teacher.access)).data.locked);
  for (const who of [teacher, admin]) {
    assert.equal((await call("PUT", path, { entries: [{ user: a.id, status: "PRESENT" }] }, who.access)).status, 400);
  }
  assert.equal((await sql(`SELECT count(*)::int AS n FROM "lesson_attendance" WHERE "lesson_id" = $1`, [future.id]))[0].n, 0);
  // and not for a lesson that did not take place
  const skipped = (await call("POST", "/api/lessons/", { level, date: PAST, topic: newName(), status: "SKIPPED" }, teacher.access)).data as { id: number };
  assert.equal((await call("PUT", `/api/lessons/${skipped.id}/attendance/`, { entries: [{ user: a.id, status: "PRESENT" }] }, teacher.access)).status, 400);
});

test("only the teacher of the lesson (or a manager) takes its attendance", async () => {
  const { a, b, path } = await setUp("Grade 8");
  const otherTeacher = await signedInWithRoles("Teacher");
  for (const who of [a, otherTeacher]) {
    assert.equal((await call("GET", path, undefined, who.access)).status, 403);
    assert.equal((await call("PUT", path, { entries: [{ user: b.id, status: "PRESENT" }] }, who.access)).status, 403);
  }
  assert.equal((await call("GET", path)).status, 401);
  const head = await signedInWithRoles("EducationHead");
  assert.equal((await call("GET", path, undefined, head.access)).status, 200);
  assert.equal((await call("GET", "/api/lessons/99999999/attendance/", undefined, head.access)).status, 404);
});

test("a bad list changes nothing", async () => {
  const { teacher, a, b, lesson, path } = await setUp("Grade 2");
  const stranger = await signedIn(); // not in this grade
  assert.equal((await call("PUT", path, { entries: [{ user: a.id, status: "PRESENT" }, { user: stranger.id, status: "PRESENT" }] }, teacher.access)).status, 400);
  assert.equal((await call("PUT", path, { entries: [{ user: a.id, status: "PRESENT" }, { user: b.id, status: "MAYBE" }] }, teacher.access)).status, 400);
  assert.equal((await call("PUT", path, { entries: [] }, teacher.access)).status, 400);
  assert.equal((await sql(`SELECT count(*)::int AS n FROM "lesson_attendance" WHERE "lesson_id" = $1`, [lesson.id]))[0].n, 0);
  assert.equal((await sql(`SELECT "status" FROM "lessons" WHERE "id" = $1`, [lesson.id]))[0].status, "PLANNED");
});

test("a lesson with attendance keeps its day and stays taught", async () => {
  const { teacher, a, lesson, path } = await setUp("Grade 1");
  await call("PUT", path, { entries: [{ user: a.id, status: "LATE" }] }, teacher.access);
  assert.equal((await call("PATCH", `/api/lessons/${lesson.id}/`, { status: "PLANNED" }, teacher.access)).status, 400);
  assert.equal((await call("PATCH", `/api/lessons/${lesson.id}/`, { date: "2026-12-13" }, teacher.access)).status, 400);
  assert.equal((await call("DELETE", `/api/lessons/${lesson.id}/`, undefined, teacher.access)).status, 400);
  // the topic can still be corrected
  assert.equal((await call("PATCH", `/api/lessons/${lesson.id}/`, { topic: newName() }, teacher.access)).status, 200);
});
