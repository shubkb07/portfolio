import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { resumePDF, documentKinds, documentLayouts } from "../lib/pdf.mjs";
export async function exportResumeDownloads(d, destination) {
  const dir = join(destination, "downloads");
  await mkdir(dir, { recursive: true });
  for (const kind of documentKinds) {
    for (const layout of documentLayouts) {
      const bytes = await resumePDF(d, kind, layout);
      await writeFile(join(dir, kind + "-" + layout + ".pdf"), bytes);
      if (kind === "resume" && layout === "atlas")
        await writeFile(join(destination, "resume.pdf"), bytes);
    }
  }
}
