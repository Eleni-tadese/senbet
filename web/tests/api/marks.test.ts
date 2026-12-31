// Tests and marks, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
type Named = { id: number; name: string };
type Sheet = { locked: string | null; rows: { user: { id: number }; score: number | null }[] };

async function grade(name: string) {
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const level = levels.find((l) => l.name === name)!.id;
  const teacher = await signedIn();
  await call("POST", "/api/admin-console/teaching/", { level, teacher: teacher.id }, admin.access);
  const [abel, sara] = [await signedIn(), await signedIn()];
  for (const m of [abel, sara]) await call("PATCH", `/api/admin-console/users/${m.id}/`, { level }, admin.access);
  return { admin, level, teacher, abel, sara };
}

test("only who teaches the grade adds tests and writes marks", async () => {
  const { level, teacher, abel } = await grade("Grade 5");
  const stranger = await signedInWithRoles("Teacher");
  const body = { level, kind: "QUIZ", title: newName(), date: "2026-12-20", max_score: 10 };
  assert.equal((await call("POST", "/api/assessments/", body)).status, 401);
  assert.equal((await call("POST", "/api/assessments/", body, abel.access)).status, 403);
  assert.equal((await call("POST", "/api/assessments/", body, stranger.access)).status, 403);
  assert.equal((await call("GET", `/api/assessments/?level=${level}`, undefined, abel.access)).status, 403);
  assert.equal((await call("POST", "/api/assessments/", { ...body, max_score: 0 }, teacher.access)).status, 400);
  const made = await call("POST", "/api/assessments/", body, teacher.access);
  assert.equal(made.status, 201);
  assert.equal((await call("GET", `/api/assessments/${made.data.id}/marks/`, undefined, abel.access)).status, 403);
  assert.equal((await call("PUT", `/api/assessments/${made.data.id}/marks/`, { entries: [{ user: abel.id, score: 9 }] }, stranger.access)).status, 403);
  const list = (await call("GET", `/api/assessments/?level=${level}`, undefined, teacher.access)).data as { id: number; marked: number }[];
  assert.equal(list.find((a) => a.id === made.data.id)!.marked, 0);
});

test("scores are written and corrected; a member sees only their own marks and percent", async () => {
  const { level, teacher, abel, sara } = await grade("Grade 6");
  const quiz = (await call("POST", "/api/assessments/", { level, kind: "QUIZ", title: newName(), date: "2026-12-13", max_score: 10 }, teacher.access)).data as { id: number };
  const exam = (await call("POST", "/api/assessments/", { level, kind: "EXAM", title: newName(), date: "2026-12-20", max_score: 50 }, teacher.access)).data as { id: number };
  assert.equal((await call("PUT", `/api/assessments/${quiz.id}/marks/`, { entries: [{ user: abel.id, score: 11 }] }, teacher.access)).status, 400); // above the highest
  const saved = await call("PUT", `/api/assessments/${quiz.id}/marks/`, { entries: [{ user: abel.id, score: 8 }, { user: sara.id, score: 6.5 }] }, teacher.access);
  assert.equal(saved.status, 200);
  assert.equal((saved.data as Sheet).rows.find((r) => r.user.id === sara.id)!.score, 6.5);
  await call("PUT", `/api/assessments/${exam.id}/marks/`, { entries: [{ user: abel.id, score: 30 }] }, teacher.access);
  // corrected in place
  await call("PUT", `/api/assessments/${quiz.id}/marks/`, { entries: [{ user: sara.id, score: 7 }] }, teacher.access);

  const mine = (await call("GET", "/api/marks/mine/", undefined, abel.access)).data as { percent: number; rows: { score: number }[] };
  assert.equal(mine.rows.length, 2);
  assert.equal(mine.percent, 63.3); // 38 of 60
  const hers = (await call("GET", "/api/marks/mine/", undefined, sara.access)).data as { percent: number; rows: { score: number }[] };
  assert.equal(hers.rows.length, 1);
  assert.equal(hers.rows[0].score, 7);
  assert.equal(hers.percent, 70);

  // a test with marks is not removed, and its highest score cannot go below a given score
  assert.equal((await call("DELETE", `/api/assessments/${quiz.id}/`, undefined, teacher.access)).status, 409);
  assert.equal((await call("PATCH", `/api/assessments/${quiz.id}/`, { max_score: 7 }, teacher.access)).status, 400);
  assert.equal((await call("PATCH", `/api/assessments/${quiz.id}/`, { max_score: 20 }, teacher.access)).data.max_score, 20);
});

test("marks are not written before the day of the test; an unmarked test can be removed", async () => {
  const { level, teacher, abel } = await grade("Grade 9");
  const later = (await call("POST", "/api/assessments/", { level, kind: "EXAM", title: newName(), date: "2027-06-01", max_score: 100 }, teacher.access)).data as { id: number };
  const sheet = (await call("GET", `/api/assessments/${later.id}/marks/`, undefined, teacher.access)).data as Sheet;
  assert.match(sheet.locked!, /before the day/);
  assert.equal((await call("PUT", `/api/assessments/${later.id}/marks/`, { entries: [{ user: abel.id, score: 50 }] }, teacher.access)).status, 400);
  assert.equal((await call("DELETE", `/api/assessments/${later.id}/`, undefined, teacher.access)).status, 204);
});
