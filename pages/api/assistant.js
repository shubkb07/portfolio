import { pool, readPublic, rate } from "../../lib/store.mjs";
import { getSettings, ipKey, captcha, endpoints } from "../../lib/platform.mjs";
import { retrieve, documents } from "../../lib/knowledge.mjs";
import { reserveBudget, requestPlan, streamModel } from "../../lib/ai.mjs";
export const config = {
  api: { bodyParser: { sizeLimit: "8kb" }, responseLimit: false },
};
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private,no-store");
  const fail = (code, error) => res.status(code).json({ error });
  if (
    req.method !== "POST" ||
    req.headers.origin !== new URL(process.env.NEXTAUTH_URL).origin
  )
    return fail(403, "Use the portfolio assistant form.");
  const q = req.body?.question;
  if (typeof q !== "string" || !q.trim() || q.length > 650)
    return fail(400, "Enter a question under 650 characters.");
  try {
    const s = await getSettings(pool);
    if (!s.assistant || !process.env[endpoints[s.provider][1]])
      return fail(503, "AI is offline. Browse the source index instead.");
    const ip = ipKey(req, s);
    if (
      !(await rate("ask-minute:" + ip, 3, 60)) ||
      !(await rate("ask-day:" + ip, 12, 86400))
    )
      return fail(429, "Your question limit has been reached.");
    if (s.turnstile && !(await captcha(req.body.token, "portfolio_ai")))
      return fail(403, "Complete the verification and try again.");
    const sources = retrieve(documents(await readPublic()), q);
    const plan = requestPlan(s, q, sources);
    const db = await pool.connect();
    let ok;
    try {
      await db.query("BEGIN");
      ok = await reserveBudget(db, plan.reserve);
      await db.query(ok ? "COMMIT" : "ROLLBACK");
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
    if (!ok) return fail(429, "The portfolio AI budget has been reached.");
    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();
    const controller = new AbortController();
    res.on("close", () => controller.abort());
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(45000),
    ]);
    for await (const text of streamModel(s, plan, signal))
      res.write(JSON.stringify({ text }) + "\n");
    res.end(
      JSON.stringify({ sources: [...new Set(sources.map((x) => x.path))] }) +
        "\n",
    );
  } catch {
    if (res.headersSent)
      res.end(
        JSON.stringify({ error: "The provider could not finish the answer." }) +
          "\n",
      );
    else fail(503, "Assistant temporarily unavailable.");
  }
}
