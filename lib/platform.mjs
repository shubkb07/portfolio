import { z } from "zod";
import { createHash } from "node:crypto";
export const THEMES = ["Carbon", "Paper", "Midnight"];
export const endpoints = {
  openai: ["https://api.openai.com/v1/chat/completions", "OPENAI_API_KEY"],
  anthropic: ["https://api.anthropic.com/v1/messages", "ANTHROPIC_API_KEY"],
  groq: ["https://api.groq.com/openai/v1/chat/completions", "GROQ_API_KEY"],
  xai: ["https://api.x.ai/v1/responses", "XAI_API_KEY"],
  deepseek: ["https://api.deepseek.com/chat/completions", "DEEPSEEK_API_KEY"],
  gemini: [
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    "GEMINI_API_KEY",
  ],
};
export const settingsModel = z.object({
  theme: z.enum(THEMES),
  pdf: z.enum(["atlas", "editorial", "classic"]),
  provider: z.enum(Object.keys(endpoints)),
  model: z.string().max(150),
  assistant: z.boolean(),
  turnstile: z.boolean(),
  cloudflare: z.boolean(),
});
export const defaults = {
  theme: "Carbon",
  pdf: "atlas",
  provider: "openai",
  model: "",
  assistant: false,
  turnstile: false,
  cloudflare: false,
};
export async function getSettings(db) {
  return (
    (await db.query("SELECT data FROM site_settings WHERE id=1")).rows[0]
      ?.data || defaults
  );
}
export function publicSettings(s) {
  return {
    theme: s.theme,
    pdf: s.pdf,
    assistant: s.assistant,
    siteKey: s.turnstile ? process.env.TURNSTILE_SITE_KEY || "" : "",
  };
}
export function ipKey(req, s) {
  const trusted =
    s.cloudflare &&
    process.env.CF_ORIGIN_TOKEN &&
    req.headers["x-origin-proof"] === process.env.CF_ORIGIN_TOKEN;
  const ip = trusted
    ? req.headers["cf-connecting-ip"]
    : process.env.TRUST_PROXY_IP === "true"
      ? req.headers["x-real-ip"]
      : req.socket.remoteAddress;
  return createHash("sha256")
    .update(String(ip || "unknown"))
    .digest("hex");
}
export async function captcha(token, action) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY,
        response: token,
      }),
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) return false;
  const result = await response.json();
  return (
    result.success &&
    result.hostname === new URL(process.env.NEXTAUTH_URL).hostname &&
    result.action === action
  );
}
export async function audit(db, actor, action, detail = {}) {
  await db.query(
    "INSERT INTO audit_log(actor,action,detail) VALUES($1,$2,$3)",
    [actor || "system", action, detail],
  );
}
export const ddl = `CREATE TABLE IF NOT EXISTS site_settings(id int PRIMARY KEY CHECK(id=1), data jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log(id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), actor text NOT NULL, action text NOT NULL,detail jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS ai_usage(period text PRIMARY KEY, calls bigint NOT NULL, micros bigint NOT NULL);
CREATE TABLE IF NOT EXISTS subscribers(id uuid PRIMARY KEY,email text NOT NULL UNIQUE,confirmed boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS publications(id uuid PRIMARY KEY);
CREATE TABLE IF NOT EXISTS mail_queue(id bigserial PRIMARY KEY, kind text NOT NULL,owner uuid REFERENCES subscribers(id) ON DELETE CASCADE,article uuid,payload jsonb NOT NULL DEFAULT '{}',attempts integer NOT NULL DEFAULT 0,due timestamptz NOT NULL DEFAULT now(),UNIQUE(owner,article));
CREATE INDEX IF NOT EXISTS mail_ready ON mail_queue(due) WHERE attempts<8;
CREATE OR REPLACE FUNCTION portfolio_record_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO audit_log(actor,action,detail) VALUES(COALESCE(NULLIF(current_setting('portfolio.actor',true),''),'system'),TG_TABLE_NAME||'.'||lower(TG_OP),jsonb_build_object('table',TG_TABLE_NAME));
 RETURN NULL;
END;$$;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['subscribers','mail_queue','generated_documents','media','passkeys','publications','ai_usage'] LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='portfolio_audit_'||t) THEN EXECUTE format('CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION portfolio_record_change()', 'portfolio_audit_'||t,t);END IF;
END LOOP; END;$$;`;
