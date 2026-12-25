// Academic years, on the test database. Test years use the numbers 2150 and later.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, signedIn, signedInWithRoles, sql } from "./helpers.ts";

after(cleanUp);
const ADMIN = "/api/admin-console/academic-years/";
const next = async () => Number((await sql(`SELECT GREATEST(max("year"), 2149) + 1 AS n FROM "academic_years"`))[0].n);
const body = (year: number) => ({ year, start_date: "2157-09-12", end_date: "2158-09-10" });

test("the year we are in is there from the start: 2019, Meskerem 1 to Pagume 6", async () => {
  const me = await signedIn();
  assert.equal((await call("GET", "/api/academic-years/current/")).status, 401);
  const row = (await sql(`SELECT to_char("start_date", 'YYYY-MM-DD') AS s, to_char("end_date", 'YYYY-MM-DD') AS e FROM "academic_years" WHERE "year" = 2019`))[0];
  assert.deepEqual(row, { s: "2026-09-11", e: "2027-09-11" });
  const current = await call("GET", "/api/academic-years/current/", undefined, me.access);
  assert.equal(current.status, 200);
  assert.equal(current.data.is_current, true);
});

test("only the system administrator and the education head manage years", async () => {
  const member = await signedInWithRoles("Teacher");
  assert.equal((await call("GET", ADMIN, undefined, member.access)).status, 403);
  assert.equal((await call("POST", ADMIN, body(await next()), member.access)).status, 403);
  const head = await signedInWithRoles("EducationHead");
  assert.equal((await call("GET", ADMIN, undefined, head.access)).status, 200);
});

test("a year can be added and corrected; the same year cannot be added twice", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const year = await next();
  const made = await call("POST", ADMIN, body(year), admin.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.is_current, false);
  assert.equal((await call("POST", ADMIN, body(year), admin.access)).status, 400);
  assert.equal((await call("POST", ADMIN, { ...body(year + 1), end_date: "2157-01-01" }, admin.access)).status, 400);
  const fixed = await call("PATCH", `${ADMIN}${made.data.id}/`, { end_date: "2158-09-05" }, admin.access);
  assert.equal(fixed.data.end_date, "2158-09-05");
  assert.equal((await call("PATCH", `${ADMIN}${made.data.id}/`, { end_date: "2150-01-01" }, admin.access)).status, 400);
  assert.equal((await call("PATCH", `${ADMIN}999999/`, { end_date: "2158-09-05" }, admin.access)).status, 404);
});

test("making a year current takes the place of the old current year", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const before = (await call("GET", "/api/academic-years/current/", undefined, admin.access)).data;
  const made = await call("POST", ADMIN, body(await next()), admin.access);
  assert.equal((await call("PATCH", `${ADMIN}${made.data.id}/`, { is_current: false }, admin.access)).status, 400);
  const now = await call("PATCH", `${ADMIN}${made.data.id}/`, { is_current: true }, admin.access);
  assert.equal(now.data.is_current, true);
  assert.equal((await sql(`SELECT count(*)::int AS n FROM "academic_years" WHERE "is_current"`))[0].n, 1);
  assert.equal((await call("GET", "/api/academic-years/current/", undefined, admin.access)).data.id, made.data.id);
  // give the place back, so other tests and the test database stay as they were
  const back = await call("PATCH", `${ADMIN}${before.id}/`, { is_current: true }, admin.access);
  assert.equal(back.data.is_current, true);
  assert.equal((await sql(`SELECT count(*)::int AS n FROM "academic_years" WHERE "is_current"`))[0].n, 1);
});
