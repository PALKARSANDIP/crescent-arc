import { test } from "node:test";
import assert from "node:assert/strict";
import { enquirySchema, sanitize } from "../src/features/enquiry/schema.ts";

test("a complete enquiry passes", async () => {
  const v = await enquirySchema.validate({ name: "Asha", contact: "+91 98000 00000", space: "home", note: "" });
  assert.equal(v.space, "home");
});

test("an email is accepted as contact", async () => {
  await enquirySchema.validate({ name: "Asha", contact: "asha@example.com", space: "office", note: "" });
});

test("missing and malformed fields are named", async () => {
  await assert.rejects(
    enquirySchema.validate({ name: " ", contact: "call me", space: "boat", note: "" }, { abortEarly: false }),
    (err: { inner: { path: string }[] }) => {
      const paths = err.inner.map((i) => i.path).sort();
      assert.deepEqual(paths, ["contact", "name", "space"]);
      return true;
    },
  );
});

test("control characters are stripped", () => {
  const s = sanitize({ name: "A\u0007sha", contact: "x@y.co", space: "home", note: "two\nlines" });
  assert.equal(s.name, "A sha");
  assert.equal(s.note, "two lines");
});
