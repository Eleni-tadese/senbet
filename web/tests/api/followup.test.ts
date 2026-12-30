// The list of members who need a follow-up, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
type Named = { id: number; name: string };
type Risk = { user: { id: number; full_name: string; guardian_phone: string | null }; absences: number; last_came: string | null; recent: unknown[] };
const DAYS = ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"]; // oldest first

test("only Member Affairs and the chairperson see the list", async () => {
  assert.equal((await call("GET", "/api/followup/at-risk/")).status, 401);
  for (const role of ["Teacher", "SuperAdmin", "EducationHead"]) {
    const who = await signedInWithRoles(role);
    assert.equal((await call("GET", "/api/followup/at-risk/", undefined, who.access)).status, 403, role);
  }
  assert.equal((await call("GET", "/api/followup/at-risk/", undefined, (await signedIn()).access)).status, 403);
  assert.equal((await call("GET", "/api/followup/at-risk/", undefined, (await signedInWithRoles("Chairperson")).access)).status, 200);
});

test("a member who missed three lessons in a row is on the list; one who came is not", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const care = await signedInWithRoles("MemberAffairs");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const level = levels.find((l) => l.name === "Grade 4")!.id;
  const teacher = await signedIn();
  await call("POST", "/api/admin-console/teaching/", { level, teacher: teacher.id }, admin.access);
  const [gone, back, excused] = [await signedIn(), await signedIn(), await signedIn()];
  for (const m of [gone, back, excused]) await call("PATCH", `/api/admin-console/users/${m.id}/`, { level }, admin.access);
  await call("PATCH", "/api/student/profiles/me/", { guardian_name: "Tesfaye", guardian_phone: "0911223344" }, gone.access);

  // gone: came, then absent three times. back: absent three times, then came. excused: absent, excused, absent, absent.
  const plan: Record<string, string[]> = {
    [gone.id]: ["PRESENT", "ABSENT", "ABSENT", "ABSENT"],
    [back.id]: ["ABSENT", "ABSENT", "ABSENT", "PRESENT"],
    [excused.id]: ["ABSENT", "EXCUSED", "ABSENT", "ABSENT"],
  };
  for (let i = 0; i < DAYS.length; i++) {
    const lesson = (await call("POST", "/api/lessons/", { level, date: DAYS[i], topic: newName() }, teacher.access)).data as { id: number };
    const entries = [gone, back, excused].map((m) => ({ user: m.id, status: plan[m.id][i] }));
    assert.equal((await call("PUT", `/api/lessons/${lesson.id}/attendance/`, { entries }, teacher.access)).status, 200);
  }

  const list = (await call("GET", "/api/followup/at-risk/", undefined, care.access)).data as { threshold: number; members: Risk[] };
  assert.equal(list.threshold, 3);
  const find = (who: { id: number }) => list.members.find((m) => m.user.id === who.id);
  assert.equal(find(gone)!.absences, 3);
  assert.equal(find(gone)!.last_came, "2026-12-06");
  assert.equal(find(gone)!.user.guardian_phone, "+251911223344");
  assert.equal(find(gone)!.recent.length, 4);
  assert.equal(find(back), undefined); // came to the newest lesson
  assert.equal(find(excused)!.absences, 3); // the excused one is skipped, not counted, and does not end the run
  assert.equal(find(excused)!.last_came, null);

  // a higher number shortens the list; a lower one is never below 2
  const four = (await call("GET", "/api/followup/at-risk/?n=4", undefined, care.access)).data as { members: Risk[] };
  assert.equal(four.members.some((m) => m.user.id === gone.id), false);
  assert.equal(((await call("GET", "/api/followup/at-risk/?n=1", undefined, care.access)).data as { threshold: number }).threshold, 2);
});
