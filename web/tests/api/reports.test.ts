// The reports page's numbers, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);

test("only the leadership, the auditor and the parish's viewer read the reports; they hold numbers only", async () => {
  assert.equal((await call("GET", "/api/reports/summary/")).status, 401);
  for (const role of ["Teacher", "Treasurer", "MemberAffairs"]) {
    assert.equal((await call("GET", "/api/reports/summary/", undefined, (await signedInWithRoles(role)).access)).status, 403, role);
  }
  assert.equal((await call("GET", "/api/reports/summary/", undefined, (await signedIn()).access)).status, 403);

  const viewer = await signedInWithRoles("ParishViewer");
  const before = (await call("GET", "/api/reports/summary/?eth_year=2098", undefined, viewer.access)).data;
  assert.equal(typeof before.members.total, "number");
  assert.ok(Array.isArray(before.levels) && before.levels.length >= 14);
  assert.equal(before.contributions.eth_year, 2098);
  assert.equal(JSON.stringify(before).includes("@"), false); // no email, no person in it

  // a new member and a contribution change the numbers
  const treasurer = await signedInWithRoles("Treasurer");
  const member = await signedIn({ gender: "F" });
  await call("POST", "/api/contributions/", { user: member.id, year: 2098, month: 2, amount: 30 }, treasurer.access);
  const after2 = (await call("GET", "/api/reports/summary/?eth_year=2098", undefined, viewer.access)).data;
  assert.ok(after2.members.total >= before.members.total + 1);
  assert.ok(after2.members.female >= before.members.female + 1);
  assert.equal(after2.contributions.total, before.contributions.total + 30);
  assert.equal(after2.contributions.months.find((m: { month: number }) => m.month === 2).paid >= 1, true);
});
