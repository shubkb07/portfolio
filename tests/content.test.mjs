import test from "node:test";
import assert from "node:assert/strict";
import { sample } from "../scripts/sample.mjs";
import { routes, model, publicData, metadata } from "../lib/model.mjs";
import { allowed } from "../lib/identity.mjs";
import { blank } from "../lib/templates.mjs";
test("import contains full portfolio and all certificates", async () => {
  const d = await sample();
  assert.equal(d.projects.length, 7);
  assert.equal(d.legacy.certifications.length, 15);
  assert.equal(d.experience[0].company, "Technopixar");
  assert.equal(blank().projects.length, 0);
});
test("drafts never reach public data or sitemap", async () => {
  const d = await sample();
  d.posts[0].status = "draft";
  assert.equal(publicData(d).posts.length, 0);
  assert.equal(routes(d).includes("/blog/" + d.posts[0].slug + "/"), false);
});
test("reject duplicate slugs and executable URLs", async () => {
  const d = await sample();
  d.projects.push(d.projects[0]);
  assert.equal(model.safeParse(d).success, false);
  d.projects.pop();
  d.profile.github = "javascript:alert(1)";
  assert.equal(model.safeParse(d).success, false);
});
test("exact allowlist with multiple emails and provider-scoped usernames", () => {
  const env = {
    ADMIN_EMAILS: "a@example.com,b@example.com",
    ADMIN_GITHUB_USERS: "One,Two",
  };
  assert.ok(allowed({ email: "B@example.com" }, env));
  assert.ok(allowed({ provider: "github", login: "two" }, env));
  assert.ok(!allowed({ provider: "google", login: "two" }, env));
  assert.ok(!allowed({ email: "xxa@example.com" }, env));
  assert.ok(!allowed({ email: "a@example.com" }, {}));
});
test("per-project metadata overrides", async () => {
  const d = await sample();
  d.projects[0].seoTitle = "Case study";
  assert.equal(metadata(d, "/projects/quiphire/").title, "Case study");
});
test("standalone pages and projects respect publication status and reserved URLs", async () => {
  const data = await sample();
  data.customPages = [
    {
      slug: "services",
      title: "Services",
      summary: "Web development",
      blocks: [],
      status: "draft",
    },
  ];
  data.projects[0].status = "draft";
  const draft = model.parse(data);
  assert.equal(publicData(draft).customPages.length, 0);
  assert.ok(!routes(draft).includes("/services/"));
  assert.ok(!routes(draft).includes("/projects/quiphire/"));
  assert.ok(!publicData(draft).projects.some((p) => p.slug === "quiphire"));
  data.customPages[0].status = "published";
  assert.ok(routes(publicData(model.parse(data))).includes("/services/"));
  assert.equal(metadata(data, "/services/").description, "Web development");
  data.customPages[0].slug = "admin";
  assert.equal(model.safeParse(data).success, false);
  delete data.customPages;
  delete data.projects[0].status;
  assert.equal(model.parse(data).projects[0].status, "published");
});
