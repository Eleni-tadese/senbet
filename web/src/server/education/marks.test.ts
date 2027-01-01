// Tests for the rules of tests and marks. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkAssessment, checkScores, marksProblem, percentOf, readPassMark } from "./marks.ts";

const good = { level: 3, kind: "exam", title: "First term exam", date: "2026-12-20", max_score: 50 };

test("a new test needs a level, a kind, a name, a day and a highest score", () => {
  const r = checkAssessment({}, null);
  assert.ok("errors" in r && r.errors.level && r.errors.kind && r.errors.title && r.errors.date && r.errors.max_score);
  const ok = checkAssessment(good, null);
  assert.ok("assessment" in ok);
  assert.equal(ok.assessment.kind, "EXAM");
  assert.equal(ok.assessment.subjectId, null);
  assert.equal(ok.assessment.maxScore, 50);
  assert.ok("errors" in checkAssessment({ ...good, max_score: 0 }, null));
  assert.ok("errors" in checkAssessment({ ...good, max_score: 12.5 }, null));
});

test("the highest score cannot go below a score already written down", () => {
  const before = (checkAssessment(good, null) as { assessment: Parameters<typeof checkAssessment>[1] }).assessment;
  const r = checkAssessment({ max_score: 40 }, before, 45);
  assert.ok("errors" in r && /45/.test(r.errors.max_score[0]));
  const ok = checkAssessment({ max_score: 45, title: "Renamed" }, before, 45);
  assert.ok("assessment" in ok && ok.assessment.maxScore === 45 && ok.assessment.title === "Renamed" && ok.assessment.levelId === 3);
});

test("marks are not written before the day of the test", () => {
  const a = { date: new Date("2026-12-20T00:00:00Z") };
  assert.match(marksProblem(a, new Date("2026-12-19T00:00:00Z"))!, /before the day/);
  assert.equal(marksProblem(a, new Date("2026-12-20T00:00:00Z")), null);
});

test("each score is a number from 0 to the highest score, each member once", () => {
  const allowed = new Set([1, 2]);
  assert.deepEqual(checkScores([{ user: 1, score: 41.5 }, { user: 2, score: "0", note: " absent " }], allowed, 50), { entries: [{ userId: 1, score: 41.5, note: null }, { userId: 2, score: 0, note: "absent" }] });
  assert.ok("error" in checkScores([{ user: 1, score: 51 }], allowed, 50));
  assert.ok("error" in checkScores([{ user: 1, score: -1 }], allowed, 50));
  assert.ok("error" in checkScores([{ user: 1, score: "" }], allowed, 50));
  assert.ok("error" in checkScores([{ user: 3, score: 5 }], allowed, 50));
  assert.ok("error" in checkScores([{ user: 1, score: 5 }, { user: 1, score: 6 }], allowed, 50));
  assert.ok("error" in checkScores([], allowed, 50));
});

test("the percent is all points got out of all points possible; no marks gives no percent", () => {
  assert.equal(percentOf([]), null);
  assert.equal(percentOf([{ score: 8, maxScore: 10 }, { score: 30, maxScore: 50 }]), 63.3);
  assert.equal(percentOf([{ score: 0, maxScore: 10 }]), 0);
  assert.equal(readPassMark(null), 60);
  assert.equal(readPassMark("75"), 75);
  assert.equal(readPassMark("500"), 100);
});

test("a certificate needs a member, a title, a number, an issuer and a day that has come", async () => {
  const { checkCertificate } = await import("./certificates.ts");
  const today = new Date("2027-01-01T00:00:00Z");
  const bad = checkCertificate({}, today);
  assert.ok("errors" in bad && bad.errors.user && bad.errors.title && bad.errors.number && bad.errors.issuer && bad.errors.issued_on);
  assert.ok("errors" in checkCertificate({ user: 1, title: "Grade 12", number: "N-1", issuer: "Diocese", issued_on: "2027-02-01" }, today));
  const ok = checkCertificate({ user: 1, title: " Grade 12 completion ", number: "N-1", issuer: "Diocese", issued_on: "2026-12-20", level: 14 }, today);
  assert.ok("certificate" in ok && ok.certificate.title === "Grade 12 completion" && ok.certificate.levelId === 14 && ok.certificate.note === null);
});
