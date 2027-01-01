// Handing over a case, correcting a year result, certificates and the password reset, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
type Named = { id: number; name: string };
const levelOf = async (id: number) => (await sql(`SELECT "level_id" FROM "member_profiles" WHERE "user_id" = $1`, [id]))[0]?.level_id;

test("a follow-up case is handed to another servant, never to someone without the role", async () => {
  const care = await signedInWithRoles("MemberAffairs");
  const second = await signedInWithRoles("MemberAffairs");
  const member = await signedIn();
  const c = (await call("POST", "/api/followup/cases/", { user: member.id }, care.access)).data as { id: number; assigned_to: { id: number } };
  assert.equal(c.assigned_to.id, care.id);
  assert.equal((await call("GET", "/api/followup/servants/", undefined, member.access)).status, 403);
  const servants = (await call("GET", "/api/followup/servants/", undefined, care.access)).data as { id: number }[];
  assert.ok(servants.some((s) => s.id === second.id) && !servants.some((s) => s.id === member.id));
  assert.equal((await call("PATCH", `/api/followup/cases/${c.id}/`, { assigned_to: member.id }, care.access)).status, 400);
  const moved = await call("PATCH", `/api/followup/cases/${c.id}/`, { assigned_to: second.id }, care.access);
  assert.equal(moved.status, 200);
  assert.equal(moved.data.assigned_to.id, second.id);
});

test("a wrong year result is corrected: the member moves back, and the row says it was corrected", async () => {
  const head = await signedInWithRoles("EducationHead");
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const level = levels.find((l) => l.name === "Grade 3")!.id;
  const next = levels.find((l) => l.name === "Grade 4")!.id;
  const member = await signedIn();
  await call("PATCH", `/api/admin-console/users/${member.id}/`, { level }, admin.access);
  const done = await call("POST", "/api/admin-console/promotion/", { level, decisions: [{ user: member.id, outcome: "PASSED" }] }, head.access);
  const row = (done.data.decided as { id: number; user: { id: number }; corrected: boolean }[]).find((d) => d.user.id === member.id)!;
  assert.equal(row.corrected, false);
  assert.equal(await levelOf(member.id), next);

  assert.equal((await call("PATCH", `/api/admin-console/promotion/${row.id}/`, {}, member.access)).status, 403);
  const fixed = await call("PATCH", `/api/admin-console/promotion/${row.id}/`, {}, head.access);
  assert.equal(fixed.status, 200);
  assert.equal(fixed.data.outcome, "REPEAT");
  assert.equal(await levelOf(member.id), level); // back in the old grade
  // and the other way again
  assert.equal((await call("PATCH", `/api/admin-console/promotion/${row.id}/`, {}, head.access)).data.outcome, "PASSED");
  assert.equal(await levelOf(member.id), next);
  // moved by hand since: the correction is refused
  await call("PATCH", `/api/admin-console/users/${member.id}/`, { level: levels.find((l) => l.name === "Grade 9")!.id }, admin.access);
  assert.equal((await call("PATCH", `/api/admin-console/promotion/${row.id}/`, {}, head.access)).status, 409);
});

test("certificates are written down by the education head; the member sees their own; the diocese exam is a kind of test", async () => {
  const head = await signedInWithRoles("EducationHead");
  const member = await signedIn({ first_name: "Zzcert", last_name: "Holder" });
  const other = await signedIn();
  const number = newName();
  const body = { user: member.id, title: "Grade 12 completion", number, issuer: "Diocese", issued_on: "2026-12-20" };
  assert.equal((await call("POST", "/api/certificates/", body, member.access)).status, 403);
  assert.equal((await call("POST", "/api/certificates/", { ...body, number: "" }, head.access)).status, 400);
  assert.equal((await call("POST", "/api/certificates/", body, head.access)).status, 201);
  assert.equal((await call("POST", "/api/certificates/", body, head.access)).status, 400); // the same number from the same issuer
  assert.ok((await call("GET", "/api/certificates/members/?q=zzcert", undefined, head.access)).data.some((m: { id: number }) => m.id === member.id));
  assert.equal((await call("GET", "/api/certificates/members/?q=zzcert", undefined, member.access)).status, 403);
  assert.equal((await call("GET", "/api/marks/mine/", undefined, member.access)).data.certificates[0].number, number);
  assert.equal((await call("GET", "/api/marks/mine/", undefined, other.access)).data.certificates.length, 0);

  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const made = await call("POST", "/api/assessments/", { level: levels.find((l) => l.name === "Grade 8")!.id, kind: "DIOCESE_EXAM", title: newName(), date: "2026-12-20", max_score: 100 }, head.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.kind, "DIOCESE_EXAM");
});

test("the administrator gives a new password to someone who forgot theirs", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const head = await signedInWithRoles("EducationHead");
  const member = await signedIn();
  assert.equal((await call("POST", `/api/admin-console/users/${member.id}/reset-password/`, {}, head.access)).status, 403);
  const reset = await call("POST", `/api/admin-console/users/${member.id}/reset-password/`, {}, admin.access);
  assert.equal(reset.status, 200);
  const fresh = reset.data.temporary_password as string;
  assert.equal(fresh.length, 12);
  assert.equal((await call("POST", "/auth/jwt/create/", { username: member.email, password: "Good-pass-2026" })).status, 401); // the old one no longer works
  assert.equal((await call("POST", "/auth/jwt/create/", { username: member.email, password: fresh })).status, 200);
});
