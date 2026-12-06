import Control from "../components/Control";
import { useState, useEffect } from "react";

import { signIn, signOut } from "next-auth/react";
import { Blocks, Icon } from "../components/Portfolio";
import { templates, blank } from "../lib/templates.mjs";
async function request(path, body) {
  const result = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  if (!result.ok) throw new Error("Request failed. Please try again.");
  return result.json();
}
const human = (x) =>
  x.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const names = {
  art: "Cover image URL",
  url: "URL",
  body: "Project overview",
  legacy: "Background",
  posts: "Blog",
  customPages: "Pages",
  profile: "Profile",
  seo: "SEO",
  pageCopy: "Page content",
  terminalStack: "Terminal stack",
};
function Field({ name, value, change, group = "", files = [] }) {
  const title = names[name] || human(name);
  if (Array.isArray(value)) {
    const template =
      templates[group === "legacy" && name === "projects" ? "earlier" : name] ??
      "";
    function move(i, by) {
      const items = [...value];
      [items[i], items[i + by]] = [items[i + by], items[i]];
      change(items);
    }
    return (
      <fieldset>
        <legend>{title}</legend>
        {value.map((v, i) => (
          <div className="item" key={i}>
            <div className="item-bar">
              <b>{v.title || v.company || v.type || title + " " + (i + 1)}</b>
              <button type="button" disabled={!i} onClick={() => move(i, -1)}>
                Up
              </button>
              <button
                type="button"
                disabled={i === value.length - 1}
                onClick={() => move(i, 1)}
              >
                Down
              </button>
              <button
                type="button"
                onClick={() => change(value.filter((_, j) => j !== i))}
              >
                Remove
              </button>
            </div>
            <Field
              name={name === "blocks" ? "block" : "value"}
              group={name}
              value={v}
              files={files}
              change={(next) =>
                change(value.map((x, j) => (i === j ? next : x)))
              }
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => {
            const v = structuredClone(template);
            if (name === "posts")
              v.date = new Date().toISOString().slice(0, 10);
            change([...value, v]);
          }}
        >
          + Add{" "}
          {{
            blocks: "block",
            posts: "blog post",
            customPages: "page",
            projects: group === "legacy" ? "earlier project" : "project",
            body: "paragraph",
            stack: "technology",
          }[name] || "item"}
        </button>
      </fieldset>
    );
  }
  if (value && typeof value === "object") {
    let fields = { ...value };
    if (name === "pages")
      fields = Object.fromEntries(
        ["/projects/", "/about/", "/resume/", "/blog/"].map((path) => [
          path,
          value[path] || { title: "", description: "" },
        ]),
      );
    if (name === "seo") fields = { pages: {}, ...fields };
    if (name === "zerux") fields = { docs: "", ...fields };
    if (
      (group === "projects" && "slug" in fields) ||
      (group === "posts" && "slug" in fields)
    )
      fields = {
        ...(group === "projects" ? { status: "published" } : {}),
        seoTitle: "",
        seoDescription: "",
        ...fields,
      };
    if (name === "block" && value.type === "image")
      fields = { ...fields, url: value.url || "" };
    return (
      <div className="field-grid">
        {name.startsWith("/") && <h3>{name}</h3>}
        {Object.entries(fields)
          .filter(([key]) => key !== "id")
          .map(([k, v]) => (
            <Field
              key={k}
              name={k}
              group={name}
              files={files}
              value={v}
              change={(next) => change({ ...value, [k]: next })}
            />
          ))}
      </div>
    );
  }
  if (name === "type" || name === "status") {
    const options =
      name === "type"
        ? ["paragraph", "heading", "list", "code", "quote", "image"]
        : ["draft", "published"];
    return (
      <label>
        {title}
        <select value={value} onChange={(e) => change(e.target.value)}>
          {options.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    );
  }
  if (
    [
      "text",
      "about",
      "intro",
      "description",
      "summary",
      "seoDescription",
    ].includes(name) ||
    name === "value"
  )
    return (
      <label>
        {name === "text"
          ? "Block text (Markdown supported) or image description"
          : title}
        <textarea
          rows={3}
          value={value || ""}
          onChange={(e) => change(e.target.value)}
        />
      </label>
    );
  return (
    <label>
      {title}
      <input
        list={["art", "url"].includes(name) ? "media-list" : undefined}
        type={name === "date" ? "date" : "text"}
        value={value || ""}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export default function Studio({ who, initial, providers, demo = false }) {
  const [d, setD] = useState({
      customPages: [],
      ...(initial?.data || blank()),
    }),
    [rev, setRev] = useState(initial?.rev || 0),
    [tab, setTab] = useState("overview"),
    [message, setMessage] = useState(""),
    [files, setFiles] = useState([]),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState(false),
    [dirty, setDirty] = useState(false);
  async function action(fn) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function key(register) {
    const web = await import("@simplewebauthn/browser");
    const { ticket, options } = await request(
      "/api/passkey/" + (register ? "register" : "login"),
    );
    if (register) {
      const response = await web.startRegistration({ optionsJSON: options });
      await request("/api/passkey/finish", { ticket, response });
      setMessage("Passkey registered.");
    } else {
      const response = await web.startAuthentication({ optionsJSON: options });
      const result = await signIn("passkey", {
        ticket,
        response: JSON.stringify(response),
        redirect: false,
      });
      if (result?.error) throw new Error("Passkey sign-in failed.");
      location.reload();
    }
  }
  async function save() {
    if (demo) {
      localStorage.setItem("studio-demo", JSON.stringify(d));
      setDirty(false);
      setMessage("Preview saved in this browser only.");
      return;
    }
    const result = await fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: d, rev }),
    });
    const body = await result.json();
    if (!result.ok) throw new Error(body.error || "Save failed.");
    setRev(body.rev);
    setD((current) => ({
      ...current,
      posts: current.posts.map((p) => ({
        ...p,
        id: body.articles.find((a) => a.slug === p.slug)?.id || p.id,
      })),
    }));
    setDirty(false);
    setMessage("Changes saved.");
  }
  async function media() {
    const res = await fetch("/api/files");
    if (!res.ok) throw new Error("Could not load media.");
    setFiles(await res.json());
  }
  const [selected, select] = useState(null),
    [query, search] = useState(""),
    [filter, setFilter] = useState("all");
  const collections = {
    projects: "project",
    posts: "post",
    customPages: "page",
  };
  const groups = [
    ["Workspace", "overview", "projects", "posts", "customPages", "media"],
    ["Portfolio", "profile", "experience", "legacy", "pageCopy", "seo"],
    ["Manage", "appearance", "assistant", "newsletter", "audit", "account"],
  ];
  const label = (t) =>
    ({
      overview: "Overview",
      media: "Media library",
      appearance: "Appearance",
      assistant: "AI & security",
      newsletter: "Newsletter",
      audit: "Activity log",
      account: "Account",
      pageCopy: "Site copy",
      legacy: "Skills & education",
      posts: "Blog",
      customPages: "Pages",
      seo: "SEO",
    })[t] || human(t);
  const glyphs = {
    overview: "grid",
    projects: "layers",
    posts: "book",
    customPages: "file",
    media: "download",
    profile: "pin",
    experience: "branch",
    legacy: "book",
    pageCopy: "copy",
    seo: "code",
    appearance: "layers",
    assistant: "terminal",
    newsletter: "mail",
    audit: "branch",
    account: "pin",
  };
  const collection = collections[tab],
    item = collection ? d[tab][selected] : null;
  function open(section, index = null) {
    setTab(section);
    select(index);
    search("");
    setFilter("all");
    setPreview(false);
    setMessage("");
    if (section === "media" && !demo) action(media);
    window.scrollTo(0, 0);
  }
  function update(section, value) {
    setD((current) => ({ ...current, [section]: value }));
    setDirty(true);
    setMessage("");
  }
  function create(section) {
    const next = structuredClone(templates[section]);
    if (section === "posts") next.date = new Date().toISOString().slice(0, 10);
    update(section, [...d[section], next]);
    open(section, d[section].length);
  }
  function move(index, amount) {
    const list = [...d[tab]];
    const dest = index + amount;
    [list[index], list[dest]] = [list[dest], list[index]];
    update(tab, list);
  }
  const rows = collection
    ? d[tab]
        .map((v, i) => ({ v, i }))
        .filter(
          ({ v }) =>
            (filter === "all" || (v.status || "published") === filter) &&
            [v.title, v.slug, v.company, v.tag]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
    : [];
  useEffect(() => {
    if (!dirty) return;
    function warn(e) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <main className="desk">
      {!who ? (
        <section className="signin">
          <a href="/">← Back to portfolio</a>
          <h1>Portfolio Studio</h1>
          <p>Sign in with your authorized account.</p>
          {providers.map((p) => (
            <button
              className="primary"
              key={p}
              disabled={busy}
              onClick={() => signIn(p, { callbackUrl: "/admin/" })}
            >
              Continue with {p === "github" ? "GitHub" : "Google"}
            </button>
          ))}
          <button disabled={busy} onClick={() => action(() => key(false))}>
            Sign in with a passkey
          </button>
        </section>
      ) : (
        <>
          <aside className="rail">
            <a href="/" className="wordmark">
              <i />
              Portfolio Studio
            </a>
            {groups.map(([group, ...sections]) => (
              <div key={group}>
                <small>{group}</small>
                {sections.map((t) => (
                  <button
                    key={t}
                    aria-current={t === tab ? "page" : undefined}
                    onClick={() => open(t)}
                  >
                    <Icon name={glyphs[t]} />
                    {label(t)}
                  </button>
                ))}
              </div>
            ))}
            <a href="/" target="_blank" rel="noreferrer">
              View site ↗
            </a>
          </aside>
          <div className="workspace">
            <header className="toolbar">
              <span>
                {demo
                  ? "Interactive preview"
                  : d.profile.brand + d.profile.domain || "Portfolio"}
              </span>
              <div>
                {dirty && <span>Unsaved changes</span>}
                <button
                  disabled={busy || !dirty}
                  className="primary"
                  onClick={() => action(save)}
                >
                  {busy
                    ? "Working…"
                    : demo
                      ? "Save locally"
                      : "Save all changes"}
                </button>
                <button
                  className="avatar"
                  aria-label="Account"
                  onClick={() => open("account")}
                >
                  {(d.profile.name || who.login || "A").slice(0, 1)}
                </button>
              </div>
            </header>
            <section
              className="workspace-body"
              inert={busy}
              key={tab + selected}
            >
              <div className="row-heading">
                <h1>
                  {item ? (
                    <>
                      <button className="back" onClick={() => open(tab)}>
                        ← {label(tab)}
                      </button>
                      {item.title || "New " + collection}
                    </>
                  ) : (
                    label(tab)
                  )}
                </h1>
                {tab === "overview" ? (
                  <button className="primary" onClick={() => create("posts")}>
                    ＋ New post
                  </button>
                ) : collection && !item ? (
                  <button className="primary" onClick={() => create(tab)}>
                    ＋ New {collection}
                  </button>
                ) : null}
              </div>
              {tab === "overview" ? (
                <>
                  <section className="site-banner">
                    <small>Portfolio</small>
                    <h2>{d.profile.name || "Set up your profile"}</h2>
                    <p>{d.profile.role}</p>
                    <button onClick={() => open("profile")}>
                      Edit profile
                    </button>{" "}
                    <a href="/" target="_blank" rel="noreferrer">
                      Visit site ↗
                    </a>
                  </section>
                  <div className="stats">
                    {Object.keys(collections).map((t) => (
                      <button key={t} onClick={() => open(t)}>
                        <span>
                          <Icon name={glyphs[t]} />
                          {label(t)} ↗
                        </span>
                        <strong>{d[t].length}</strong>
                        <small>
                          {d[t].filter((v) => v.status !== "draft").length}{" "}
                          published ·{" "}
                          {d[t].filter((v) => v.status === "draft").length}{" "}
                          drafts
                        </small>
                      </button>
                    ))}
                  </div>
                  <div className="overview-grid">
                    <section className="sheet">
                      <div className="row-heading">
                        <h2>Featured projects</h2>
                        <button onClick={() => open("projects")}>
                          Manage →
                        </button>
                      </div>
                      {d.projects
                        .map((v, i) => ({ v, i }))
                        .filter(({ v }) => v.status !== "draft")
                        .slice(0, 3)
                        .map(({ v, i }) => (
                          <button
                            className="record"
                            key={i}
                            onClick={() => open("projects", i)}
                          >
                            {v.art && <img src={v.art} alt="" />}
                            <span>
                              {v.title}
                              <small>{v.company}</small>
                            </span>
                            ↗
                          </button>
                        ))}
                      {!d.projects.some((v) => v.status !== "draft") && (
                        <p>Publish a project to feature it here.</p>
                      )}
                    </section>
                    <section className="sheet shortcuts">
                      <h2>Quick actions</h2>
                      {["projects", "customPages", "posts"].map((t) => (
                        <button key={t} onClick={() => create(t)}>
                          ＋ New {collections[t]}
                        </button>
                      ))}
                      <button onClick={() => open("appearance")}>
                        Customize site →
                      </button>
                      <button onClick={() => open("audit")}>
                        View activity →
                      </button>
                    </section>
                  </div>
                </>
              ) : tab === "account" ? (
                <section className="sheet">
                  <h2>{who.email || who.login}</h2>
                  {demo ? (
                    <p>Account controls are available on your VPS.</p>
                  ) : (
                    <>
                      <button
                        onClick={() => action(() => key(true))}
                        disabled={busy}
                      >
                        Add passkey
                      </button>{" "}
                      <button
                        onClick={() => signOut({ callbackUrl: "/admin/" })}
                      >
                        Sign out
                      </button>
                    </>
                  )}
                </section>
              ) : ["appearance", "assistant", "newsletter", "audit"].includes(
                  tab,
                ) ? (
                <Control section={tab} demo={demo} />
              ) : tab === "media" ? (
                <section className="sheet">
                  <p>
                    {demo && "Uploads require the VPS. "}Uploads receive a
                    shareable URL. Choose a PNG, JPEG, WebP or PDF up to 12 MB.
                  </p>
                  <input
                    aria-label="Upload a file"
                    type="file"
                    disabled={demo}
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (!file) return;
                      action(async () => {
                        const form = new FormData();
                        form.append("file", file);
                        const r = await fetch("/api/files", {
                          method: "POST",
                          body: form,
                        });
                        if (!r.ok) throw new Error("Upload failed.");
                        await media();
                        setMessage("File uploaded.");
                      });
                    }}
                  />
                  {files.map((f) => (
                    <div className="item-bar" key={f.id}>
                      <a href={"/media/" + f.id}>{f.name}</a>
                      <button
                        onClick={() =>
                          action(async () => {
                            await navigator.clipboard.writeText(
                              "/media/" + f.id,
                            );
                            setMessage("URL copied.");
                          })
                        }
                      >
                        Copy URL
                      </button>
                    </div>
                  ))}
                </section>
              ) : collection && !item ? (
                <section className="sheet">
                  <div className="tools">
                    <input
                      aria-label="Search content"
                      placeholder={"Search " + label(tab).toLowerCase()}
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                    <select
                      aria-label="Publication status"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                  {rows.map(({ v, i }) => (
                    <div className="list-line" key={i}>
                      <button className="record" onClick={() => open(tab, i)}>
                        {v.art && <img alt="" src={v.art} />}
                        <span>
                          {v.title || "Untitled " + collection}
                          <small>
                            {tab === "projects"
                              ? "/projects/"
                              : tab === "posts"
                                ? "/blog/"
                                : "/"}
                            {v.slug}/
                          </small>
                        </span>
                        <em data-state={v.status || "published"}>
                          {v.status || "published"}
                        </em>
                      </button>
                      <div>
                        <button
                          aria-label={"Move " + v.title + " up"}
                          disabled={!i}
                          onClick={() => move(i, -1)}
                        >
                          ↑
                        </button>
                        <button
                          aria-label={"Move " + v.title + " down"}
                          disabled={i === d[tab].length - 1}
                          onClick={() => move(i, 1)}
                        >
                          ↓
                        </button>
                        <button onClick={() => open(tab, i)}>Edit</button>
                      </div>
                    </div>
                  ))}
                  {!rows.length && (
                    <p>
                      {d[tab].length
                        ? "No matching results."
                        : "Create your first " +
                          collection +
                          " to get started."}
                    </p>
                  )}
                </section>
              ) : (
                <section className="sheet">
                  {item && (
                    <div className="tools">
                      <button onClick={() => setPreview(!preview)}>
                        {preview ? "Back to editor" : "Preview"}
                      </button>
                      <button
                        className="danger"
                        onClick={() => {
                          if (
                            confirm(
                              "Remove this " +
                                collection +
                                " when you next save?",
                            )
                          ) {
                            update(
                              tab,
                              d[tab].filter((_, i) => i !== selected),
                            );
                            open(tab);
                          }
                        }}
                      >
                        Remove {collection}
                      </button>
                    </div>
                  )}
                  {preview && item ? (
                    <article>
                      <h2>{item.title}</h2>
                      <p>{item.summary || item.description}</p>
                      {item.blocks ? (
                        <Blocks blocks={item.blocks} />
                      ) : (
                        item.body.map((v, i) => <p key={i}>{v}</p>)
                      )}
                    </article>
                  ) : (
                    <Field
                      name={item ? "value" : tab}
                      group={item ? tab : ""}
                      value={item || d[tab]}
                      files={files}
                      change={(v) =>
                        update(
                          tab,
                          item
                            ? d[tab].map((old, i) => (i === selected ? v : old))
                            : v,
                        )
                      }
                    />
                  )}
                </section>
              )}
              <datalist id="media-list">
                {files.map((f) => (
                  <option key={f.id} value={"/media/" + f.id}>
                    {f.name}
                  </option>
                ))}
              </datalist>
            </section>
          </div>
        </>
      )}
      {message && (
        <div className="notice" role="status">
          {message}
          <button aria-label="Dismiss" onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}
    </main>
  );
}
