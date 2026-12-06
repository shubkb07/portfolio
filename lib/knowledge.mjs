export function documents(d) {
  if (!d) return [];
  return [
    {
      path: "/about/",
      title: d.profile.name,
      text: [
        d.profile.role,
        d.profile.about,
        d.profile.location,
        ...d.experience.flatMap((e) => [
          e.role,
          e.company,
          e.period,
          ...e.highlights,
        ]),
        ...Object.values(d.legacy.skills).flat(),
        ...d.legacy.education.map((x) => x.title + " " + x.institution),
        ...d.legacy.achievements,
      ].join("\n"),
    },
    ...(d.customPages || [])
      .filter((p) => p.status === "published")
      .map((p) => ({
        path: "/" + p.slug + "/",
        title: p.title,
        text: [p.summary, ...p.blocks.map((b) => b.text)].join("\n"),
      })),
    ...d.projects
      .filter((p) => p.status !== "draft")
      .map((p) => ({
        path: "/projects/" + p.slug + "/",
        title: p.title,
        text: [p.company, p.description, ...p.stack, ...p.body].join("\n"),
      })),
    ...d.posts
      .filter((x) => x.status === "published")
      .map((p) => ({
        path: "/blog/" + p.slug + "/",
        title: p.title,
        text: [p.summary, ...p.blocks.map((b) => b.text)].join("\n"),
      })),
    {
      path: "/resume/",
      title: "Qualifications and earlier projects",
      text: [
        ...d.legacy.certifications.map((c) => c.issuer + " " + c.title),
        ...d.legacy.projects.map((p) => p.title + " " + p.description),
      ].join("\n"),
    },
  ];
}
export function retrieve(items, query, limit = 5) {
  const tokens = [
    ...new Set(query.toLowerCase().match(/[\p{L}\p{N}+#.]+/gu) || []),
  ].filter(
    (x) =>
      x.length > 1 &&
      ![
        "the",
        "what",
        "and",
        "does",
        "how",
        "with",
        "your",
        "that",
        "about",
        "has",
        "are",
        "you",
        "tell",
        "his",
        "work",
      ].includes(x),
  );
  const chunks = items.flatMap((item) => {
    const parts = item.text.match(/[\s\S]{1,1400}/g) || [""];
    return parts.map((t, i) => ({
      ...item,
      text: t,
      score:
        tokens.reduce(
          (n, w) =>
            n +
            (item.title.toLowerCase().includes(w) ? 5 : 0) +
            (t.toLowerCase().includes(w) ? 1 : 0),
          0,
        ) + (i === 0 ? 0.01 : 0),
    }));
  });
  return chunks
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ path, title, text }) => ({ path, title, text }));
}
