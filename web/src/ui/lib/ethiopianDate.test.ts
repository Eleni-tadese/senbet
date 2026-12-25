// Tests for the Ethiopian calendar. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { daysInEthiopianMonth, formatEthiopian, toEthiopian, toGregorianIso } from "./ethiopianDate.ts";

// [international date, Ethiopian year, month, day] : dates everybody knows
const KNOWN: [string, number, number, number][] = [
  ["2024-09-11", 2017, 1, 1], // New Year (Enkutatash) 2017
  ["2023-09-12", 2016, 1, 1], // New Year after a 6-day Pagume
  ["2023-09-11", 2015, 13, 6], // the 6th day of Pagume
  ["2000-09-11", 1993, 1, 1],
  ["2007-09-12", 2000, 1, 1], // the Ethiopian millennium
  ["2027-01-07", 2019, 4, 29], // Christmas (Gena)
  ["2027-01-19", 2019, 5, 11], // Epiphany (Timket)
  ["2026-09-27", 2019, 1, 17], // Meskel
  ["2026-12-25", 2019, 4, 16],
  ["2015-05-01", 2007, 8, 23],
];

test("known dates change correctly, both ways", () => {
  for (const [iso, year, month, day] of KNOWN) {
    assert.deepEqual(toEthiopian(iso), { year, month, day }, iso);
    assert.equal(toGregorianIso({ year, month, day }), iso, iso);
  }
});

test("every day of 12 years goes there and back unchanged", () => {
  const start = Date.UTC(2015, 0, 1);
  for (let i = 0; i < 12 * 366; i++) {
    const iso = new Date(start + i * 86400000).toISOString().slice(0, 10);
    const eth = toEthiopian(iso);
    assert.ok(eth);
    assert.equal(toGregorianIso(eth), iso);
  }
});

test("Pagume has 5 days, or 6 before a leap year", () => {
  assert.equal(daysInEthiopianMonth(2015, 13), 6);
  assert.equal(daysInEthiopianMonth(2016, 13), 5);
  assert.equal(daysInEthiopianMonth(2019, 13), 6);
  assert.equal(daysInEthiopianMonth(2016, 5), 30);
});

test("dates that do not exist are refused", () => {
  assert.equal(toGregorianIso({ year: 2016, month: 13, day: 6 }), "");
  assert.equal(toGregorianIso({ year: 2016, month: 14, day: 1 }), "");
  assert.equal(toGregorianIso({ year: 2016, month: 1, day: 31 }), "");
  assert.equal(toEthiopian("not a date"), null);
  assert.equal(toEthiopian(""), null);
});

test("a date is written in each language", () => {
  assert.equal(formatEthiopian("2026-12-25", "en"), "Tahsas 16, 2019 E.C.");
  assert.equal(formatEthiopian("2026-12-25", "am"), "ታኅሣሥ 16 ቀን 2019 ዓ.ም");
  assert.equal(formatEthiopian("2026-12-25", "om"), "Muddee 16, 2019 (A.L.I)");
  assert.equal(formatEthiopian("", "en"), "");
  assert.equal(formatEthiopian(null, "en"), "");
});
