import { readFile } from "node:fs/promises";
import { sample } from "./sample.mjs";
import { save, readAdmin, closeStore } from "../lib/store.mjs";
import { putFile } from "../lib/storage.mjs";
import { model } from "../lib/model.mjs";
try {
  if ((await readAdmin()).data)
    throw new Error(
      "Import requires an empty portfolio. Existing content was preserved.",
    );
  const d = await sample();
  for (const p of d.projects)
    p.art = await putFile(
      await readFile("data" + p.art),
      p.slug + ".webp",
      "image/webp",
    );
  for (const c of d.legacy.certifications) {
    const response = await fetch(c.url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error("Certificate import failed: " + c.title);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
      throw new Error("Invalid certificate: " + c.title);
    c.url = await putFile(bytes, c.title + ".pdf", "application/pdf");
  }
  if (!(await save(model.parse(d), 0, { notify: false })))
    throw new Error("Another import completed first.");
  console.log("Imported portfolio, project covers and certificates.");
} finally {
  await closeStore();
}
