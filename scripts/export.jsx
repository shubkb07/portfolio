import { build } from "esbuild";
import { rss } from "../lib/feeds.mjs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { Portfolio } from "../components/Portfolio";
import { metaTags } from "../components/Meta";
import { sample } from "./sample.mjs";
import { exportResumeDownloads } from "./resume-downloads.mjs";
import { documents } from "../lib/knowledge.mjs";
import { routes, publicData } from "../lib/model.mjs";
const d = publicData(await sample());
await mkdir("dist", { recursive: true });
await cp("public", "dist", { recursive: true });
await cp("data/art", "dist/art", { recursive: true });
for (const path of routes(d)) {
  const dir = "dist" + path;
  await mkdir(dir, { recursive: true });
  await writeFile(
    dir + "index.html",
    "<!doctype html>" +
      renderToStaticMarkup(
        <html lang="en">
          <head>
            <meta charSet="utf-8" />
            <meta
              name="viewport"
              content="width=device-width,initial-scale=1"
            />
            {metaTags(d, path, "https://shubkb.me")}
            <meta name="robots" content="noindex" />
            <link rel="stylesheet" href="/current.css" />
            <link rel="manifest" href="/manifest.webmanifest" />
            <link rel="icon" href="/icon-192.png" />
            <meta name="theme-color" content="#101112" />
            <script defer src="/site.js" />
            <script defer src="/experience.js" />
            <script defer src="/current.js" />
          </head>
          <body>
            <Portfolio d={d} path={path} preview />
          </body>
        </html>,
      ),
  );
}
await exportResumeDownloads(d, "dist");
await writeFile("dist/knowledge.json", JSON.stringify(documents(d)));
await writeFile("dist/robots.txt", "User-agent: *\nDisallow: /\n");

await writeFile(
  "dist/llms.txt",
  "# " +
    d.profile.name +
    "\n" +
    documents(d)
      .map((v) => "- [" + v.title + "](https://shubkb.me" + v.path + ")")
      .join("\n"),
);
await writeFile(
  "dist/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    routes(d)
      .map((p) => "<url><loc>https://shubkb.me" + p + "</loc></url>")
      .join("") +
    "</urlset>",
);

await writeFile("dist/feed.xml", rss(d, "https://shubkb.me"));

await mkdir("dist/admin", { recursive: true });
await writeFile(
  "dist/admin/index.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Studio preview</title><link rel="stylesheet" href="/desk.css"></head><body><div id="studio"></div><script src="/admin/demo.js"></script></body></html>`,
);
await build({
  stdin: {
    contents: `import React from "react";import {createRoot} from "react-dom/client";import Studio from "./components/Studio";const data=JSON.parse(localStorage.getItem("studio-demo")||"null")||${JSON.stringify(d)};createRoot(document.getElementById("studio")).render(<Studio demo who={{login:"Preview"}} initial={{data}} providers={[]}/>);`,
    loader: "jsx",
    resolveDir: process.cwd(),
  },
  bundle: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  minify: true,
  outfile: "dist/admin/demo.js",
});
