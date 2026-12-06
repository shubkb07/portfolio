import { pipeline } from "node:stream/promises";
import { getFile } from "../../lib/storage.mjs";
export const config = { api: { responseLimit: false } };
export default async function handler(req, res) {
  if (!["HEAD", "GET"].includes(req.method)) return res.status(405).end();
  if (!/^[a-f0-9]{64}$/.test(req.query.id)) return res.status(404).end();
  const f = await getFile(req.query.id);
  if (!f) return res.status(404).end();
  res.setHeader("Content-Type", f.row.mime);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Length", f.row.bytes);
  res.setHeader("Cache-Control", "public,max-age=31536000,immutable");
  if (req.method === "HEAD") {
    f.body.destroy();
    return res.end();
  }
  await pipeline(f.body, res);
}
