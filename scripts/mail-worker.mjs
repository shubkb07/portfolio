import nodemailer from "nodemailer";
import { pool } from "../lib/store.mjs";
import { mailReady, outgoing } from "../lib/mail.mjs";
const port = Number(process.env.SMTP_PORT || 587);
const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port,
  secure: port === 465,
  requireTLS: port !== 465,
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
    : undefined,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
  disableFileAccess: true,
  disableUrlAccess: true,
});
let stop = false;
process.on("SIGTERM", () => {
  stop = true;
});
async function deliver() {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const job = (
      await db.query(
        "SELECT * FROM mail_queue WHERE due<=now() AND attempts<8 ORDER BY due,id LIMIT 1 FOR UPDATE SKIP LOCKED",
      )
    ).rows[0];
    if (!job) {
      await db.query("COMMIT");
      return false;
    }
    const sub = job.owner
      ? (await db.query("SELECT * FROM subscribers WHERE id=$1", [job.owner]))
          .rows[0]
      : null;
    const d = (await db.query("SELECT data FROM portfolio WHERE id=1")).rows[0]
      ?.data;
    const message = outgoing(job, sub, d);
    try {
      if (message) await transport.sendMail(message);
    } catch {
      await db.query(
        "UPDATE mail_queue SET attempts=attempts+1,due=now()+($2 * interval '1 second') WHERE id=$1",
        [job.id, 60 * 2 ** job.attempts],
      );
      await db.query("COMMIT");
      console.error("Delivery attempt failed for job", job.id);
      return true;
    }
    await db.query("DELETE FROM mail_queue WHERE id=$1", [job.id]);
    await db.query("COMMIT");
    return true;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
while (!stop) {
  try {
    if (mailReady() && (await deliver())) continue;
  } catch (e) {
    console.error("Queue unavailable", e.code || e.name);
  }
  await new Promise((r) => setTimeout(r, 3000));
}
await pool.end();
