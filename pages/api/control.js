import { protect } from "../../lib/auth";
import { pool, redis } from "../../lib/store.mjs";
import {
  getSettings,
  settingsModel,
  audit,
  endpoints,
} from "../../lib/platform.mjs";
import { prices } from "../../lib/ai.mjs";
export default async function handler(req, res) {
  const who = await protect(req, res);
  if (!who) return;
  if (req.method === "GET") {
    return res.json({
      settings: await getSettings(pool),
      models: Object.keys(prices()),
      usage: (
        await pool.query(
          "SELECT period,calls,micros FROM ai_usage WHERE period IN ($1,$2) ORDER BY period",
          [
            new Date().toISOString().slice(0, 7),
            new Date().toISOString().slice(0, 10),
          ],
        )
      ).rows,
      events: (
        await pool.query(
          "SELECT at,actor,action,detail FROM audit_log ORDER BY id DESC LIMIT 100",
        )
      ).rows,
      mail: (
        await pool.query(
          "SELECT (SELECT count(*) FROM subscribers WHERE confirmed) AS subscribers,count(*) FILTER(WHERE attempts<8) AS queued,count(*) FILTER(WHERE attempts>=8) AS failed FROM mail_queue",
        )
      ).rows[0],
    });
  }
  if (req.method === "POST" && req.body?.action === "retry-mail") {
    const r = await pool.query(
      "WITH retried AS (UPDATE mail_queue SET attempts=0,due=now() WHERE attempts>=8 RETURNING id) INSERT INTO audit_log(actor,action,detail) SELECT $1,'mail.retried',jsonb_build_object('count',count(*)) FROM retried RETURNING detail",
      [who.sub],
    );
    return res.json(r.rows[0].detail);
  }
  if (req.method !== "PUT") return res.status(405).end();
  const parsed = settingsModel.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: "Invalid settings." });
  const s = parsed.data;
  if (
    s.assistant &&
    (!process.env[endpoints[s.provider][1]] ||
      !prices()[s.provider + "/" + s.model])
  )
    return res
      .status(400)
      .json({ error: "Configure a server key and model pricing first." });
  if (
    s.turnstile &&
    !(process.env.TURNSTILE_SECRET_KEY && process.env.TURNSTILE_SITE_KEY)
  )
    return res.status(400).json({ error: "Set both Turnstile keys first." });
  if (s.cloudflare && !process.env.CF_ORIGIN_TOKEN)
    return res
      .status(400)
      .json({ error: "Configure the origin proof secret first." });
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query(
      "INSERT INTO site_settings VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data",
      [s],
    );
    await audit(db, who.sub, "settings.saved", s);
    await db.query("COMMIT");
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
  try {
    await (await redis()).del("portfolio:presentation");
  } catch {}
  res.json({ ok: true });
}
