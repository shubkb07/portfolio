import assert from "node:assert/strict";
import test from "node:test";
import { sample } from "../scripts/sample.mjs";
import {
  documentVersion,
  documentKinds,
  documentLayouts,
  resumePDF,
} from "../lib/pdf.mjs";

test("all six document layouts render distinct versioned PDF files", async () => {
  const d = await sample();
  const signatures = new Set(),
    bytes = new Set();
  for (const kind of documentKinds) {
    for (const layout of documentLayouts) {
      signatures.add(documentVersion(d, kind, layout));
      const file = await resumePDF(d, kind, layout);
      assert.equal(file.subarray(0, 5).toString(), "%PDF-");
      const raw = file.toString("latin1");
      if (kind === "cv")
        assert.ok((raw.match(/\/Type \/Page\b/g) || []).length > 1);
      bytes.add(raw);
    }
  }
  assert.equal(signatures.size, 6);
  assert.equal(bytes.size, 6);
});

test("edits invalidate document versions while unrelated blog updates reuse the same PDF", async () => {
  const d = await sample();
  const version = documentVersion(d);
  assert.equal(documentVersion({ ...d, posts: [] }), version);
  assert.notEqual(
    documentVersion({
      ...d,
      profile: { ...d.profile, role: "Platform engineer" },
    }),
    version,
  );
  assert.equal(Buffer.compare(await resumePDF(d), await resumePDF(d)), 0);
  assert.throws(() => documentVersion(d, "profile", "atlas"), RangeError);
});
