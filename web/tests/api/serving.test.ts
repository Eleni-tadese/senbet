// Serving in a department: asking, being accepted or added, leaving. On the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
const ADMIN = "/api/admin-console/service-departments/";
type Me = { id: number; access: string; email: string };

/** A fresh department led by a fresh person. */
async function setUp() {
  const admin = await signedInWithRoles("SuperAdmin");
  const head = await signedIn();
  const dept = (await call("POST", ADMIN, { name: newName(), head: head.id }, admin.access)).data as { id: number };
  return { admin, head, dept, base: `/api/departments/${dept.id}` };
}
const myStatus = async (who: Me, deptId: number) =>
  ((await call("GET", "/api/departments/", undefined, who.access)).data as { id: number; my_status: string | null; members: number; can_manage: boolean }[]).find((d) => d.id === deptId)!;
const stored = async (deptId: number, userId: number) =>
  (await sql(`SELECT "status", "left_on" IS NOT NULL AS has_left FROM "department_members" WHERE "department_id" = $1 AND "user_id" = $2`, [deptId, userId]))[0];

test("a member asks, the leader accepts, and the member serves", async () => {
  const { head, dept, base } = await setUp();
  const member = await signedIn();
  assert.equal((await myStatus(member, dept.id)).my_status, null);

  const asked = await call("POST", `${base}/request/`, { note: "I sing." }, member.access);
  assert.equal(asked.status, 201);
  assert.equal((await myStatus(member, dept.id)).my_status, "REQUESTED");
  assert.equal((await myStatus(member, dept.id)).members, 0); // asking is not serving
  // the leader sees one request waiting; the member is not told how many wait
  assert.equal(((await myStatus(head, dept.id)) as unknown as { waiting: number }).waiting, 1);
  assert.equal("waiting" in (await myStatus(member, dept.id)), false);
  assert.equal((await call("POST", `${base}/request/`, {}, member.access)).status, 400); // not twice

  const waiting = (await call("GET", `${base}/members/`, undefined, head.access)).data as { user: { id: number; full_name: string }; status: string; note: string }[];
  const row = waiting.find((m) => m.user.id === member.id)!;
  assert.equal(row.status, "REQUESTED");
  assert.equal(row.note, "I sing.");

  const accepted = await call("PATCH", `${base}/members/${member.id}/`, { action: "accept" }, head.access);
  assert.equal(accepted.data.status, "SERVING");
  const now = await myStatus(member, dept.id);
  assert.equal(now.my_status, "SERVING");
  assert.equal(now.members, 1);
  const mine = await call("GET", "/api/service/groups/my-membership/", undefined, member.access);
  assert.equal(mine.status, 200);
  assert.equal(mine.data.departments[0].id, dept.id);
});

test("a declined request can be made again; a waiting one can be taken back", async () => {
  const { head, dept, base } = await setUp();
  const member = await signedIn();
  await call("POST", `${base}/request/`, {}, member.access);
  assert.equal((await call("PATCH", `${base}/members/${member.id}/`, { action: "decline" }, head.access)).data.status, "DECLINED");
  assert.equal((await myStatus(member, dept.id)).my_status, "DECLINED");
  assert.equal((await call("POST", `${base}/request/`, {}, member.access)).status, 201);
  assert.equal((await call("DELETE", `${base}/request/`, undefined, member.access)).status, 200);
  assert.equal((await myStatus(member, dept.id)).my_status, null);
  assert.equal((await call("DELETE", `${base}/request/`, undefined, member.access)).status, 400);
  assert.equal((await call("GET", "/api/service/groups/my-membership/", undefined, member.access)).status, 404);
});

test("a leader adds a person directly; a person may serve in two departments", async () => {
  const one = await setUp();
  const two = await setUp();
  const member = await signedIn();
  const found = (await call("GET", `${one.base}/candidates/?search=Abel`, undefined, one.head.access)).data as { id: number; full_name: string }[];
  assert.ok(found.length > 0 && found.length <= 10);
  assert.equal("email" in found[0], false);
  assert.deepEqual((await call("GET", `${one.base}/candidates/?search=A`, undefined, one.head.access)).data, []);

  assert.equal((await call("POST", `${one.base}/members/`, { user: member.id }, one.head.access)).status, 201);
  assert.equal((await call("POST", `${one.base}/members/`, { user: member.id }, one.head.access)).status, 400);
  assert.equal((await call("POST", `${two.base}/members/`, { user: member.id }, two.admin.access)).status, 201);
  assert.equal((await call("POST", `${one.base}/members/`, { user: 99999999 }, one.head.access)).status, 400);
  const mine = await call("GET", "/api/service/groups/my-membership/", undefined, member.access);
  assert.equal(mine.data.departments.length, 2);
});

test("leaving, or being removed, keeps the record with the day; the person can come back", async () => {
  const { head, dept, base } = await setUp();
  const member = await signedIn();
  await call("POST", `${base}/members/`, { user: member.id }, head.access);
  assert.equal((await call("POST", `${base}/leave/`, undefined, member.access)).data.my_status, "LEFT");
  assert.deepEqual(await stored(dept.id, member.id), { status: "LEFT", has_left: true });
  assert.equal((await call("POST", `${base}/leave/`, undefined, member.access)).status, 400);
  assert.equal((await myStatus(member, dept.id)).members, 0);

  await call("POST", `${base}/members/`, { user: member.id }, head.access);
  assert.deepEqual(await stored(dept.id, member.id), { status: "SERVING", has_left: false });
  assert.equal((await call("PATCH", `${base}/members/${member.id}/`, { action: "remove" }, head.access)).data.status, "LEFT");
  assert.deepEqual(await stored(dept.id, member.id), { status: "LEFT", has_left: true });
});

test("only the department's own leader, the system administrator and the chairperson manage its people", async () => {
  const mine = await setUp();
  const other = await setUp(); // another department with another leader
  const member = await signedIn();
  const chair = await signedInWithRoles("Chairperson");
  await call("POST", `${mine.base}/request/`, {}, member.access);

  for (const outsider of [member, other.head, await signedInWithRoles("Teacher")]) {
    assert.equal((await call("GET", `${mine.base}/members/`, undefined, outsider.access)).status, 403);
    assert.equal((await call("POST", `${mine.base}/members/`, { user: member.id }, outsider.access)).status, 403);
    assert.equal((await call("PATCH", `${mine.base}/members/${member.id}/`, { action: "accept" }, outsider.access)).status, 403);
    assert.equal((await call("GET", `${mine.base}/candidates/?search=Abel`, undefined, outsider.access)).status, 403);
  }
  assert.equal((await myStatus(member, mine.dept.id)).my_status, "REQUESTED"); // nothing changed
  assert.equal((await call("GET", `${mine.base}/members/`, undefined, chair.access)).status, 200);
  assert.equal((await myStatus(mine.head, mine.dept.id)).can_manage, true);
  assert.equal((await myStatus(other.head, mine.dept.id)).can_manage, false);
  assert.equal((await call("GET", "/api/departments/999999/members/", undefined, chair.access)).status, 404);
});

test("nobody can ask to serve in a switched-off department", async () => {
  const { admin, dept, base } = await setUp();
  await call("PATCH", `${ADMIN}${dept.id}/`, { is_active: false }, admin.access);
  const member = await signedIn();
  assert.equal((await call("POST", `${base}/request/`, {}, member.access)).status, 400);
  assert.equal((await call("POST", `${base}/members/`, { user: member.id }, admin.access)).status, 400);
});
