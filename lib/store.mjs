import { isDeepStrictEqual } from "node:util";
import { ddl, audit, getSettings } from "./platform.mjs";
import { enqueuePosts } from "./mail.mjs";
import pg from "pg";
import { createClient } from "redis";
import { publicData } from "./model.mjs";
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 8,
});
let pending;
export function redis() {
  if (!pending) {
    const client = createClient({
      url: process.env.REDIS_URL,
      socket: { connectTimeout: 2000, reconnectStrategy: false },
    });
    client.on("error", () => {});
    client.on("end", () => {
      pending = undefined;
    });
    pending = client
      .connect()
      .then(() => client)
      .catch((e) => {
        pending = undefined;
        throw e;
      });
  }
  return pending;
}
export async function setup() {
  await pool.query(`CREATE TABLE IF NOT EXISTS portfolio(id integer primary key check(id=1), rev integer not null, data jsonb not null);
CREATE TABLE IF NOT EXISTS media(id text primary key, name text not null, mime text not null, bytes bigint not null);
CREATE TABLE IF NOT EXISTS generated_documents(version text PRIMARY KEY, media_id text NOT NULL REFERENCES media(id));
CREATE TABLE IF NOT EXISTS passkeys(id text primary key, identity jsonb not null, pub bytea not null, counter bigint not null, transports jsonb not null); ${ddl}`);
}
export async function readAdmin() {
  return (
    (await pool.query("SELECT rev,data FROM portfolio WHERE id=1")).rows[0] || {
      rev: 0,
      data: null,
    }
  );
}
const fill =
  "local v=redis.call('GET',KEYS[1]); if not v or tonumber(v)<=tonumber(ARGV[1]) then redis.call('SET',KEYS[1],ARGV[1],'EX',300); redis.call('SET',KEYS[2],ARGV[2],'EX',300); end";
async function cache(row) {
  try {
    await (
      await redis()
    ).eval(fill, {
      keys: ["portfolio:rev", "portfolio:data"],
      arguments: [String(row.rev), JSON.stringify(publicData(row.data))],
    });
  } catch {
    /* PostgreSQL remains available during cache outages. */
  }
}
export async function readPublic() {
  try {
    const hit = await (await redis()).get("portfolio:data");
    if (hit) return JSON.parse(hit);
  } catch {}
  const row = await readAdmin();
  if (!row.data) return null;
  await cache(row);
  return publicData(row.data);
}
export async function save(
  data,
  rev,
  { notify = true, actor = "import" } = {},
) {
  const db = await pool.connect();
  data = { ...data, updatedAt: new Date().toISOString() };
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(731265)");
    const old = (await db.query("SELECT rev,data FROM portfolio WHERE id=1"))
      .rows[0];
    if ((old?.rev || 0) !== rev) {
      await db.query("ROLLBACK");
      return null;
    }
    await enqueuePosts(db, data, old?.data, notify);
    await db.query(
      "INSERT INTO portfolio VALUES(1,$1,$2) ON CONFLICT(id) DO UPDATE SET rev=EXCLUDED.rev,data=EXCLUDED.data",
      [rev + 1, data],
    );
    const changes = Object.keys(data).filter(
      (k) => k !== "updatedAt" && !isDeepStrictEqual(data[k], old?.data[k]),
    );
    await audit(db, actor, "content.saved", {
      revision: rev + 1,
      sections: changes,
    });
    await db.query("COMMIT");
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
  await cache({ rev: rev + 1, data });
  return rev + 1;
}
export async function rate(key, max, seconds) {
  const n = await (
    await redis()
  ).eval(
    "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n",
    { keys: ["rate:" + key], arguments: [String(seconds)] },
  );
  return Number(n) <= max;
}

export async function closeStore() {
  if (pending) await (await pending).close();
  await pool.end();
}

// Only public rendering uses cached presentation settings. Paid endpoints always recheck the authoritative configuration.
export async function renderingSettings() {
  try {
    const hit = await (await redis()).get("portfolio:presentation");
    if (hit) return JSON.parse(hit);
  } catch {}
  const settings = await getSettings(pool);
  try {
    await (
      await redis()
    ).set("portfolio:presentation", JSON.stringify(settings), { EX: 30 });
  } catch {}
  return settings;
}
