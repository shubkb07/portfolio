import Control from "../components/Control";
import { useState } from "react";
import Head from "next/head";
import { signIn, signOut } from "next-auth/react";
import { Blocks, Icon } from "../components/Portfolio";
import { templates, blank } from "../lib/templates.mjs";
import { session } from "../lib/auth";
import { readAdmin } from "../lib/store.mjs";
export async function getServerSideProps({ req, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  const who = (await session(req, res))?.identity;
  return {
    props: {
      who: who || null,
      initial: who ? await readAdmin() : null,
      providers: [
        process.env.GOOGLE_CLIENT_ID && "google",
        process.env.GITHUB_ID && "github",
      ].filter(Boolean),
    },
  };
}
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
export default function Studio({ who, initial, providers }) {
  const [d, setD] = useState({
      customPages: [],
      ...(initial?.data || blank()),
    }),
    [rev, setRev] = useState(initial?.rev || 0),
    [tab, setTab] = useState("profile"),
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
  const tabs = [
    "pageCopy",
    "profile",
    "projects",
    "experience",
    "legacy",
    "posts",
    "customPages",
    "seo",
    "media",
  ];
  return (
    <main className="shell studio">
      <Head>
        <title>Portfolio studio</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <a className="text-link" href="/">
        Portfolio home
      </a>
      <h1>
        Portfolio studio<span className="dot">.</span>
      </h1>
      {!who ? (
        <section className="login">
          <p>
            Sign in using an allowlisted Google or GitHub account. After your
            first login select Add passkey for future visits.
          </p>
          {providers.map((p) => (
            <button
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
          <div className="studio-bar">
            <span>{who.email || who.login}</span>
            <button onClick={() => action(() => key(true))} disabled={busy}>
              Add passkey
            </button>
            <button onClick={() => signOut({ callbackUrl: "/admin/" })}>
              Sign out
            </button>
          </div>
          <Control />
          <div className="studio-tabs">
            {tabs.map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  setTab(t);
                  setPreview(false);
                  if (t === "media") action(media);
                }}
              >
                {names[t] || human(t)}
              </button>
            ))}
          </div>
          {tab === "media" ? (
            <section>
              <h2>Media library</h2>
              <p>
                Uploads receive a shareable URL. Choose a PNG, JPEG, WebP or PDF
                up to 12 MB.
              </p>
              <input
                aria-label="Upload a file"
                type="file"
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
                        await navigator.clipboard.writeText("/media/" + f.id);
                        setMessage("URL copied.");
                      })
                    }
                  >
                    Copy URL
                  </button>
                </div>
              ))}
            </section>
          ) : (
            <>
              {["posts", "projects", "customPages"].includes(tab) && (
                <>
                  {" "}
                  <p>
                    New items start as drafts. Select published and save changes
                    to make them live. The slug sets the URL.
                  </p>
                  <button onClick={() => setPreview(!preview)}>
                    {preview ? "Edit content" : "Preview content"}
                  </button>
                </>
              )}
              {preview ? (
                d[tab].map((post, index) => (
                  <article className="article" key={index}>
                    <small>
                      {post.status || "published"} ·{" "}
                      {tab === "posts"
                        ? "/blog/"
                        : tab === "projects"
                          ? "/projects/"
                          : "/"}
                      {post.slug}/
                    </small>
                    <h2>{post.title}</h2>
                    <p>{post.summary || post.description}</p>
                    {post.blocks ? (
                      <Blocks blocks={post.blocks} />
                    ) : (
                      post.body.map((line, i) => <p key={i}>{line}</p>)
                    )}
                  </article>
                ))
              ) : (
                <Field
                  name={tab}
                  value={d[tab]}
                  change={(v) => {
                    setD({ ...d, [tab]: v });
                    setDirty(true);
                  }}
                  files={files}
                />
              )}
              <div className="savebar">
                <button
                  className="btn primary"
                  disabled={busy || !dirty}
                  onClick={() => action(save)}
                >
                  <Icon name="file" />
                  Save changes
                </button>
                <span>{dirty ? "Unsaved changes" : "Saved"}</span>
              </div>
            </>
          )}
          <datalist id="media-list">
            {files.map((f) => (
              <option key={f.id} value={"/media/" + f.id}>
                {f.name}
              </option>
            ))}
          </datalist>
        </>
      )}
      <p className="notice" role="status">
        {message}
      </p>
    </main>
  );
}
