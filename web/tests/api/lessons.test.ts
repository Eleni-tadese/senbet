// Lessons, on the test database. Test lessons have a topic that starts with the test prefix.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
type Named = { id: number; name: string };
const PAST = "2026-12-20"; // inside the school year 2019, before today
const FUTURE = "2027-08-30"; // inside the school year 2019, after today

async function setUp() {
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const subjects = (await call("GET", "/api/subjects/", undefined, admin.access)).data as Named[];
  const level = (name: string) => levels.find((l) => l.name === name)!.id;
  const subject = (name: string) => subjects.find((s) => s.name === name)!.id;
  const teach = async (who: { id: number }, levelName: string, subjectName?: string) =>
    call("POST", "/api/admin-console/teaching/", { level: level(levelName), subject: subjectName ? subject(subjectName) : null, teacher: who.id }, admin.access);
  return { admin, level, subject, teach };
}

test("a teacher adds, changes and marks the lessons of the grade they teach", async () => {
  const { level, teach } = await setUp();
  const teacher = await signedIn();
  await teach(teacher, "Grade 5");
  const topic = newName();
  const made = await call("POST", "/api/lessons/", { level: level("Grade 5"), date: PAST, topic, start_time: "08:30" }, teacher.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.status, "PLANNED");
  assert.equal(made.data.teacher.id, teacher.id); // the teacher who adds it is the teacher of the lesson
  assert.equal(made.data.level.name, "Grade 5");
  assert.equal(made.data.date, PAST);

  const taught = await call("PATCH", `/api/lessons/${made.data.id}/`, { status: "TAUGHT", note: "Went well." }, teacher.access);
  assert.equal(taught.data.status, "TAUGHT");
  assert.equal(taught.data.note, "Went well.");
  assert.equal(taught.data.topic, topic);

  const list = (await call("GET", `/api/lessons/?level=${level("Grade 5")}`, undefined, teacher.access)).data as { id: number; can_edit: boolean }[];
  assert.ok(list.some((l) => l.id === made.data.id && l.can_edit));
  // a taught lesson is a record: it cannot be removed
  assert.equal((await call("DELETE", `/api/lessons/${made.data.id}/`, undefined, teacher.access)).status, 400);
});

test("nothing is marked as taught before its day", async () => {
  const { level, teach } = await setUp();
  const teacher = await signedIn();
  await teach(teacher, "Grade 6");
  assert.equal((await call("POST", "/api/lessons/", { level: level("Grade 6"), date: FUTURE, topic: newName(), status: "TAUGHT" }, teacher.access)).status, 400);
  const planned = await call("POST", "/api/lessons/", { level: level("Grade 6"), date: FUTURE, topic: newName() }, teacher.access);
  assert.equal(planned.status, 201);
  assert.equal((await call("PATCH", `/api/lessons/${planned.data.id}/`, { status: "TAUGHT" }, teacher.access)).status, 400);
  assert.equal((await call("PATCH", `/api/lessons/${planned.data.id}/`, { status: "SKIPPED" }, teacher.access)).status, 200);
  // a planned lesson made by mistake can be removed
  const mistake = await call("POST", "/api/lessons/", { level: level("Grade 6"), date: FUTURE, topic: newName() }, teacher.access);
  assert.equal((await call("DELETE", `/api/lessons/${mistake.data.id}/`, undefined, teacher.access)).status, 204);
  assert.equal((await call("GET", `/api/lessons/${mistake.data.id}/`, undefined, teacher.access)).status, 404);
});

test("a teacher of one subject stays inside that subject; others cannot write at all", async () => {
  const { admin, level, subject, teach } = await setUp();
  const geez = await signedIn();
  await teach(geez, "Grade 7", "Ge'ez");
  const lvl = level("Grade 7");
  assert.equal((await call("POST", "/api/lessons/", { level: lvl, subject: subject("Ge'ez"), date: PAST, topic: newName() }, geez.access)).status, 201);
  assert.equal((await call("POST", "/api/lessons/", { level: lvl, subject: subject("Church order"), date: PAST, topic: newName() }, geez.access)).status, 403);
  assert.equal((await call("POST", "/api/lessons/", { level: lvl, date: PAST, topic: newName() }, geez.access)).status, 403);
  assert.equal((await call("POST", "/api/lessons/", { level: level("Grade 8"), subject: subject("Ge'ez"), date: PAST, topic: newName() }, geez.access)).status, 403);

  const other = await call("POST", "/api/lessons/", { level: lvl, subject: subject("Church order"), date: PAST, topic: newName() }, admin.access);
  assert.equal(other.status, 201);
  assert.equal(other.data.teacher, null); // an administrator who does not teach the level is not made its teacher
  assert.equal((await call("PATCH", `/api/lessons/${other.data.id}/`, { topic: newName() }, geez.access)).status, 403);
  // the Ge'ez teacher sees the whole level's lessons, but may edit only their own subject's
  const list = (await call("GET", `/api/lessons/?level=${lvl}`, undefined, geez.access)).data as { id: number; can_edit: boolean }[];
  assert.equal(list.find((l) => l.id === other.data.id)!.can_edit, false);

  // the role alone, without an assignment, is not enough
  const noGrade = await signedInWithRoles("Teacher");
  assert.equal((await call("POST", "/api/lessons/", { level: lvl, date: PAST, topic: newName() }, noGrade.access)).status, 403);
  assert.equal((await call("GET", `/api/lessons/?level=${lvl}`, undefined, noGrade.access)).status, 403);
});

test("a member sees the lessons of their own grade only, and cannot change them", async () => {
  const { admin, level, teach } = await setUp();
  const teacher = await signedIn();
  await teach(teacher, "Grade 9");
  const lesson = await call("POST", "/api/lessons/", { level: level("Grade 9"), date: PAST, topic: newName() }, teacher.access);
  const member = await signedIn();
  assert.equal((await call("GET", `/api/lessons/?level=${level("Grade 9")}`, undefined, member.access)).status, 403);
  await call("PATCH", `/api/admin-console/users/${member.id}/`, { level: level("Grade 9") }, admin.access);
  const mine = await call("GET", `/api/lessons/?level=${level("Grade 9")}`, undefined, member.access);
  assert.equal(mine.status, 200);
  assert.ok((mine.data as { id: number; can_edit: boolean }[]).some((l) => l.id === lesson.data.id && !l.can_edit));
  assert.equal((await call("GET", `/api/lessons/?level=${level("Grade 10")}`, undefined, member.access)).status, 403);
  assert.equal((await call("PATCH", `/api/lessons/${lesson.data.id}/`, { topic: "Hacked" }, member.access)).status, 403);
  assert.equal((await call("DELETE", `/api/lessons/${lesson.data.id}/`, undefined, member.access)).status, 403);
  assert.equal((await call("GET", "/api/lessons/")).status, 401);
});

test("the day, the subject and the level are checked", async () => {
  const { level, subject, teach } = await setUp();
  const teacher = await signedIn();
  await teach(teacher, "Grade 1");
  const lvl = level("Grade 1");
  assert.equal((await call("POST", "/api/lessons/", { level: lvl, date: "2031-01-01", topic: newName() }, teacher.access)).status, 400); // outside every school year
  assert.equal((await call("POST", "/api/lessons/", { level: lvl, subject: subject("Church history"), date: PAST, topic: newName() }, teacher.access)).status, 400); // not taught in grade 1
  assert.equal((await call("POST", "/api/lessons/", { level: lvl, date: PAST, topic: "" }, teacher.access)).status, 400);
  const made = await call("POST", "/api/lessons/", { level: lvl, date: PAST, topic: newName() }, teacher.access);
  assert.equal((await call("PATCH", `/api/lessons/${made.data.id}/`, { level: level("Grade 2") }, teacher.access)).status, 400);
  assert.equal((await sql(`SELECT "year" FROM "academic_years" WHERE "id" = $1`, [made.data.year]))[0].year, 2019);
});
