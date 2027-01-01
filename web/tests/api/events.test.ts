// Events, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
type Ev = { id: number; title: string; status: string; date: string; start_time: string; end_date: string | null; is_overnight: boolean; can_edit: boolean; started: boolean; over: boolean; permission_ref?: string | null };
type List = { can_add: boolean; events: Ev[] };
const FUTURE = { date: "2150-01-19", start_time: "06:00" };
const list = async (token: string, when = "upcoming") => (await call("GET", `/api/events/?when=${when}`, undefined, token)).data as List;

test("only organisers and managers add events; a member cannot", async () => {
  assert.equal((await call("GET", "/api/events/")).status, 401);
  const member = await signedIn();
  assert.equal((await call("POST", "/api/events/", { title: newName(), ...FUTURE }, member.access)).status, 403);
  assert.equal((await list(member.access)).can_add, false);
  const teacher = await signedInWithRoles("Teacher");
  assert.equal((await call("POST", "/api/events/", { title: newName(), ...FUTURE }, teacher.access)).status, 403);

  const organiser = await signedInWithRoles("EventOrganizer");
  assert.equal((await list(organiser.access)).can_add, true);
  assert.equal((await call("POST", "/api/events/", { title: "", ...FUTURE }, organiser.access)).status, 400);
  const made = await call("POST", "/api/events/", { title: newName(), ...FUTURE, place: "Jan Meda", kind: "feast" }, organiser.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.status, "DRAFT");
  assert.equal(made.data.date, "2150-01-19");
  assert.equal(made.data.start_time, "06:00");
  assert.equal(made.data.started, false);
});

test("a draft is hidden from members; published it is seen by all; only its maker or a manager changes it", async () => {
  const organiser = await signedInWithRoles("EventOrganizer");
  const other = await signedInWithRoles("EventOrganizer");
  const chair = await signedInWithRoles("Chairperson");
  const member = await signedIn();
  const e = (await call("POST", "/api/events/", { title: newName(), ...FUTURE }, organiser.access)).data as Ev;
  const path = `/api/events/${e.id}/`;

  const sees = async (token: string) => (await list(token)).events.some((x) => x.id === e.id);
  assert.equal(await sees(member.access), false);
  assert.equal(await sees(other.access), false);
  assert.equal(await sees(organiser.access), true);
  assert.equal(await sees(chair.access), true);
  assert.equal((await call("GET", path, undefined, member.access)).status, 404);
  assert.equal((await call("PATCH", path, { place: "x" }, other.access)).status, 404); // a draft of someone else does not exist for them

  const published = await call("PATCH", path, { status: "PUBLISHED" }, organiser.access);
  assert.equal(published.status, 200);
  assert.equal(await sees(member.access), true);
  const asMember = (await list(member.access)).events.find((x) => x.id === e.id)!;
  assert.equal(asMember.can_edit, false);
  assert.equal("permission_ref" in asMember, false);
  assert.equal((await call("PATCH", path, { place: "x" }, member.access)).status, 403);
  assert.equal((await call("PATCH", path, { place: "x" }, other.access)).status, 403); // another organiser: not theirs
  assert.equal((await call("PATCH", path, { place: "Church yard" }, chair.access)).status, 200); // a manager may

  // published: not back to a draft, not removed; cancelled instead, and still shown
  assert.equal((await call("PATCH", path, { status: "DRAFT" }, organiser.access)).status, 400);
  assert.equal((await call("DELETE", path, undefined, organiser.access)).status, 409);
  assert.equal((await call("PATCH", path, { status: "CANCELLED" }, organiser.access)).data.status, "CANCELLED");
  assert.equal(await sees(member.access), true);
});

test("an overnight event is not published without the permission reference", async () => {
  const organiser = await signedInWithRoles("EventOrganizer");
  const trip = (await call("POST", "/api/events/", { title: newName(), kind: "TRIP", ...FUTURE, end_date: "2150-01-20", end_time: "18:00" }, organiser.access)).data as Ev;
  assert.equal(trip.is_overnight, true);
  const refused = await call("PATCH", `/api/events/${trip.id}/`, { status: "PUBLISHED" }, organiser.access);
  assert.equal(refused.status, 400);
  assert.match(refused.data.permission_ref[0], /parish council/);
  const ok = await call("PATCH", `/api/events/${trip.id}/`, { status: "PUBLISHED", permission_ref: "Letter 12/2019" }, organiser.access);
  assert.equal(ok.status, 200);
  assert.equal(ok.data.permission_ref, "Letter 12/2019");
});

test("a draft can be removed by its maker; a past event is under past, not upcoming", async () => {
  const organiser = await signedInWithRoles("EventOrganizer");
  const draft = (await call("POST", "/api/events/", { title: newName(), ...FUTURE }, organiser.access)).data as Ev;
  assert.equal((await call("DELETE", `/api/events/${draft.id}/`, undefined, organiser.access)).status, 204);
  assert.equal((await call("GET", `/api/events/${draft.id}/`, undefined, organiser.access)).status, 404);

  const old = (await call("POST", "/api/events/", { title: newName(), date: "2020-01-19", start_time: "06:00", status: "PUBLISHED" }, organiser.access)).data as Ev;
  assert.equal(old.started, true);
  assert.equal(old.over, true);
  assert.equal((await list(organiser.access)).events.some((x) => x.id === old.id), false);
  assert.equal((await list(organiser.access, "past")).events.some((x) => x.id === old.id), true);
});

test("the home page shows the next published events to everyone, but never a draft or an overnight trip", async () => {
  const organiser = await signedInWithRoles("EventOrganizer");
  // a day far in the past would not be "next"; these three are today, so they come before every other test event
  const today = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  const open = (await call("POST", "/api/events/", { title: newName(), date: today, start_time: "23:58", place: "Church yard", status: "PUBLISHED" }, organiser.access)).data as Ev;
  const draft = (await call("POST", "/api/events/", { title: newName(), date: today, start_time: "23:58" }, organiser.access)).data as Ev;
  const trip = (await call("POST", "/api/events/", { title: newName(), date: today, start_time: "23:58", is_overnight: true, permission_ref: "L-1", status: "PUBLISHED" }, organiser.access)).data as Ev;
  const shown = (await call("GET", "/api/public/events/")).data as { id: number; place: string; created_by?: unknown }[];
  assert.ok(shown.length <= 3);
  const mine = shown.find((e) => e.id === open.id);
  assert.ok(mine, "the published event of today is among the next three");
  assert.equal(mine!.place, "Church yard");
  assert.equal("created_by" in mine!, false); // no person in it
  assert.equal(shown.some((e) => e.id === draft.id), false);
  assert.equal(shown.some((e) => e.id === trip.id), false);
});
