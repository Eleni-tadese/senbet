// Hymn plans, hymn practice as an event, and lending of paper books, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
type Plan = { id: number; status: string; hymns: { id: number }[] };

test("a hymn plan holds published hymns in order; members see it only when published", async () => {
  const leader = await signedInWithRoles("HymnLeader");
  const member = await signedIn();
  const draftHymn = (await call("POST", "/api/hymns/", { title: newName(), lyrics: "a" }, leader.access)).data as { id: number };
  const h1 = (await call("POST", "/api/hymns/", { title: newName(), lyrics: "b", status: "PUBLISHED" }, leader.access)).data as { id: number };
  const h2 = (await call("POST", "/api/hymns/", { title: newName(), lyrics: "c", status: "PUBLISHED" }, leader.access)).data as { id: number };
  const body = { title: newName(), date: "2150-01-19" };
  assert.equal((await call("POST", "/api/hymn-plans/", body, member.access)).status, 403);
  assert.equal((await call("POST", "/api/hymn-plans/", { ...body, hymns: [draftHymn.id] }, leader.access)).status, 400); // a draft hymn
  assert.equal((await call("POST", "/api/hymn-plans/", { ...body, status: "PUBLISHED" }, leader.access)).status, 400); // no hymn
  const made = (await call("POST", "/api/hymn-plans/", { ...body, hymns: [h2.id, h1.id] }, leader.access)).data as Plan;
  assert.deepEqual(made.hymns.map((h) => h.id), [h2.id, h1.id]);

  const sees = async (token: string) => ((await call("GET", "/api/hymn-plans/", undefined, token)).data.plans as Plan[]).some((p) => p.id === made.id);
  assert.equal(await sees(member.access), false);
  assert.equal(await sees(leader.access), true);
  const published = await call("PATCH", `/api/hymn-plans/${made.id}/`, { status: "PUBLISHED", hymns: [h1.id] }, leader.access);
  assert.equal(published.status, 200);
  assert.deepEqual((published.data as Plan).hymns.map((h) => h.id), [h1.id]);
  assert.equal(await sees(member.access), true);
  assert.equal((await call("DELETE", `/api/hymn-plans/${made.id}/`, undefined, leader.access)).status, 409); // published: kept
});

test("the hymn leader makes a practice session as an event and takes its attendance", async () => {
  const leader = await signedInWithRoles("HymnLeader");
  const organiser = await signedInWithRoles("EventOrganizer");
  const member = await signedIn();
  const made = await call("POST", "/api/events/", { title: newName(), kind: "HYMN_PRACTICE", date: "2020-01-19", start_time: "17:30", status: "PUBLISHED" }, leader.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.kind, "HYMN_PRACTICE");
  assert.equal((await call("PUT", `/api/events/${made.data.id}/attendance/`, { entries: [{ user: member.id, present: true }] }, leader.access)).status, 200);
  // still only their own events: not the organiser's, and the organiser not theirs
  assert.equal((await call("PATCH", `/api/events/${made.data.id}/`, { place: "x" }, organiser.access)).status, 403);
});

test("a paper book is lent while a copy is left, and comes back", async () => {
  const head = await signedInWithRoles("EducationHead");
  const [abel, sara] = [await signedIn(), await signedIn()];
  const book = (await call("POST", "/api/library/", { title: newName(), kind: "BOOK", copies: 1 }, head.access)).data as { id: number };
  const file = (await call("POST", "/api/library/", { title: newName(), url: "https://example.org/a.pdf" }, head.access)).data as { id: number };
  const path = `/api/library/${book.id}/loans/`;
  assert.equal((await call("POST", path, { user: abel.id }, abel.access)).status, 403);
  assert.equal((await call("POST", `/api/library/${file.id}/loans/`, { user: abel.id }, head.access)).status, 409); // a file is not lent
  assert.equal((await call("POST", path, { user: abel.id, due_on: "2020-01-01" }, head.access)).status, 400); // a day that passed
  const lent = await call("POST", path, { user: abel.id, due_on: "2150-01-01" }, head.access);
  assert.equal(lent.status, 201);
  assert.equal((await call("POST", path, { user: sara.id }, head.access)).status, 409); // the only copy is out
  const listed = ((await call("GET", "/api/library/?q=" + encodeURIComponent("zz-test"), undefined, head.access)).data.items as { id: number; on_loan: number }[]).find((i) => i.id === book.id)!;
  assert.equal(listed.on_loan, 1);
  assert.equal((await call("GET", "/api/library/loans/mine/", undefined, abel.access)).data.length, 1);
  assert.equal((await call("GET", "/api/library/loans/mine/", undefined, sara.access)).data.length, 0);

  const loanId = (lent.data as { id: number }[])[0].id;
  assert.equal((await call("POST", `/api/library/loans/${loanId}/return/`, {}, sara.access)).status, 403);
  assert.equal((await call("POST", `/api/library/loans/${loanId}/return/`, {}, head.access)).status, 200);
  assert.equal((await call("POST", `/api/library/loans/${loanId}/return/`, {}, head.access)).status, 409);
  assert.equal((await call("POST", path, { user: sara.id }, head.access)).status, 201); // free again
});
