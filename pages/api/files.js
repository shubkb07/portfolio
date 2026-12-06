import { audit } from "../../lib/platform.mjs";
import formidable from "formidable";
import { readFile, unlink } from "node:fs/promises";
import { fileTypeFromBuffer } from "file-type";
import { protect } from "../../lib/auth";
import { putFile } from "../../lib/storage.mjs";
import { pool } from "../../lib/store.mjs";
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  const who = await protect(req, res);
  if (!who) return;
  if (req.method === "GET")
    return res.json(
      (await pool.query("SELECT id,name,mime,bytes FROM media ORDER BY name"))
        .rows,
    );
  if (req.method !== "POST") return res.status(405).end();
  let path;
  try {
    const [, files] = await formidable({
      maxFiles: 1,
      maxFields: 0,
      maxFileSize: 12 * 1024 * 1024,
    }).parse(req);
    const f = files.file?.[0];
    if (!f) return res.status(400).end();
    path = f.filepath;
    const bytes = await readFile(path),
      type = await fileTypeFromBuffer(bytes);
    if (
      !["image/png", "image/jpeg", "image/webp", "application/pdf"].includes(
        type?.mime,
      )
    )
      return res.status(415).end();
    const url = await putFile(bytes, f.originalFilename || "file", type.mime);
    await audit(pool, who.sub, "media.uploaded", { url, type: type.mime });
    return res.json({ url });
  } catch {
    return res.status(400).json({
      error: "Upload failed. Use a PNG, JPEG, WebP or PDF up to 12 MB.",
    });
  } finally {
    if (path) await unlink(path).catch(() => {});
  }
}
