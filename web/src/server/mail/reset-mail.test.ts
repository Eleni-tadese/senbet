import assert from "node:assert/strict";
import { test } from "node:test";
import { resetMail } from "./reset-mail.ts";

const LINK = "https://example.org/password-reset/confirm/NDI/abc-def";

test("the email holds the link, the name and the time limit, in plain text and as a web page", () => {
  const mail = resetMail({ name: "Abel", link: LINK, language: "en", school: "Senbet" });
  assert.ok(mail.subject.includes("Senbet"));
  for (const part of [mail.text, mail.html]) {
    assert.ok(part.includes(LINK));
    assert.ok(part.includes("Abel"));
    assert.ok(part.includes("30"));
  }
});

test("each language has its own words; an unknown language gets English", () => {
  const texts = ["en", "am", "om"].map((language) => resetMail({ name: "Abel", link: LINK, language, school: "Senbet" }).text);
  assert.equal(new Set(texts).size, 3);
  assert.equal(resetMail({ name: "Abel", link: LINK, language: "xx", school: "Senbet" }).text, texts[0]);
  for (const text of texts) assert.ok(!/\{(name|school|minutes|link)\}/.test(text), "no unfilled place is left");
});

test("a name cannot add mail headers or web code", () => {
  const mail = resetMail({ name: "Abel\r\nBcc: someone@example.org <script>alert(1)</script>", link: LINK, language: "en", school: "Senbet" });
  assert.ok(!/[\r\n]/.test(mail.subject));
  assert.ok(!mail.html.includes("<script>"));
  assert.ok(mail.html.includes("&lt;script&gt;"));
});
