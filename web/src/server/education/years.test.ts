// Tests for the academic year rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkYear, yearJson } from "./years.ts";

const good = { year: 2020, start_date: "2027-09-12", end_date: "2028-09-10" };

test("a new year needs its number and both dates", () => {
  const ok = checkYear(good);
  assert.ok("changes" in ok);
  assert.equal(ok.changes.year, 2020);
  const empty = checkYear({});
  assert.ok("errors" in empty);
  assert.deepEqual(Object.keys(empty.errors).sort(), ["end_date", "start_date", "year"]);
});

test("the year must end after it starts and be a sensible length", () => {
  assert.ok("errors" in checkYear({ ...good, end_date: "2027-09-12" }));
  assert.ok("errors" in checkYear({ ...good, end_date: "2027-01-01" }));
  assert.ok("errors" in checkYear({ ...good, end_date: "2029-09-10" }));
  assert.ok("errors" in checkYear({ ...good, start_date: "2027-02-30" }));
  assert.ok("errors" in checkYear({ ...good, year: 19 }));
});

test("a change is checked against the dates already there", () => {
  const existing = { startDate: new Date("2027-09-12T00:00:00Z"), endDate: new Date("2028-09-10T00:00:00Z") };
  assert.ok("changes" in checkYear({ end_date: "2028-08-30" }, existing));
  assert.ok("errors" in checkYear({ end_date: "2027-09-01" }, existing));
  assert.ok("errors" in checkYear({ start_date: "2028-10-01" }, existing));
  assert.deepEqual((checkYear({}, existing) as { changes: object }).changes, {});
});

test("a year can be made current, never un-made directly", () => {
  const existing = { startDate: new Date("2027-09-12T00:00:00Z"), endDate: new Date("2028-09-10T00:00:00Z") };
  assert.deepEqual((checkYear({ is_current: true }, existing) as { changes: object }).changes, { isCurrent: true });
  assert.ok("errors" in checkYear({ is_current: false }, existing));
});

test("a year is sent to the screens in the agreed shape", () => {
  assert.deepEqual(
    yearJson({ id: 1, year: 2019, startDate: new Date("2026-09-11T00:00:00Z"), endDate: new Date("2027-09-11T00:00:00Z"), isCurrent: true }),
    { id: 1, year: 2019, start_date: "2026-09-11", end_date: "2027-09-11", is_current: true },
  );
});
