import { audit } from "../../../lib/platform.mjs";
import { randomUUID, createHash } from "node:crypto";
import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { pool, redis, rate } from "../../../lib/store.mjs";
import { protect, rp, origin, sameOrigin } from "../../../lib/auth";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST" || !sameOrigin(req)) return res.status(403).end();
  const action = req.query.action;
  if (action === "login") {
    if (!(await rate("login-options", 150, 60))) return res.status(429).end();
    const options = await generateAuthenticationOptions({
      rpID: rp(),
      userVerification: "required",
    });
    const ticket = randomUUID();
    await (
      await redis()
    ).set("login:" + ticket, options.challenge, { EX: 180 });
    return res.json({ options, ticket });
  }
  const who = await protect(req, res);
  if (!who) return;
  if (action === "register") {
    const existing = await pool.query(
      "SELECT id FROM passkeys WHERE identity->>'sub'=$1",
      [who.sub],
    );
    const options = await generateRegistrationOptions({
      rpName: "Portfolio studio",
      rpID: rp(),
      userID: new Uint8Array(createHash("sha256").update(who.sub).digest()),
      userName: who.email || who.login,
      attestationType: "none",
      authenticatorSelection: {
        residentKey: "required",
        userVerification: "required",
      },
      excludeCredentials: existing.rows,
    });
    const ticket = randomUUID();
    await (
      await redis()
    ).set("register:" + who.sub + ":" + ticket, options.challenge, { EX: 180 });
    return res.json({ options, ticket });
  }
  if (action === "finish") {
    const expectedChallenge = await (
      await redis()
    ).getDel("register:" + who.sub + ":" + req.body.ticket);
    if (!expectedChallenge) return res.status(400).end();
    try {
      const result = await verifyRegistrationResponse({
        response: req.body.response,
        expectedChallenge,
        expectedOrigin: origin(),
        expectedRPID: rp(),
        requireUserVerification: true,
      });
      if (!result.verified) return res.status(400).end();
      const c = result.registrationInfo.credential;
      await pool.query("INSERT INTO passkeys VALUES($1,$2,$3,$4,$5)", [
        c.id,
        who,
        Buffer.from(c.publicKey),
        c.counter,
        JSON.stringify(c.transports || []),
      ]);
      await audit(pool, who.sub, "passkey.registered");
      return res.json({ ok: true });
    } catch {
      return res.status(400).json({ error: "Registration failed" });
    }
  }
  return res.status(404).end();
}
