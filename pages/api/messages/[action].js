import { z } from "zod";
import { createHash, randomUUID } from "node:crypto";
import { pool, rate } from "../../../lib/store.mjs";
import { ipKey, getSettings } from "../../../lib/platform.mjs";
import { mailReady, unpack } from "../../../lib/mail.mjs";
export const config = { api: { bodyParser: { sizeLimit: "12kb" } } };
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const reply = (n, message) => res.status(n).json({ message });
  if (
    req.method !== "POST" ||
    req.headers.origin !== new URL(process.env.NEXTAUTH_URL).origin
  )
    return reply(403, "Submit this form from the portfolio.");
  const action = req.query.action;
  const ip = ipKey(req, await getSettings(pool));
  if (!(await rate("mail:" + ip, 20, 600)))
    return reply(429, "Too many requests. Try again later.");
  if (["confirm", "unsubscribe"].includes(action)) {
    const id = unpack(req.body?.token, action);
    if (!id) return reply(400, "Invalid or expired link.");
    const r = await pool.query(
      action === "confirm"
        ? "UPDATE subscribers SET confirmed=true WHERE id=$1"
        : "DELETE FROM subscribers WHERE id=$1",
      [id],
    );
    return reply(
      200,
      action === "unsubscribe"
        ? "You are unsubscribed."
        : r.rowCount
          ? "Your subscription is confirmed."
          : "Subscription is inactive.",
    );
  }
  if (!["subscribe", "contact"].includes(action))
    return reply(404, "Unknown form.");
  if (req.body?.website) return reply(202, "Request received.");
  if (!mailReady() || (action === "contact" && !process.env.CONTACT_TO))
    return reply(503, "Mail is offline. Please use the direct email link.");
  const email = z
    .email()
    .max(254)
    .transform((v) => v.toLowerCase());
  const schema =
    action === "contact"
      ? z.object({
          email,
          name: z.string().trim().min(2).max(100),
          topic: z.enum([
            "Project enquiry",
            "Collaboration",
            "General question",
          ]),
          message: z.string().trim().min(10).max(5000),
        })
      : z.object({ email, consent: z.literal("yes") });
  const result = schema.safeParse(req.body);
  if (!result.success) return reply(422, "Please check the required fields.");
  if (action === "contact") {
    await pool.query(
      "INSERT INTO mail_queue(kind,payload) VALUES('contact',$1)",
      [result.data],
    );
    return reply(202, "Message queued for delivery.");
  }
  const address = result.data.email;
  if (
    await rate(
      "confirm:" + createHash("sha256").update(address).digest("hex"),
      1,
      600,
    )
  )
    await pool.query(
      "WITH sub AS (INSERT INTO subscribers(id,email) VALUES($1,$2) ON CONFLICT(email) DO UPDATE SET email=EXCLUDED.email RETURNING id,confirmed) INSERT INTO mail_queue(kind,owner) SELECT 'confirm',id FROM sub WHERE NOT confirmed AND NOT EXISTS(SELECT 1 FROM mail_queue WHERE owner=sub.id AND kind='confirm' AND attempts<8)",
      [randomUUID(), address],
    );
  return reply(202, "If confirmation is needed, check your inbox for a link.");
}
