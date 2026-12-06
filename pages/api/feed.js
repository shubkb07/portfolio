import { readPublic } from "../../lib/store.mjs";
import { rss } from "../../lib/feeds.mjs";
export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.send(rss(await readPublic(), new URL(process.env.NEXTAUTH_URL).origin));
}
