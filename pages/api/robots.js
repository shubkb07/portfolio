export default function handler(req, res) {
  res.setHeader("Content-Type", "text/plain");
  res.send(
    "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nSitemap: " +
      new URL("/sitemap.xml", process.env.NEXTAUTH_URL).href +
      "\n",
  );
}
