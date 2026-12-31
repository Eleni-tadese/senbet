// Announcements and monthly contributions, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
type Ann = { id: number; title: string; state: string };
type Named = { id: number; name: string };

test("announcements: who writes them, who sees them, public ones on the website", async () => {
  const officer = await signedInWithRoles("CommunicationOfficer");
  const admin = await signedInWithRoles("SuperAdmin");
  const levels = (await call("GET", "/api/levels/", undefined, admin.access)).data as Named[];
  const g1 = levels.find((l) => l.name === "Grade 1")!.id;
  const inGrade = await signedIn();
  const other = await signedIn();
  await call("PATCH", `/api/admin-console/users/${inGrade.id}/`, { level: g1 }, admin.access);

  assert.equal((await call("POST", "/api/announcements/", { title: newName(), body: "x" }, other.access)).status, 403);
  assert.equal((await call("POST", "/api/announcements/", { title: newName() }, officer.access)).status, 400);
  assert.equal((await call("POST", "/api/announcements/", { title: newName(), body: "x", audience: "PUBLIC", level: g1 }, officer.access)).status, 400);
  const pub = (await call("POST", "/api/announcements/", { title: newName(), body: "public text", audience: "PUBLIC" }, officer.access)).data as Ann;
  const mem = (await call("POST", "/api/announcements/", { title: newName(), body: "members text" }, officer.access)).data as Ann;
  const grade = (await call("POST", "/api/announcements/", { title: newName(), body: "grade text", level: g1 }, officer.access)).data as Ann;
  const later = (await call("POST", "/api/announcements/", { title: newName(), body: "later", publish_at: "2150-01-01T00:00:00Z" }, officer.access)).data as Ann;
  assert.equal(later.state, "SCHEDULED");

  const ids = async (path: string, token?: string) => {
    const data = (await call("GET", path, undefined, token)).data;
    return ((Array.isArray(data) ? data : data.announcements) as Ann[]).map((a) => a.id);
  };
  // the website shows only public ones
  const site = await ids("/api/public/announcements/");
  assert.equal(site.includes(pub.id), true);
  assert.equal(site.includes(mem.id), false);
  // a member of the grade sees all three; another member does not see the grade's one; nobody sees the scheduled one
  const a = await ids("/api/announcements/", inGrade.access);
  assert.deepEqual([pub.id, mem.id, grade.id, later.id].map((id) => a.includes(id)), [true, true, true, false]);
  const b = await ids("/api/announcements/", other.access);
  assert.deepEqual([pub.id, mem.id, grade.id].map((id) => b.includes(id)), [true, true, false]);
  // the writer sees everything with ?all=1; a member asking for all still gets only their own view
  assert.equal((await ids("/api/announcements/?all=1", officer.access)).includes(later.id), true);
  assert.equal((await ids("/api/announcements/?all=1", other.access)).includes(later.id), false);

  // ended, not deleted
  assert.equal((await call("PATCH", `/api/announcements/${mem.id}/`, { end: true }, other.access)).status, 403);
  assert.equal((await call("PATCH", `/api/announcements/${mem.id}/`, { end: true }, officer.access)).data.state, "ENDED");
  assert.equal((await ids("/api/announcements/", other.access)).includes(mem.id), false);
  assert.equal((await call("DELETE", `/api/announcements/${mem.id}/`, undefined, officer.access)).status, 405);
});

test("contributions: the treasurer writes, once per month; a wrong one is cancelled, not deleted", async () => {
  const treasurer = await signedInWithRoles("Treasurer");
  const auditor = await signedInWithRoles("Auditor");
  const member = await signedIn();
  const other = await signedIn();
  const body = { user: member.id, year: 2099, month: 4, amount: 20, receipt_no: "R-1" };
  assert.equal((await call("GET", "/api/contributions/?year=2099&month=4", undefined, member.access)).status, 403);
  assert.equal((await call("POST", "/api/contributions/", body, member.access)).status, 403);
  assert.equal((await call("POST", "/api/contributions/", body, auditor.access)).status, 403); // the auditor only reads
  assert.equal((await call("POST", "/api/contributions/", { ...body, amount: 0 }, treasurer.access)).status, 400);
  const made = await call("POST", "/api/contributions/", body, treasurer.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.amount, 20);
  assert.equal((await call("POST", "/api/contributions/", body, treasurer.access)).status, 409); // once per month

  const book = (await call("GET", "/api/contributions/?year=2099&month=4", undefined, auditor.access)).data as { can_write: boolean; total: number; paid_count: number; rows: { user: { id: number }; paid: { amount: number } | null }[] };
  assert.equal(book.can_write, false);
  assert.equal(book.rows.find((r) => r.user.id === member.id)!.paid!.amount, 20);
  assert.equal(book.rows.find((r) => r.user.id === other.id)!.paid, null);
  assert.ok(book.total >= 20 && book.paid_count >= 1);

  // the member sees their own, not the other's
  assert.equal((await call("GET", "/api/contributions/mine/", undefined, member.access)).data.rows.length, 1);
  assert.equal((await call("GET", "/api/contributions/mine/", undefined, other.access)).data.rows.length, 0);

  // cancelled with a reason; then it can be written again
  assert.equal((await call("POST", `/api/contributions/${made.data.id}/void/`, {}, treasurer.access)).status, 400);
  assert.equal((await call("POST", `/api/contributions/${made.data.id}/void/`, { reason: "wrong member" }, auditor.access)).status, 403);
  assert.equal((await call("POST", `/api/contributions/${made.data.id}/void/`, { reason: "wrong amount" }, treasurer.access)).data.voided, true);
  assert.equal((await call("POST", `/api/contributions/${made.data.id}/void/`, { reason: "again" }, treasurer.access)).status, 409);
  assert.equal((await call("GET", "/api/contributions/mine/", undefined, member.access)).data.rows.length, 0);
  assert.equal((await call("POST", "/api/contributions/", { ...body, amount: 25 }, treasurer.access)).status, 201);
});
