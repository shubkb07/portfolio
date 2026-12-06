import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
export const mailReady = () =>
  Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_FROM &&
    process.env.NEXTAUTH_SECRET,
  );
export function token(id, mode, expires, secret = process.env.NEXTAUTH_SECRET) {
  const raw = [id, mode, expires].join(".");
  return (
    raw + "." + createHmac("sha256", secret).update(raw).digest("base64url")
  );
}
export function unpack(input, mode, secret = process.env.NEXTAUTH_SECRET) {
  if (typeof input !== "string" || input.length > 180) return null;
  const [id, kind, time] = input.split(".");
  if (
    !/^[a-f0-9-]{36}$/.test(id) ||
    mode !== kind ||
    !/^\d+$/.test(time) ||
    (kind === "confirm" && +time < Date.now())
  )
    return null;
  const a = Buffer.from(input),
    b = Buffer.from(token(id, mode, time, secret));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
export async function enqueuePosts(db, data, old, notify) {
  for (const post of data.posts) {
    const previous = old?.posts.find(
      (x) => (post.id && post.id === x.id) || post.slug === x.slug,
    );
    post.id = previous?.id || post.id || randomUUID();
    if (post.status === "published" || previous?.status === "published") {
      const r = await db.query(
        "INSERT INTO publications VALUES($1) ON CONFLICT DO NOTHING RETURNING id",
        [post.id],
      );
      if (
        r.rows.length &&
        notify &&
        post.status === "published" &&
        previous?.status !== "published"
      )
        await db.query(
          "INSERT INTO mail_queue(kind,owner,article) SELECT 'article',id,$1 FROM subscribers WHERE confirmed ON CONFLICT DO NOTHING",
          [post.id],
        );
    }
  }
}
export function outgoing(job, sub, d) {
  const url = new URL(process.env.NEXTAUTH_URL).origin;
  const link = (mode) =>
    url +
    "/newsletter/?mode=" +
    mode +
    "&token=" +
    token(sub.id, mode, mode === "confirm" ? Date.now() + 172800000 : 0);
  const common = {
    from: process.env.SMTP_FROM,
    messageId: "<portfolio-" + job.id + "@" + new URL(url).hostname + ">",
  };
  if (job.kind === "contact") {
    const p = job.payload;
    return {
      ...common,
      to: process.env.CONTACT_TO,
      subject: "Portfolio enquiry: " + p.topic,
      replyTo: p.email,
      text: [p.name, p.email, p.message].join("\n\n"),
    };
  }
  if (!sub) return null;
  if (job.kind === "confirm")
    return sub.confirmed
      ? null
      : {
          ...common,
          to: sub.email,
          subject: "Confirm your subscription",
          text:
            "Confirm your subscription to new portfolio articles within 48 hours.\n" +
            link("confirm"),
        };
  const p = d?.posts.find(
    (x) => x.id === job.article && x.status === "published",
  );
  return !sub.confirmed || !p
    ? null
    : {
        ...common,
        to: sub.email,
        subject: p.title,
        text: [
          p.title,
          p.summary,
          url + "/blog/" + p.slug + "/",
          d.profile.name,
          "Unsubscribe: " + link("unsubscribe"),
        ].join("\n\n"),
      };
}
