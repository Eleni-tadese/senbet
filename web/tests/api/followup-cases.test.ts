// Follow-up cases, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
type Case = { id: number; status: string; reason: string; tries: number; reached: number; member: { id: number; status: string }; actions: { kind: string; note: string | null }[]; closing_note: string | null };
const statusOf = async (id: number) => (await sql(`SELECT "status" FROM "member_profiles" WHERE "user_id" = $1`, [id]))[0]?.status;

test("cases are private to Member Affairs and the chairperson", async () => {
  assert.equal((await call("GET", "/api/followup/cases/")).status, 401);
  for (const role of ["SuperAdmin", "Teacher", "Counselor"]) {
    const who = await signedInWithRoles(role);
    assert.equal((await call("GET", "/api/followup/cases/", undefined, who.access)).status, 403, role);
    assert.equal((await call("POST", "/api/followup/cases/", { user: who.id }, who.access)).status, 403, role);
    assert.equal((await call("GET", "/api/followup/cases/1/", undefined, who.access)).status, 403, role);
    assert.equal((await call("POST", "/api/followup/cases/1/actions/", { kind: "CALL" }, who.access)).status, 403, role);
  }
});

test("opening a case makes the member at risk; only one open case per member", async () => {
  const care = await signedInWithRoles("MemberAffairs");
  const member = await signedIn();
  assert.equal((await call("POST", "/api/followup/cases/", {}, care.access)).status, 400);
  assert.equal((await call("POST", "/api/followup/cases/", { user: care.id }, care.access)).status, 400); // not about yourself
  assert.equal((await call("POST", "/api/followup/cases/", { user: member.id, reason: "bored" }, care.access)).status, 400);

  const made = await call("POST", "/api/followup/cases/", { user: member.id, reason: "school" }, care.access);
  assert.equal(made.status, 201);
  const c = made.data as Case;
  assert.equal(c.status, "OPEN");
  assert.equal(c.reason, "SCHOOL");
  assert.equal(c.member.status, "AT_RISK");
  assert.equal(await statusOf(member.id), "AT_RISK");

  const again = await call("POST", "/api/followup/cases/", { user: member.id }, care.access);
  assert.equal(again.status, 409);
  assert.equal(again.data.case, c.id);

  const list = (await call("GET", "/api/followup/cases/", undefined, care.access)).data as Case[];
  assert.ok(list.some((x) => x.id === c.id));
  assert.equal((await call("GET", "/api/followup/cases/?state=closed", undefined, care.access)).data.some((x: Case) => x.id === c.id), false);
});

test("tries are written down; inactive needs three; a closed case is not changed", async () => {
  const care = await signedInWithRoles("MemberAffairs");
  const chair = await signedInWithRoles("Chairperson");
  const member = await signedIn();
  const c = (await call("POST", "/api/followup/cases/", { user: member.id }, care.access)).data as Case;
  const path = `/api/followup/cases/${c.id}/`;

  assert.equal((await call("POST", path + "actions/", { kind: "dance" }, care.access)).status, 400);
  assert.equal((await call("POST", path + "actions/", { kind: "CALL", date: "2150-01-01" }, care.access)).status, 400); // not yet
  assert.equal((await call("POST", path + "actions/", { kind: "CALL", date: "2020-01-01" }, care.access)).status, 400); // before the case
  const first = await call("POST", path + "actions/", { kind: "CALL", reached: true, note: "exams this month" }, care.access);
  assert.equal(first.status, 201);
  assert.equal(first.data.tries, 1);
  assert.equal(first.data.reached, 1);
  assert.equal(first.data.actions[0].note, "exams this month");

  // the chairperson reads the same case and changes the reason
  const changed = await call("PATCH", path, { reason: "SCHOOL" }, chair.access);
  assert.equal(changed.status, 200);
  assert.equal(changed.data.reason, "SCHOOL");

  // inactive is refused with one try
  const early = await call("PATCH", path, { close: "INACTIVE" }, care.access);
  assert.equal(early.status, 400);
  assert.match(early.data.close[0], /at least 3/);
  await call("POST", path + "actions/", { kind: "HOME_VISIT" }, care.access);
  await call("POST", path + "actions/", { kind: "FAMILY_TALK" }, chair.access);
  const closed = await call("PATCH", path, { close: "INACTIVE", closing_note: "no answer after three tries" }, care.access);
  assert.equal(closed.status, 200);
  assert.equal(closed.data.status, "INACTIVE");
  assert.equal(closed.data.closing_note, "no answer after three tries");
  assert.equal(await statusOf(member.id), "INACTIVE");

  assert.equal((await call("PATCH", path, { reason: "WORK" }, care.access)).status, 409);
  assert.equal((await call("POST", path + "actions/", { kind: "CALL" }, care.access)).status, 409);
  assert.ok((await call("GET", "/api/followup/cases/?state=closed", undefined, care.access)).data.some((x: Case) => x.id === c.id));
});

test("a member who returns gets back the status they had, and can get a new case later", async () => {
  const care = await signedInWithRoles("MemberAffairs");
  const member = await signedIn();
  await sql(`UPDATE "member_profiles" SET "status" = 'MEMBER' WHERE "user_id" = $1`, [member.id]);
  if (!(await statusOf(member.id))) await sql(`INSERT INTO "member_profiles" ("user_id", "status", "updated_at") VALUES ($1, 'MEMBER', now())`, [member.id]);
  const c = (await call("POST", "/api/followup/cases/", { user: member.id }, care.access)).data as Case;
  assert.equal(await statusOf(member.id), "AT_RISK");
  const closed = await call("PATCH", `/api/followup/cases/${c.id}/`, { close: "returned" }, care.access);
  assert.equal(closed.status, 200);
  assert.equal(await statusOf(member.id), "MEMBER");
  assert.equal((await call("POST", "/api/followup/cases/", { user: member.id }, care.access)).status, 201);
});
