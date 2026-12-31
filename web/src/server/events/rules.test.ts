// Tests for the event rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEvent, hasStarted, isOver, mayCreateEvents, mayManageEvent, partsInEthiopia } from "./rules.ts";

const base = { title: "Timket", date: "2027-01-19", start_time: "06:00" };
const made = (sent: Record<string, unknown>) => {
  const r = checkEvent(sent, null);
  if ("errors" in r) throw new Error(JSON.stringify(r.errors));
  return r.event;
};

test("a new event needs a name, a day and a start time", () => {
  const r = checkEvent({}, null);
  assert.ok("errors" in r && r.errors.title && r.errors.date && r.errors.start_time);
  const bad = checkEvent({ ...base, date: "2027-02-30", start_time: "25:00" }, null);
  assert.ok("errors" in bad && bad.errors.date && bad.errors.start_time);
});

test("the day and time are read as the clock in Ethiopia", () => {
  const e = made(base);
  assert.equal(e.startsAt.toISOString(), "2027-01-19T03:00:00.000Z"); // 06:00 in Ethiopia
  assert.deepEqual(partsInEthiopia(e.startsAt), { day: "2027-01-19", time: "06:00" });
  assert.equal(e.status, "DRAFT");
  assert.equal(e.endsAt, null);
});

test("the end must be after the start; an end time alone means the same day", () => {
  assert.equal(made({ ...base, end_time: "12:00" }).endsAt!.toISOString(), "2027-01-19T09:00:00.000Z");
  const r = checkEvent({ ...base, end_time: "05:00" }, null);
  assert.ok("errors" in r && r.errors.end_time);
});

test("an overnight event cannot be published without the permission reference", () => {
  const trip = { ...base, title: "Trip to Debre Libanos", end_date: "2027-01-20", end_time: "18:00" };
  assert.equal(made(trip).isOvernight, true); // ends on a later day: overnight, even if the box is not ticked
  const refused = checkEvent({ ...trip, status: "PUBLISHED" }, null);
  assert.ok("errors" in refused && /parish council/.test(refused.errors.permission_ref[0]));
  assert.equal(made({ ...trip, status: "PUBLISHED", permission_ref: "Letter 12/2019" }).status, "PUBLISHED");
  // a draft may be saved without it
  assert.equal(made({ ...trip }).status, "DRAFT");
  // the ticked box alone asks for it too
  const ticked = checkEvent({ ...base, is_overnight: true, status: "PUBLISHED" }, null);
  assert.ok("errors" in ticked && ticked.errors.permission_ref);
});

test("a change keeps what was not sent, and a published event does not go back to a draft", () => {
  const before = made({ ...base, place: "Jan Meda", status: "PUBLISHED" });
  const r = checkEvent({ start_time: "07:30" }, before);
  assert.ok("event" in r);
  assert.equal(r.event.place, "Jan Meda");
  assert.deepEqual(partsInEthiopia(r.event.startsAt), { day: "2027-01-19", time: "07:30" });
  const back = checkEvent({ status: "DRAFT" }, before);
  assert.ok("errors" in back && back.errors.status);
  const cancelled = checkEvent({ status: "CANCELLED" }, before);
  assert.ok("event" in cancelled && cancelled.event.status === "CANCELLED");
});

test("a manager manages every event; an organiser only their own; a member none", () => {
  assert.equal(mayCreateEvents(["Teacher"]), false);
  assert.equal(mayCreateEvents(["EventOrganizer"]), true);
  const event = { createdById: 7 };
  assert.equal(mayManageEvent({ id: 1, roles: ["Chairperson"] }, event), true);
  assert.equal(mayManageEvent({ id: 7, roles: ["EventOrganizer"] }, event), true);
  assert.equal(mayManageEvent({ id: 8, roles: ["EventOrganizer"] }, event), false);
  assert.equal(mayManageEvent({ id: 7, roles: ["Teacher"] }, event), false);
});

test("an event has not started before its start, and is over after its end or its day", () => {
  const e = made({ ...base, end_time: "12:00" });
  assert.equal(hasStarted(e, new Date("2027-01-19T02:59:00Z")), false);
  assert.equal(hasStarted(e, new Date("2027-01-19T03:00:00Z")), true);
  assert.equal(isOver(e, new Date("2027-01-19T08:00:00Z")), false);
  assert.equal(isOver(e, new Date("2027-01-19T09:01:00Z")), true);
  const open = made(base); // no set end: over at the end of the day in Ethiopia
  assert.equal(isOver(open, new Date("2027-01-19T20:00:00Z")), false);
  assert.equal(isOver(open, new Date("2027-01-19T21:30:00Z")), true);
});

test("attendance is not taken before the event starts, for a draft or for a cancelled event", async () => {
  const { eventAttendanceProblem, checkPresence } = await import("./rules.ts");
  const e = made({ ...base, status: "PUBLISHED" });
  assert.match(eventAttendanceProblem(e, new Date("2027-01-19T02:59:00Z"))!, /before the event starts/);
  assert.equal(eventAttendanceProblem(e, new Date("2027-01-19T03:00:00Z")), null);
  assert.match(eventAttendanceProblem({ ...e, status: "DRAFT" }, new Date("2027-02-01T00:00:00Z"))!, /Publish/);
  assert.match(eventAttendanceProblem({ ...e, status: "CANCELLED" }, new Date("2027-02-01T00:00:00Z"))!, /cancelled/);

  const allowed = new Set([1, 2]);
  assert.deepEqual(checkPresence([{ user: 1, present: true }, { user: 2, present: false }], allowed), { entries: [{ userId: 1, present: true }, { userId: 2, present: false }] });
  assert.ok("error" in checkPresence([], allowed));
  assert.ok("error" in checkPresence([{ user: 3, present: true }], allowed));
  assert.ok("error" in checkPresence([{ user: 1, present: true }, { user: 1, present: false }], allowed));
  assert.ok("error" in checkPresence([{ user: 1, present: "yes" }], allowed));
});
