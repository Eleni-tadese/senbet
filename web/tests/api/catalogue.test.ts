// The hymn library and the book and file library, on the test database.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { call, cleanUp, newName, signedIn, signedInWithRoles } from "./helpers.ts";

after(cleanUp);
type Hymn = { id: number; title: string; status: string; lyrics: string };
type Item = { id: number; title: string; is_active: boolean; kind: string };

test("only the hymn department adds hymns; members see only published ones", async () => {
  const leader = await signedInWithRoles("HymnLeader");
  const member = await signedIn();
  const title = newName();
  assert.equal((await call("GET", "/api/hymns/")).status, 401);
  assert.equal((await call("POST", "/api/hymns/", { title, lyrics: "words" }, member.access)).status, 403);
  assert.equal((await call("POST", "/api/hymns/", { title }, leader.access)).status, 400);
  const made = await call("POST", "/api/hymns/", { title, lyrics: "Halle luya zz-words", category: "FEAST", occasion: "Timket" }, leader.access);
  assert.equal(made.status, 201);
  assert.equal(made.data.status, "DRAFT");
  assert.equal((await call("POST", "/api/hymns/", { title: title.toUpperCase(), lyrics: "x" }, leader.access)).status, 400); // same name

  const sees = async (token: string, q = title) => ((await call("GET", `/api/hymns/?q=${encodeURIComponent(q)}`, undefined, token)).data.hymns as Hymn[]).some((h) => h.id === made.data.id);
  assert.equal(await sees(member.access), false);
  assert.equal(await sees(leader.access), true);
  assert.equal((await call("PATCH", `/api/hymns/${made.data.id}/`, { status: "PUBLISHED" }, member.access)).status, 403);
  assert.equal((await call("PATCH", `/api/hymns/${made.data.id}/`, { status: "PUBLISHED" }, leader.access)).data.status, "PUBLISHED");
  assert.equal(await sees(member.access), true);
  assert.equal(await sees(member.access, "zz-words"), true); // found by its words too
  assert.equal(((await call("GET", "/api/hymns/?category=WEEKLY&q=" + title, undefined, member.access)).data.hymns as Hymn[]).length, 0);

  // a published hymn is not removed; a draft is
  assert.equal((await call("DELETE", `/api/hymns/${made.data.id}/`, undefined, leader.access)).status, 409);
  await call("PATCH", `/api/hymns/${made.data.id}/`, { status: "DRAFT" }, leader.access);
  assert.equal((await call("DELETE", `/api/hymns/${made.data.id}/`, undefined, leader.access)).status, 204);
});

test("the library: a file needs its link; an item is switched off, never deleted", async () => {
  const head = await signedInWithRoles("EducationHead");
  const member = await signedIn();
  const title = newName();
  assert.equal((await call("POST", "/api/library/", { title, url: "https://example.org/a.pdf" }, member.access)).status, 403);
  assert.equal((await call("POST", "/api/library/", { title }, head.access)).status, 400);
  assert.equal((await call("POST", "/api/library/", { title, url: "ftp://example.org/a" }, head.access)).status, 400);
  const file = await call("POST", "/api/library/", { title, url: "https://example.org/a.pdf", category: "Faith" }, head.access);
  assert.equal(file.status, 201);
  const book = await call("POST", "/api/library/", { title: newName(), kind: "BOOK", copies: 2 }, head.access);
  assert.equal(book.data.kind, "BOOK");

  const sees = async (token: string) => ((await call("GET", `/api/library/?q=${title}`, undefined, token)).data.items as Item[]).some((i) => i.id === file.data.id);
  assert.equal(await sees(member.access), true);
  assert.equal((await call("PATCH", `/api/library/${file.data.id}/`, { is_active: false }, member.access)).status, 403);
  assert.equal((await call("PATCH", `/api/library/${file.data.id}/`, { is_active: false }, head.access)).data.is_active, false);
  assert.equal(await sees(member.access), false);
  assert.equal(await sees(head.access), true); // kept for the managers
  assert.equal((await call("DELETE", `/api/library/${file.data.id}/`, undefined, head.access)).status, 405); // there is no delete
});
