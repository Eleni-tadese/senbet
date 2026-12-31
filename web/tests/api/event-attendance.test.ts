// Attendance at events, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
type Sheet = { locked: string | null; present: number; rows: { user: { id: number }; present: boolean }[] };
const PAST = { date: "2020-01-19", start_time: "06:00" };
const FUTURE = { date: "2150-01-19", start_time: "06:00" };

test("nobody takes attendance before the event starts, not even an administrator", async () => {
  const admin = await signedInWithRoles("SuperAdmin");
  const member = await signedIn();
  const e = (await call("POST", "/api/events/", { title: newName(), ...FUTURE, status: "PUBLISHED" }, admin.access)).data as { id: number };
  const sheet = await call("GET", `/api/events/${e.id}/attendance/`, undefined, admin.access);
  assert.equal(sheet.status, 200);
  assert.match(sheet.data.locked, /before the event starts/);
  const refused = await call("PUT", `/api/events/${e.id}/attendance/`, { entries: [{ user: member.id, present: true }] }, admin.access);
  assert.equal(refused.status, 400);
  assert.match(refused.data.detail, /before the event starts/);
});

test("an organiser takes attendance only for their own events; a member never", async () => {
  const organiser = await signedInWithRoles("EventOrganizer");
  const other = await signedInWithRoles("EventOrganizer");
  const [abel, sara] = [await signedIn(), await signedIn()];
  const e = (await call("POST", "/api/events/", { title: newName(), ...PAST, status: "PUBLISHED" }, organiser.access)).data as { id: number };
  const path = `/api/events/${e.id}/attendance/`;
  assert.equal((await call("GET", path)).status, 401);
  assert.equal((await call("GET", path, undefined, abel.access)).status, 403);
  assert.equal((await call("PUT", path, { entries: [{ user: abel.id, present: true }] }, other.access)).status, 403);

  // bad lists change nothing
  assert.equal((await call("PUT", path, { entries: [] }, organiser.access)).status, 400);
  assert.equal((await call("PUT", path, { entries: [{ user: 999999999, present: true }] }, organiser.access)).status, 400);

  const saved = await call("PUT", path, { entries: [{ user: abel.id, present: true }, { user: sara.id, present: true }] }, organiser.access);
  assert.equal(saved.status, 200);
  const sheet = saved.data as Sheet;
  assert.equal(sheet.rows.find((r) => r.user.id === abel.id)!.present, true);
  // a wrong tick is corrected, and the others stay
  const fixed = (await call("PUT", path, { entries: [{ user: sara.id, present: false }] }, organiser.access)).data as Sheet;
  assert.equal(fixed.rows.find((r) => r.user.id === sara.id)!.present, false);
  assert.equal(fixed.rows.find((r) => r.user.id === abel.id)!.present, true);

  // the member sees "I came" on the past list; the organiser sees how many came
  const mine = (await call("GET", "/api/events/?when=past", undefined, abel.access)).data.events.find((x: { id: number }) => x.id === e.id);
  assert.equal(mine.i_attended, true);
  assert.equal("attendance_taken" in mine, false);
  const hers = (await call("GET", "/api/events/?when=past", undefined, sara.access)).data.events.find((x: { id: number }) => x.id === e.id);
  assert.equal(hers.i_attended, false);
  const owner = (await call("GET", "/api/events/?when=past", undefined, organiser.access)).data.events.find((x: { id: number }) => x.id === e.id);
  assert.equal(owner.attendance_taken, 1);
});

test("a draft and a cancelled event have no attendance", async () => {
  const organiser = await signedInWithRoles("EventOrganizer");
  const member = await signedIn();
  const draft = (await call("POST", "/api/events/", { title: newName(), ...PAST }, organiser.access)).data as { id: number };
  assert.match((await call("PUT", `/api/events/${draft.id}/attendance/`, { entries: [{ user: member.id, present: true }] }, organiser.access)).data.detail, /Publish/);
  const gone = (await call("POST", "/api/events/", { title: newName(), ...PAST, status: "PUBLISHED" }, organiser.access)).data as { id: number };
  await call("PATCH", `/api/events/${gone.id}/`, { status: "CANCELLED" }, organiser.access);
  assert.match((await call("PUT", `/api/events/${gone.id}/attendance/`, { entries: [{ user: member.id, present: true }] }, organiser.access)).data.detail, /cancelled/);
});
