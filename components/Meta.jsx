import React from "react";
import { metadata } from "../lib/model.mjs";
export function metaTags(d, path, base) {
  const m = metadata(d, path);
  const parts = path.split("/").filter(Boolean),
    post = d.posts.find((p) => path === "/blog/" + p.slug + "/");
  const graph = [
    {
      "@type": "Person",
      "@id": base + "/#person",
      name: d.profile.name,
      jobTitle: d.profile.role,
      url: base,
      sameAs: [d.profile.github, d.profile.linkedin],
    },
  ];
  if (parts.length)
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: ["Home", ...parts].map((name, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: name.replaceAll("-", " "),
        item:
          base +
          "/" +
          parts
            .slice(0, i)
            .map((x) => x + "/")
            .join(""),
      })),
    });
  if (post)
    graph.push({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.summary,
      datePublished: post.date,
      mainEntityOfPage: base + path,
      author: { "@id": base + "/#person" },
    });
  return [
    <link
      key="rss"
      rel="alternate"
      type="application/rss+xml"
      title="Blog"
      href="/feed.xml"
    />,
    <title key="title">{m.title}</title>,
    <meta key="desc" name="description" content={m.description} />,
    <meta key="ogt" property="og:title" content={m.title} />,
    <meta key="ogd" property="og:description" content={m.description} />,
    <meta
      key="type"
      property="og:type"
      content={
        path.startsWith("/blog/") && path !== "/blog/" ? "article" : "website"
      }
    />,
    <meta key="twitter" name="twitter:card" content="summary_large_image" />,
    <link key="canonical" rel="canonical" href={base + path} />,
    <meta key="ogu" property="og:url" content={base + path} />,
    m.image && (
      <meta key="image" property="og:image" content={base + m.image} />
    ),
    <script
      key="schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": graph,
        }).replace(/</g, "\\u003c"),
      }}
    />,
  ];
}
