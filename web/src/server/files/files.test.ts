// Tests for the file storage helpers. Run with:  npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { photoProblem } from "./photo-rules.ts";
import { avatarUrl, signature, storageReady } from "./storage.ts";

test("the signature matches Cloudinary's documented example", () => {
  // From Cloudinary's guide "Generating authentication signatures".
  const made = signature({ public_id: "sample_image", timestamp: "1315060510", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, "abcd");
  assert.equal(made, "bfd09f95f331f558cbd1320e67aa8d488770583e");
});

test("the signature does not depend on the order of the settings", () => {
  assert.equal(signature({ b: "2", a: "1" }, "s"), signature({ a: "1", b: "2" }, "s"));
  assert.notEqual(signature({ a: "1" }, "s"), signature({ a: "1" }, "other"));
});

test("a photo must be a picture of a sensible size", () => {
  assert.equal(photoProblem({ type: "image/jpeg", size: 200_000 }), null);
  assert.equal(photoProblem({ type: "image/webp", size: 200_000 }), null);
  assert.ok(photoProblem({ type: "application/pdf", size: 200_000 }));
  assert.ok(photoProblem({ type: "image/svg+xml", size: 2_000 }));
  assert.ok(photoProblem({ type: "image/png", size: 0 }));
  assert.ok(photoProblem({ type: "image/png", size: 6 * 1024 * 1024 }));
});

test("the small square version of a photo has the right address", () => {
  assert.equal(avatarUrl(null), null);
  assert.equal(
    avatarUrl("https://res.cloudinary.com/demo/image/upload/v1/senbet/members/abc.jpg"),
    "https://res.cloudinary.com/demo/image/upload/c_fill,g_face,w_400,h_400,q_auto,f_auto/v1/senbet/members/abc.jpg",
  );
});

test("without the three settings the storage says it is not ready", () => {
  const saved = process.env.CLOUDINARY_CLOUD_NAME;
  delete process.env.CLOUDINARY_CLOUD_NAME;
  assert.equal(storageReady(), false);
  if (saved) process.env.CLOUDINARY_CLOUD_NAME = saved;
});
