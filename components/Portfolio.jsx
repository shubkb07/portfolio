import { Navigation, Opening, Art } from "./Current";
import { StudioHeader } from "./Workbench";

import { Subscribe, Contact, Ask, Downloads, Crumbs } from "./Extras";
import Markdown from "react-markdown";
import React from "react";
export const icons = {
  terminal: "M4 6l6 6-6 6m9 0h7",
  file: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  pin: "M12 21s7-6.3 7-12A7 7 0 005 9c0 5.7 7 12 7 12z M14 9a2 2 0 11-4 0 2 2 0 014 0",
  code: "M8 7l-5 5 5 5m8-10 5 5-5 5m-3-14-2 18",
  layers: "M12 2l10 6-10 6L2 8z M3 12l9 5 9-5 M3 16l9 5 9-5",
  menu: "M3 6h18M3 12h18M3 18h18",
  copy: "M8 8h12v13H8z M5 16H3V3h12v2",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  branch:
    "M7 5v15m0-7c8 0 10-2 10-7 M9 4a2 2 0 11-4 0 2 2 0 014 0 M19 4a2 2 0 11-4 0 2 2 0 014 0",
  book: "M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z",
  external: "M14 3h7v7m0-7L11 13M10 5H4v15h15v-6",
};
export function Icon({ name, size = 17 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
const Link = ({ href, children, cls = "", icon }) => (
  <a
    className={cls}
    href={href}
    download={href === "/resume.pdf" ? "Resume.pdf" : undefined}
  >
    {icon && <Icon name={icon} />} {children}
  </a>
);
export const Header = StudioHeader;
const Kicker = ({ children }) => (
  <div className="kicker">
    <i />
    {children}
  </div>
);
function Cards({ projects }) {
  return (
    <div className="cards">
      {projects.map((p, index) => (
        <a
          href={"/projects/" + p.slug + "/"}
          className="card"
          key={p.slug}
          data-group={p.company}
        >
          <Art project={p} index={index} />
          <div className="card-text">
            <div className="micro">
              {p.company} <span>/</span> {p.category}
            </div>
            <h3>{p.title}</h3>
            <p>{p.description}</p>
            <div className="tags">
              {p.stack.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}
function Posts({ posts }) {
  return (
    <div>
      {posts.map((p) => (
        <a className="entry" href={"/blog/" + p.slug + "/"} key={p.slug}>
          <div className="micro">
            {p.tag} · {p.date}
          </div>
          <h3>{p.title}</h3>
          <p>{p.summary}</p>
        </a>
      ))}
    </div>
  );
}
function Experience({ d }) {
  return d.experience.map((e) => (
    <div className="entry" key={e.company}>
      <div className="micro">{e.period}</div>
      <h3>
        {e.role} · {e.company}
      </h3>
      <ul>
        {e.highlights.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
    </div>
  ));
}
const Title = ({ label, title, children }) => (
  <div className="page-title">
    <Kicker>{label}</Kicker>
    <h1>{title}</h1>
    {children && <p>{children}</p>}
  </div>
);
export function Portfolio({
  d,
  path,
  preview = false,
  settings = { theme: "Carbon", pdf: "atlas" },
}) {
  const p = d.profile,
    posts = d.posts.filter((x) => x.status === "published"),
    project = d.projects.find((x) => path === "/projects/" + x.slug + "/"),
    post = posts.find((x) => path === "/blog/" + x.slug + "/");
  const pages = (d.customPages || []).filter(
    (page) => page.status === "published",
  );
  const page = pages.find((item) => path === "/" + item.slug + "/");
  let main;
  if (path === "/")
    main = (
      <>
        <Opening d={d} />
        <section id="work" className="shell district">
          <div className="heading">
            <h2>{d.pageCopy.selectedTitle}</h2>
            <a href="/projects/">All projects ↗</a>
          </div>
          <Cards projects={d.projects.slice(0, 3)} />
        </section>
        <div className="flow">
          <section className="bio shell">
            <div className="orbit" aria-hidden="true">
              {Array.from({ length: 24 }, (_, i) => (
                <i key={i} style={{ "--i": i }} />
              ))}
            </div>
            <div>
              <h2>About me</h2>
              <p>{p.about}</p>
              <a className="btn" href="/about/">
                More about {p.name.split(" ")[0]} ↗
              </a>
            </div>
          </section>
          <section className="shell career" id="experience">
            <div className="heading">
              <h2>Experience</h2>
              <a href="/resume/">Résumé ↗</a>
            </div>
            <div className="history">
              {d.experience.map((e) => (
                <article key={e.company + e.period} className="job">
                  <small>{e.period}</small>
                  <h3>{e.company}</h3>
                  <b>{e.role}</b>
                  <ul>
                    {e.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
          <section className="shell stories">
            <div className="heading">
              <h2>Blog</h2>
              <a href="/blog/">All posts ↗</a>
            </div>
            <Posts posts={posts.slice(0, 3)} />
            {!posts.length && <p>No posts yet.</p>}
          </section>
          <div className="shell">
            <Subscribe preview={preview} />
          </div>
          <section className="contact-finale">
            <a href="/contact/">Get in touch ↗</a>
          </section>
        </div>
      </>
    );
  else if (page)
    main = (
      <article className="shell inside article">
        <h1>{page.title}</h1>
        <p>{page.summary}</p>
        <Blocks blocks={page.blocks} />
      </article>
    );
  else if (path === "/contact/") main = <Contact p={p} preview={preview} />;
  else if (path === "/ask/")
    main = <Ask settings={settings} preview={preview} />;
  else if (path === "/admin/" && preview)
    main = (
      <article className="shell inside article">
        <h1>Portfolio studio</h1>
        <p>
          On your VPS domain, open <code>/admin/</code> and sign in with an
          allowlisted Google or GitHub account. Select{" "}
          <strong>Add passkey</strong> after signing in. This private preview
          uses ChatGPT login.
        </p>
      </article>
    );
  else if (path === "/projects/")
    main = (
      <section className="shell inside">
        <Title label="Portfolio" title={d.pageCopy.archiveTitle}>
          {d.pageCopy.archiveIntro}
        </Title>
        <div className="filters" aria-label="Project filters">
          {["All", ...new Set(d.projects.map((x) => x.company))].map((x, i) => (
            <button key={x} aria-pressed={i === 0} data-filter={x}>
              {x}
            </button>
          ))}
        </div>
        <Cards projects={d.projects} />
        <h2>Earlier projects</h2>
        {d.legacy.projects.map((x) => (
          <div key={x.title} className="entry">
            <h3>{x.title}</h3>
            <p>{x.description}</p>
            {x.url && (
              <Link href={x.url} cls="text-link">
                Repository
              </Link>
            )}
          </div>
        ))}
      </section>
    );
  else if (project)
    main = (
      <article className="shell inside article case-file">
        <Link href="/projects/" cls="text-link">
          Project archive
        </Link>
        <Title
          label={project.company + " / " + project.category}
          title={project.title}
        >
          {project.description}
        </Title>
        <Art project={project} index={d.projects.indexOf(project)} />
        <div className="case-layout">
          <aside className="case-spec">
            <dl>
              <dt>Company</dt>
              <dd>{project.company}</dd>
              <dt>Discipline</dt>
              <dd>{project.category}</dd>
              <dt>Technology</dt>
              <dd>{project.stack.join(", ")}</dd>
            </dl>
          </aside>
          <div>
            <h2>Project overview</h2>
            {project.body.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
            <div className="tags">
              {project.stack.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
            <div className="actions">
              {project.url && (
                <Link cls="btn secondary" href={project.url} icon="external">
                  Visit project
                </Link>
              )}
              {project.slug === "zeruxjs" && d.legacy.zerux.docs && (
                <Link cls="btn secondary" href={d.legacy.zerux.docs}>
                  Package documentation
                </Link>
              )}
            </div>
          </div>
        </div>
        {d.projects.length > 1 && (
          <a
            className="next-project"
            href={
              "/projects/" +
              d.projects[(d.projects.indexOf(project) + 1) % d.projects.length]
                .slug +
              "/"
            }
          >
            <small>Next project</small>
            <strong>
              {
                d.projects[
                  (d.projects.indexOf(project) + 1) % d.projects.length
                ].title
              }
            </strong>
          </a>
        )}
      </article>
    );
  else if (path === "/about/" || path === "/resume/")
    main = (
      <article className="shell inside article dossier">
        <div className="dossier-lead">
          <Title label={path === "/about/" ? "About" : "Résumé"} title={p.name}>
            {p.role} · {p.location}
          </Title>
          <div className="actions">
            <Link href="#document" cls="btn primary" icon="download">
              Download résumé
            </Link>
            <Link href={"mailto:" + p.email} cls="btn secondary" icon="mail">
              Email me
            </Link>
          </div>
          <p>{p.about}</p>
        </div>
        <div className="dossier-body">
          <h2>Experience</h2>
          <Experience d={d} />
          <h2>Selected projects</h2>
          {d.projects.map((x) => (
            <p key={x.slug}>
              <Link cls="text-link" href={"/projects/" + x.slug + "/"}>
                {x.title}
              </Link>{" "}
              · {x.description}
            </p>
          ))}
          <section id="document">
            <Downloads layout={settings.pdf} />
          </section>
          <h2>Technical skills</h2>
          {Object.entries(d.legacy.skills).map(([k, v]) => (
            <p key={k}>
              <b className="cap">{k}</b> · {v.join(", ")}
            </p>
          ))}
          <h2>Education</h2>
          {d.legacy.education.map((e) => (
            <p key={e.title}>
              <b>{e.title}</b> · {e.institution}{" "}
              {e.specialization && "· " + e.specialization}
            </p>
          ))}
          <h2>Contributions & achievements</h2>
          <ul>
            {d.legacy.achievements.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <details>
            <summary>Certifications ({d.legacy.certifications.length})</summary>
            {d.legacy.certifications.map((c) => (
              <p key={c.url}>
                <a href={c.url}>{c.title}</a> · {c.issuer}
              </p>
            ))}
          </details>
        </div>
      </article>
    );
  else if (path === "/blog/")
    main = (
      <section className="shell inside article journal-index">
        <Title
          label=""
          title={
            /^(field notes|journal|writing)\.?$/i.test(d.pageCopy.blogTitle)
              ? "Blog"
              : d.pageCopy.blogTitle || "Blog"
          }
        >
          {d.pageCopy.blogIntro}
        </Title>
        <div className="journal-list">
          {posts.map((post) => (
            <a key={post.slug} href={"/blog/" + post.slug + "/"}>
              <div className="spec-label">
                {post.tag} / {post.date}
              </div>
              <h2>{post.title}</h2>
              <p>{post.summary}</p>
              <span>Read post ↗</span>
            </a>
          ))}
        </div>
        <Subscribe preview={preview} />
        {!posts.length && <p>No published articles yet.</p>}
      </section>
    );
  else if (post)
    main = (
      <article className="shell inside article">
        <Link href="/blog/" cls="text-link">
          Back to Blog
        </Link>
        <Title label={post.tag + " / " + post.date} title={post.title}>
          {post.summary}
        </Title>
        <nav className="toc" aria-label="Table of contents">
          <strong>In this article</strong>
          {post.blocks.map(
            (b, i) =>
              b.type === "heading" && (
                <a key={i} href={"#section-" + i}>
                  {b.text}
                </a>
              ),
          )}
        </nav>
        <Blocks blocks={post.blocks} />
        <Subscribe preview={preview} />
      </article>
    );
  else
    main = (
      <section className="shell inside">
        <Title label="404" title="Page not found." />
        <Link href="/">Return home</Link>
      </section>
    );
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <div
        className={path === "/" ? "design current home" : "design current"}
        data-theme={settings.theme}
      >
        <Navigation path={path} p={p} />
        <div className="reading-progress" aria-hidden="true" />
        <Crumbs path={path} />
        <main id="main">{main}</main>
        <footer>
          <div className="shell footer-inner">
            <span>
              {p.name} <span className="foot-dot">/</span> {p.location}
            </span>
            <div>
              {pages.map((item) => (
                <a key={item.slug} data-page="" href={"/" + item.slug + "/"}>
                  {item.title}
                </a>
              ))}
              <Link href={p.github}>GitHub</Link>
              <Link href={p.linkedin}>LinkedIn</Link>
              <Link href="/contact/">Contact</Link>
              <Link href="/admin/">Studio login</Link>
              <label className="design-picker">
                Theme{" "}
                <select
                  aria-label="Preview site theme"
                  data-theme-select=""
                  defaultValue={settings.theme}
                >
                  {["Carbon", "Paper", "Midnight"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
export function Blocks({ blocks }) {
  return blocks.map(({ type, text, url }, i) =>
    type === "heading" ? (
      <h2 key={i} id={"section-" + i}>
        {text}
      </h2>
    ) : type === "quote" ? (
      <blockquote key={i}>{text}</blockquote>
    ) : type === "code" ? (
      <pre key={i}>
        <code>{text}</code>
      </pre>
    ) : type === "list" ? (
      <ul key={i}>
        {text.split("\n").map((x, j) => (
          <li key={j}>{x}</li>
        ))}
      </ul>
    ) : type === "image" ? (
      <figure key={i}>
        <img src={url} alt={text} />
      </figure>
    ) : (
      <Markdown
        key={i}
        skipHtml
        allowedElements={["p", "em", "strong", "code", "a", "br"]}
        unwrapDisallowed
      >
        {text}
      </Markdown>
    ),
  );
}
