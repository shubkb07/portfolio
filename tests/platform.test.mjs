import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import nodemailer from "nodemailer";
import { ddl, ipKey } from "../lib/platform.mjs";
import { token, unpack, enqueuePosts, outgoing } from "../lib/mail.mjs";
import { requestPlan, reserveBudget, streamModel } from "../lib/ai.mjs";
import { sample } from "../scripts/sample.mjs";
import { documents, retrieve } from "../lib/knowledge.mjs";
test("subscription links cannot be reused for another action or after expiry", () => {
  let id = randomUUID(),
    s = "local-test";
  const t = token(id, "confirm", Date.now() + 60000, s);
  assert.equal(unpack(t, "confirm", s), id);
  assert.equal(unpack(t, "unsubscribe", s), null);
  assert.equal(unpack(t + "x", "confirm", s), null);
  assert.equal(unpack(token(id, "confirm", 1, s), "confirm", s), null);
});
test("public retrieval excludes drafts and matches project evidence", async () => {
  const d = await sample();
  d.posts.push({ ...d.posts[0], status: "draft", slug: "hidden" });
  const docs = documents(d);
  assert.ok(!docs.some((d) => d.path.includes("hidden")));
  assert.ok(
    retrieve(docs, "Neuro AI Gutenberg").some(
      (d) => d.path === "/projects/neuro-ai/",
    ),
  );
});
test("unsigned Cloudflare IPs cannot choose rate keys", () => {
  const req = {
    headers: { "cf-connecting-ip": "1.2.3.4" },
    socket: { remoteAddress: "localhost" },
  };
  const v = ipKey(req, { cloudflare: true });
  req.headers["cf-connecting-ip"] = "8.8.8.8";
  assert.equal(ipKey(req, { cloudflare: true }), v);
});
test("PostgreSQL publication, cancellation, audit and budget transactions", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "CREATE TABLE media(id text); CREATE TABLE passkeys(id text); CREATE TABLE generated_documents(id text);" +
        ddl,
    );
    const id = randomUUID();
    await db.query("INSERT INTO subscribers VALUES($1,$2,true),($3,$4,false)", [
      id,
      "reader@example.test",
      randomUUID(),
      "pending@example.test",
    ]);
    const d = await sample();
    await enqueuePosts(db, d, null, false);
    assert.equal((await db.query("SELECT * FROM mail_queue")).rows.length, 0);
    const p = {
      ...d.posts[0],
      id: randomUUID(),
      slug: "another-post",
      title: "Another post",
    };
    const next = { ...d, posts: [...d.posts, p] };
    await enqueuePosts(db, next, d, true);
    await enqueuePosts(db, next, d, true);
    const jobs = await db.query("SELECT * FROM mail_queue");
    assert.equal(jobs.rows.length, 1);
    assert.equal(jobs.rows[0].owner, id);
    process.env.NEXTAUTH_URL = "https://example.test";
    process.env.SMTP_FROM = "studio@example.test";
    process.env.NEXTAUTH_SECRET = "test-only";
    const msg = outgoing(
      jobs.rows[0],
      { id, email: "reader@example.test", confirmed: true },
      next,
    );
    const wire = await nodemailer
      .createTransport({ streamTransport: true, buffer: true })
      .sendMail(msg);
    assert.match(wire.message.toString(), /Unsubscribe/);
    assert.equal(outgoing(jobs.rows[0], { id, confirmed: false }, next), null);
    await db.query("DELETE FROM subscribers WHERE id=$1", [id]);
    assert.equal((await db.query("SELECT * FROM mail_queue")).rows.length, 0);
    const env = {
      AI_DAILY_USD: ".05",
      AI_MONTHLY_USD: "1",
      AI_DAILY_REQUESTS: "1",
    };
    const now = new Date("2026-12-01T10:00:00Z");
    await db.query("BEGIN");
    assert.ok(await reserveBudget(db, 20000, env, now));
    await db.query("COMMIT");
    await db.query("BEGIN");
    assert.equal(await reserveBudget(db, 20000, env, now), false);
    await db.query("ROLLBACK");
    assert.ok(
      (await db.query("SELECT calls FROM ai_usage")).rows.every(
        (r) => Number(r.calls) === 1,
      ),
    );
    assert.ok((await db.query("SELECT * FROM audit_log")).rows.length > 0);
  } finally {
    await db.close();
  }
});
test("six provider adapters consume split SSE chunks without external requests", async () => {
  const original = globalThis.fetch;
  try {
    for (const [provider, key] of Object.entries({
      openai: "OPENAI_API_KEY",
      anthropic: "ANTHROPIC_API_KEY",
      groq: "GROQ_API_KEY",
      xai: "XAI_API_KEY",
      deepseek: "DEEPSEEK_API_KEY",
      gemini: "GEMINI_API_KEY",
    })) {
      const settings = { provider, model: "fixture" },
        plan = requestPlan(settings, "hello", [], {
          AI_MODEL_PRICES: JSON.stringify({ [provider + "/fixture"]: [1, 2] }),
        });
      assert.ok(plan.reserve > 0);
      process.env[key] = "fixture";
      const obj =
        provider === "anthropic"
          ? { delta: { text: "hello" } }
          : provider === "xai"
            ? { type: "response.output_text.delta", delta: "hello" }
            : { choices: [{ delta: { content: "hello" } }] };
      const bytes = new TextEncoder().encode(
        "data: " + JSON.stringify(obj) + "\n\ndata: [DONE]\n\n",
      );
      globalThis.fetch = async () =>
        new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(bytes.slice(0, 8));
              c.enqueue(bytes.slice(8));
              c.close();
            },
          }),
        );
      let text = "";
      for await (const part of streamModel(
        settings,
        plan,
        new AbortController().signal,
      ))
        text += part;
      assert.equal(text, "hello");
      delete process.env[key];
    }
  } finally {
    globalThis.fetch = original;
  }
});
