// The public numbers of the home and about pages, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
const stats = async () => (await call("GET", "/api/public/overview/")).data.stats as Record<string, number>;

test("anyone can read the numbers, and they are only numbers", async () => {
  const answer = await call("GET", "/api/public/overview/");
  assert.equal(answer.status, 200);
  assert.deepEqual(Object.keys(answer.data.stats).sort(), ["events", "levels", "members", "service_departments", "teachers"]);
  for (const value of Object.values(answer.data.stats)) assert.equal(typeof value, "number");
  assert.ok(answer.data.stats.levels >= 14);
  assert.ok(answer.data.stats.service_departments >= 13);
  assert.ok(answer.data.groups.some((g: { name: string; name_am: string }) => g.name === "Hymn" && g.name_am === "መዝሙር ክፍል"));
  // nothing personal anywhere in the answer
  assert.ok(!/@|first_name|email|phone/.test(JSON.stringify(answer.data)));
});

test("a new member is counted; a switched-off or left member is not", async () => {
  const before = await stats();
  const me = await signedIn();
  const other = await signedIn();
  assert.equal((await stats()).members, before.members + 2);
  await sql(`UPDATE "users" SET "is_active" = false WHERE "id" = $1`, [me.id]);
  await sql(`UPDATE "member_profiles" SET "status" = 'LEFT' WHERE "user_id" = $1`, [other.id]);
  assert.equal((await stats()).members, before.members);
});

test("teachers are counted by their role", async () => {
  const before = await stats();
  await signedInWithRoles("Teacher");
  await signedInWithRoles("Treasurer");
  assert.equal((await stats()).teachers, before.teachers + 1);
});
