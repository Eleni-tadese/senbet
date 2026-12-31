// The end of the school year: passed or repeat, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
type Named = { id: number; name: string };
type List = { pass_mark: number; next_level: Named | null; members: { user: { id: number }; percent: number | null; proposal: string | null }[]; decided: { user: { id: number }; outcome: string; next_level: Named | null }[] };
const levelOf = async (id: number) => (await sql(`SELECT "level_id" FROM "member_profiles" WHERE "user_id" = $1`, [id]))[0]?.level_id;

test("only the administrator and the education head decide the year's results", async () => {
  assert.equal((await call("GET", "/api/admin-console/promotion/?level=1")).status, 401);
  for (const role of ["Teacher", "Chairperson", "MemberAffairs"]) {
    const who = await signedInWithRoles(role);
    assert.equal((await call("GET", "/api/admin-console/promotion/?level=1", undefined, who.access)).status, 403, role);
    assert.equal((await call("POST", "/api/admin-console/promotion/", { level: 1, decisions: [] }, who.access)).status, 403, role);
  }
});

test("the marks suggest the result; passing moves the member up; a year is decided once", async () => {
  const head = await signedInWithRoles("EducationHead");
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const level = levels.find((l) => l.name === "Grade 11")!.id;
  const next = levels.find((l) => l.name === "Grade 12")!.id;
  const teacher = await signedIn();
  await call("POST", "/api/admin-console/teaching/", { level, teacher: teacher.id }, admin.access);
  const [good, weak, unmarked] = [await signedIn(), await signedIn(), await signedIn()];
  for (const m of [good, weak, unmarked]) await call("PATCH", `/api/admin-console/users/${m.id}/`, { level }, admin.access);
  const exam = (await call("POST", "/api/assessments/", { level, kind: "EXAM", title: newName(), date: "2026-12-20", max_score: 100 }, teacher.access)).data as { id: number };
  await call("PUT", `/api/assessments/${exam.id}/marks/`, { entries: [{ user: good.id, score: 82 }, { user: weak.id, score: 41 }] }, teacher.access);

  const path = `/api/admin-console/promotion/?level=${level}`;
  const list = (await call("GET", path, undefined, head.access)).data as List;
  assert.equal(list.pass_mark, 60);
  assert.equal(list.next_level!.id, next);
  const row = (l: List, who: { id: number }) => l.members.find((m) => m.user.id === who.id);
  assert.equal(row(list, good)!.proposal, "PASSED");
  assert.equal(row(list, weak)!.proposal, "REPEAT");
  assert.equal(row(list, unmarked)!.proposal, null);
  // a higher pass mark changes the suggestion
  assert.equal(row((await call("GET", path + "&pass=90", undefined, head.access)).data as List, good)!.proposal, "REPEAT");

  // bad lists change nothing
  assert.equal((await call("POST", "/api/admin-console/promotion/", { level, decisions: [{ user: good.id, outcome: "MAYBE" }] }, head.access)).status, 400);
  assert.equal((await call("POST", "/api/admin-console/promotion/", { level, decisions: [{ user: head.id, outcome: "PASSED" }] }, head.access)).status, 400);

  const done = await call("POST", "/api/admin-console/promotion/", { level, decisions: [{ user: good.id, outcome: "PASSED" }, { user: weak.id, outcome: "REPEAT" }] }, head.access);
  assert.equal(done.status, 200);
  const after = done.data as List;
  assert.equal(row(after, good), undefined);
  assert.equal(row(after, unmarked)!.proposal, null); // still waiting
  assert.equal(after.decided.find((d) => d.user.id === good.id)!.next_level!.id, next);
  assert.equal(after.decided.find((d) => d.user.id === weak.id)!.outcome, "REPEAT");
  assert.equal(await levelOf(good.id), next); // moved up
  assert.equal(await levelOf(weak.id), level); // stays

  // decided once: not again in the old grade, and not in the new grade in the same year
  assert.equal((await call("POST", "/api/admin-console/promotion/", { level, decisions: [{ user: weak.id, outcome: "PASSED" }] }, head.access)).status, 400);
  const upper = (await call("GET", `/api/admin-console/promotion/?level=${next}`, undefined, head.access)).data as List;
  assert.equal(upper.members.some((m) => m.user.id === good.id), false);

  // the member sees how the year ended
  const mine = (await call("GET", "/api/marks/mine/", undefined, good.access)).data as { results: { outcome: string; percent: number; next_level: Named }[] };
  assert.equal(mine.results[0].outcome, "PASSED");
  assert.equal(mine.results[0].percent, 82);
  assert.equal(mine.results[0].next_level.id, next);
});
