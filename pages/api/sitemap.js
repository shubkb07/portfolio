import { readPublic } from "../../lib/store.mjs";
import { routes } from "../../lib/model.mjs";
export default async function handler(req, res) {
  const d = await readPublic();
  res.setHeader("Content-Type", "application/xml");
  res.send(
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      (d ? routes(d) : [])
        .map(
          (path) =>
            "<url><loc>" +
            new URL(path, process.env.NEXTAUTH_URL).href +
            "</loc></url>",
        )
        .join("") +
      "</urlset>",
  );
}
