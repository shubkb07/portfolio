import { readPublic, pool, redis } from "../../lib/store.mjs";
import {
  documentVersion,
  documentKinds,
  documentLayouts,
  resumePDF,
} from "../../lib/pdf.mjs";
import { putFile } from "../../lib/storage.mjs";

// Coalesce simultaneous downloads on this server. The durable version mapping
// survives Redis eviction and can be reused by all other application replicas.
const pending = new Map();
async function locate(data, kind, layout, version) {
  const cacheKey = "document:" + version;
  try {
    const hit = await (await redis()).get(cacheKey);
    if (hit) return hit;
  } catch {
    /* Read from PostgreSQL during a Redis outage. */
  }
  const { rows } = await pool.query(
    "SELECT media_id FROM generated_documents WHERE version=$1",
    [version],
  );
  let url;
  if (rows.length) url = "/media/" + rows[0].media_id;
  else {
    url = await putFile(
      await resumePDF(data, kind, layout),
      kind + "-" + layout + ".pdf",
      "application/pdf",
    );
    const id = url.split("/").at(-1);
    await pool.query(
      "INSERT INTO generated_documents(version, media_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",
      [version, id],
    );
  }
  try {
    await (await redis()).set(cacheKey, url, { EX: 86400 });
  } catch {
    /* The durable mapping is already available. */
  }
  return url;
}
export default async function handler(req, res) {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }
  const { kind = "resume", layout = "atlas" } = req.query;
  if (!documentKinds.includes(kind) || !documentLayouts.includes(layout))
    return res.status(404).end();
  const data = await readPublic();
  if (!data) return res.status(404).end();
  const version = documentVersion(data, kind, layout);
  let job = pending.get(version);
  if (!job) {
    job = locate(data, kind, layout, version).finally(() =>
      pending.delete(version),
    );
    pending.set(version, job);
  }
  const url = await job;
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.redirect(307, url);
}
