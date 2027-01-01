// Tests for the hymn and library rules. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkHymn, checkLibraryItem, readLink } from "./rules.ts";

test("a link must be a full web address", () => {
  assert.equal(readLink("https://example.org/a.pdf"), "https://example.org/a.pdf");
  assert.equal(readLink("example.org/a.pdf"), null);
  assert.equal(readLink("javascript:alert(1)"), null);
  assert.equal(readLink(""), null);
});

test("a hymn needs a name and its words; it starts as a draft", () => {
  const bad = checkHymn({}, null);
  assert.ok("errors" in bad && bad.errors.title && bad.errors.lyrics);
  const ok = checkHymn({ title: " Timket hymn ", lyrics: "words", category: "feast", occasion: "Timket", audio_url: "https://example.org/a.mp3" }, null);
  assert.ok("hymn" in ok);
  assert.deepEqual(ok.hymn, { title: "Timket hymn", category: "FEAST", occasion: "Timket", lyrics: "words", audioUrl: "https://example.org/a.mp3", source: null, status: "DRAFT" });
  assert.ok("errors" in checkHymn({ title: "x", lyrics: "y", audio_url: "not a link" }, null));
  const published = checkHymn({ status: "PUBLISHED" }, ok.hymn);
  assert.ok("hymn" in published && published.hymn.status === "PUBLISHED" && published.hymn.lyrics === "words");
});

test("a library file needs its link; a paper book does not", () => {
  const noLink = checkLibraryItem({ title: "Book of hours" }, null);
  assert.ok("errors" in noLink && noLink.errors.url);
  const file = checkLibraryItem({ title: "Book of hours", url: "https://example.org/b.pdf", copies: 3 }, null);
  assert.ok("item" in file && file.item.kind === "FILE" && file.item.copies === null); // copies belong to paper books only
  const book = checkLibraryItem({ title: "Synaxarium", kind: "book", copies: 2, author: "EOTC" }, null);
  assert.ok("item" in book && book.item.kind === "BOOK" && book.item.copies === 2 && book.item.url === null && book.item.isActive === true);
  assert.ok("errors" in checkLibraryItem({ title: "x", kind: "BOOK", copies: -1 }, null));
  const off = checkLibraryItem({ is_active: false }, (book as { item: Parameters<typeof checkLibraryItem>[1] }).item);
  assert.ok("item" in off && off.item.isActive === false && off.item.title === "Synaxarium");
});

test("a hymn plan needs a title and a day; published it needs a hymn; no hymn twice", async () => {
  const { checkPlan, lendProblem } = await import("./rules.ts");
  const bad = checkPlan({}, null);
  assert.ok("errors" in bad && bad.errors.title && bad.errors.date);
  const draft = checkPlan({ title: "Timket", date: "2027-01-19" }, null);
  assert.ok("plan" in draft && draft.plan.status === "DRAFT" && draft.plan.hymnIds.length === 0);
  const noHymn = checkPlan({ title: "Timket", date: "2027-01-19", status: "PUBLISHED" }, null);
  assert.ok("errors" in noHymn && noHymn.errors.hymns);
  assert.ok("errors" in checkPlan({ title: "x", date: "2027-01-19", hymns: [3, 3] }, null));
  const ok = checkPlan({ title: "Timket", date: "2027-01-19", status: "PUBLISHED", hymns: [5, 2] }, null);
  assert.ok("plan" in ok);
  assert.deepEqual(ok.plan.hymnIds, [5, 2]); // the order is kept

  // lending: only paper books in use, and only while a copy is left
  assert.match(lendProblem({ kind: "FILE", isActive: true, copies: null }, 0)!, /Only paper books/);
  assert.match(lendProblem({ kind: "BOOK", isActive: false, copies: 2 }, 0)!, /switched off/);
  assert.equal(lendProblem({ kind: "BOOK", isActive: true, copies: 2 }, 1), null);
  assert.match(lendProblem({ kind: "BOOK", isActive: true, copies: 2 }, 2)!, /All copies/);
  assert.match(lendProblem({ kind: "BOOK", isActive: true, copies: null }, 1)!, /All copies/); // no number = one copy
});
