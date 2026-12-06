export function rss(d, base) {
  const esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const posts = d?.posts.filter((p) => p.status === "published") || [];
  return (
    '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>' +
    esc(d?.profile.name || "Portfolio") +
    "</title><link>" +
    esc(base) +
    "/blog/</link><description>Engineering articles</description>" +
    posts
      .map(
        (p) =>
          "<item><title>" +
          esc(p.title) +
          "</title><link>" +
          esc(base) +
          "/blog/" +
          p.slug +
          "/</link><guid>" +
          esc(base) +
          "/blog/" +
          p.slug +
          "/</guid><description>" +
          esc(p.summary) +
          "</description><pubDate>" +
          new Date(p.date).toUTCString() +
          "</pubDate></item>",
      )
      .join("") +
    "</channel></rss>"
  );
}
