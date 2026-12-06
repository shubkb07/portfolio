import { z } from "zod";
const short = z.string().max(300),
  text = z.string().max(30000),
  http = z
    .string()
    .url()
    .regex(/^https?:\/\//i),
  asset = z.string().regex(/^\/(media\/[a-f0-9]{64}|art\/[a-z0-9-]+\.webp)$/),
  slug = z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100);
const link = z.union([http, z.literal("")]),
  list = z.array(short),
  optionalUrl = link.optional();
const project = z.object({
  status: z.enum(["draft", "published"]).default("published"),
  slug,
  title: short.min(1),
  company: short,
  category: short,
  description: text,
  stack: list,
  url: link,
  body: z.array(text),
  art: z.union([asset, z.literal("")]),
  seoTitle: short.optional(),
  seoDescription: short.optional(),
});
const post = z.object({
  id: z.uuid().optional(),
  slug,
  title: short.min(1),
  summary: text,
  date: z.iso.date(),
  status: z.enum(["draft", "published"]),
  tag: short,
  blocks: z.array(
    z
      .object({
        type: z.enum([
          "paragraph",
          "heading",
          "list",
          "code",
          "quote",
          "image",
        ]),
        text,
        url: asset.optional(),
      })
      .refine((b) => b.type !== "image" || !!b.url, "Image needs a media URL"),
  ),
  seoTitle: short.optional(),
  seoDescription: short.optional(),
});
const reserved = new Set([
  "admin",
  "api",
  "projects",
  "about",
  "resume",
  "contact",
  "ask",
  "blog",
  "newsletter",
  "media",
  "downloads",
  "mcp",
  "art",
  "fonts",
  "404",
  "500",
]);
const standalone = post.omit({ id: true, date: true, tag: true }).extend({
  slug: slug.refine(
    (value) => !reserved.has(value),
    "This URL belongs to the site. Choose another slug.",
  ),
});
function unique(schema) {
  return z
    .array(schema)
    .max(2000)
    .refine(
      (rows) => new Set(rows.map((x) => x.slug)).size === rows.length,
      "Slugs must be unique",
    );
}
export const model = z.object({
  pageCopy: z.object({
    heroLabel: short,
    selectedTitle: short,
    archiveTitle: short,
    archiveIntro: short,
    blogTitle: short,
    blogIntro: short,
  }),
  profile: z.object({
    name: short.min(1),
    role: short,
    intro: text,
    about: text,
    location: short,
    email: z.email(),
    github: http,
    linkedin: http,
    brand: short,
    domain: short,
    terminalStack: list,
    database: short,
    cache: short,
  }),
  seo: z.object({
    title: short,
    description: short,
    pages: z
      .record(z.string(), z.object({ title: short, description: short }))
      .default({}),
  }),
  projects: unique(project),
  posts: unique(post),
  customPages: unique(standalone).default([]),
  experience: z.array(
    z.object({
      company: short,
      role: short,
      period: short,
      highlights: z.array(text),
    }),
  ),
  legacy: z.object({
    education: z.array(
      z.object({
        title: short,
        specialization: short.optional(),
        institution: short,
      }),
    ),
    projects: z.array(
      z.object({
        title: short,
        description: text,
        tags: list,
        url: optionalUrl,
      }),
    ),
    certifications: z.array(
      z.object({
        title: short,
        issuer: short,
        date: short.optional(),
        url: z.union([http, asset]),
      }),
    ),
    skills: z.record(z.string(), list),
    achievements: list,
    zerux: z.object({ docs: link.optional() }),
  }),
});
export function publicData(data) {
  return {
    ...data,
    projects: data.projects.filter((p) => p.status !== "draft"),
    customPages: (data.customPages || []).filter(
      (p) => p.status === "published",
    ),
    posts: data.posts.filter((p) => p.status === "published"),
  };
}
export function routes(d) {
  return [
    "/",
    "/projects/",
    "/about/",
    "/resume/",
    "/contact/",
    "/ask/",
    "/blog/",
    ...(d.customPages || [])
      .filter((p) => p.status === "published")
      .map((p) => "/" + p.slug + "/"),
    ...d.projects
      .filter((p) => p.status !== "draft")
      .map((x) => "/projects/" + x.slug + "/"),
    ...d.posts
      .filter((x) => x.status === "published")
      .map((x) => "/blog/" + x.slug + "/"),
  ];
}
export function metadata(d, path) {
  const item =
    (d.customPages || []).find(
      (p) => p.status === "published" && path === "/" + p.slug + "/",
    ) ||
    d.projects.find((p) => path === "/projects/" + p.slug + "/") ||
    d.posts.find((p) => path === "/blog/" + p.slug + "/");
  const label = {
    "/projects/": "Projects",
    "/about/": "About",
    "/contact/": "Contact",
    "/ask/": "Portfolio assistant",
    "/resume/": "Résumé",
    "/blog/": "Blog",
  }[path];
  return {
    title:
      item?.seoTitle ||
      d.seo.pages?.[path]?.title ||
      (item
        ? item.title + " | " + d.profile.name
        : label
          ? label + " | " + d.profile.name
          : d.seo.title),
    description:
      item?.seoDescription ||
      d.seo.pages?.[path]?.description ||
      item?.description ||
      item?.summary ||
      d.seo.description,
    image: item?.art || d.projects.find((p) => p.art)?.art,
  };
}
