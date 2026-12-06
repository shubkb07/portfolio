import { protect } from "../../lib/auth";
import { readAdmin, save } from "../../lib/store.mjs";
import { model } from "../../lib/model.mjs";
export default async function handler(req, res) {
  const who = await protect(req, res);
  if (!who) return;
  if (req.method === "GET") return res.json(await readAdmin());
  if (req.method !== "PUT") return res.status(405).end();
  const result = model.safeParse(req.body?.data);
  if (!result.success)
    return res.status(400).json({
      error: result.error.issues
        .map((i) => i.path.join(".") + " " + i.message)
        .slice(0, 5)
        .join("; "),
    });
  if (!Number.isInteger(req.body.rev)) return res.status(400).end();
  const rev = await save(result.data, req.body.rev, { actor: who.sub });
  return rev
    ? res.json({
        rev,
        articles: result.data.posts.map(({ id, slug }) => ({ id, slug })),
      })
    : res.status(409).json({
        error: "Content changed in another session. Reload before saving.",
      });
}
