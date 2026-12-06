import React from "react";
export function Atlas({ p }) {
  const layers = [
    p.terminalStack[0],
    p.terminalStack[1],
    p.database,
    p.cache,
  ].filter(Boolean);
  return (
    <div className="atlas">
      <div className="atlas-bar">
        <span className="micro">Stack explorer</span>
        <span className="micro">{p.location}</span>
      </div>
      <div className="atlas-map">
        <div
          className="terrain-art"
          role="img"
          aria-label="Wireframe terrain representing the development stack"
        />

        <canvas
          className="terrain-live"
          width="880"
          height="440"
          aria-hidden="true"
        />
        <output>{layers[0]}</output>
        <button type="button" className="motion-toggle" hidden>
          Pause animation
        </button>
      </div>
      <div className="layer-list">
        {layers.map((l, i) => (
          <button type="button" data-layer={l} aria-pressed={!i} key={i}>
            {["Interface", "Runtime", "Database", "Cache"][i]}
          </button>
        ))}
      </div>
    </div>
  );
}
export function DeepDive({ d }) {
  const choices = d.projects.filter((p) => p.body.length).slice(0, 4);
  return (
    <>
      <section className="shell district" id="case-studies">
        <div className="kicker">
          <i />
          Case studies
        </div>
        <h2>
          Behind the build<span className="dot">.</span>
        </h2>
        <div className="cases">
          <div className="case-menu">
            {choices.map((p, i) => (
              <button key={p.slug} data-case={p.slug} aria-pressed={!i}>
                <small>{p.company}</small>
                <b>{p.title}</b>
              </button>
            ))}
          </div>
          <div>
            {choices.map((p, i) => (
              <article
                className="study"
                key={p.slug}
                data-study={p.slug}
                hidden={!!i}
              >
                <div className="micro">{p.category}</div>
                <h3>{p.title}</h3>
                {p.body.slice(0, 2).map((s) => (
                  <p key={s}>{s}</p>
                ))}
                <a href={"/projects/" + p.slug + "/"}>Read project overview</a>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="shell district">
        <div className="kicker">
          <i />
          Toolkit
        </div>
        <h2>
          Tools of the trade<span className="dot">.</span>
        </h2>
        {Object.entries(d.legacy.skills).map(([k, v], i) => (
          <details className="tool-group" key={k} open={!i}>
            <summary>
              {k}
              <small>{v.length} tools</small>
            </summary>
            <div className="tags">
              {v.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          </details>
        ))}
      </section>
    </>
  );
}
export function Subscribe({ preview }) {
  return (
    <section className="sub-panel" id="newsletter">
      <div>
        <div className="kicker">
          <i />
          Newsletter
        </div>
        <h2>
          Blog updates by email<span className="dot">.</span>
        </h2>
        <p>
          Receive new engineering articles as they’re published. Unsubscribe
          from any issue.
        </p>
      </div>
      <form data-send="" method="post" action="/api/messages/subscribe">
        <label>
          Email address
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            disabled={preview}
          />
        </label>
        <label className="consent">
          <input
            type="checkbox"
            required
            name="consent"
            value="yes"
            disabled={preview}
          />{" "}
          Email me new articles.
        </label>
        <button className="btn primary" disabled={preview}>
          Subscribe
        </button>
        <p role="status">
          {preview
            ? "Subscriptions open on the VPS site once email is connected."
            : ""}
        </p>
      </form>
    </section>
  );
}
export function Contact({ p, preview }) {
  return (
    <section className="shell inside">
      <div className="kicker">
        <i />
        Contact
      </div>
      <h1>
        Let’s build something<span className="dot">.</span>
      </h1>
      <div className="contact-grid">
        <div>
          <p>Have a project in mind or a question about my work?</p>
          <a href={"mailto:" + p.email}>{p.email}</a>
          <p>{p.location}</p>
        </div>
        <form
          className="contact-box"
          data-send=""
          data-email={preview ? p.email : undefined}
          method="post"
          action="/api/messages/contact"
        >
          <label>
            Your name
            <input
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
            />
          </label>
          <label>
            Email address
            <input type="email" name="email" required maxLength={254} />
          </label>
          <label>
            Subject
            <select name="topic">
              <option>Project enquiry</option>
              <option>Collaboration</option>
              <option>General question</option>
            </select>
          </label>
          <label>
            Your message
            <textarea
              rows={4}
              required
              name="message"
              minLength={10}
              maxLength={5000}
            />
          </label>
          <button className="btn primary">
            {preview ? "Open email draft" : "Send message"}
          </button>
          <p role="status">
            {preview ? "This preview opens your email app." : ""}
          </p>
        </form>
      </div>
      <Subscribe preview={preview} />
    </section>
  );
}
export function Ask({ settings, preview }) {
  const enabled = settings.assistant && !preview;
  return (
    <section className="shell inside article">
      <div className="kicker">
        <i />
        Portfolio assistant
      </div>
      <h1>
        Ask about my work<span className="dot">.</span>
      </h1>
      <p>
        {enabled
          ? "Ask a question about projects, experience, or published articles. Answers stream from the configured AI provider."
          : "Search project notes, experience and published articles. This mode uses the portfolio index."}
      </p>
      <form
        className="contact-box"
        data-ask={enabled ? "ai" : preview ? "preview" : "index"}
      >
        <label>
          Your question
          <textarea
            required
            name="question"
            maxLength={650}
            rows={2}
            placeholder="How did you improve Neuro AI’s load time?"
          />
        </label>
        {enabled && settings.siteKey && (
          <div data-challenge={settings.siteKey} />
        )}
        <button className="btn primary">
          {enabled ? "Ask a question" : "Search portfolio"}
        </button>
        <p role="status" />
      </form>
      <div className="answer" aria-live="polite" data-answer="" />
    </section>
  );
}
export function Downloads({ layout = "atlas" }) {
  return (
    <div className="download-box">
      <h3>Download a document</h3>
      <p>
        The résumé focuses on selected outcomes. The CV includes the full
        project and qualification record.
      </p>
      <div className="pair">
        <label>
          Document
          <select data-kind="">
            <option value="resume">Résumé</option>
            <option value="cv">Full CV</option>
          </select>
        </label>
        <label>
          Design
          <select data-layout="" defaultValue={layout}>
            {["atlas", "editorial", "classic"].map((x) => (
              <option key={x} value={x}>
                {x[0].toUpperCase() + x.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <a
        data-pdf=""
        className="btn primary"
        download
        href={"/downloads/resume-" + layout + ".pdf"}
      >
        Download PDF
      </a>
    </div>
  );
}
export function Crumbs({ path }) {
  const parts = path.split("/").filter(Boolean);
  if (!parts.length) return null;
  return (
    <div className="shell crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      {parts.map((v, i) => (
        <React.Fragment key={i}>
          <span>/</span>
          {i === parts.length - 1 ? (
            <span aria-current="page">
              {decodeURIComponent(v).replaceAll("-", " ")}
            </span>
          ) : (
            <a href={"/" + parts.slice(0, i + 1).join("/") + "/"}>{v}</a>
          )}
        </React.Fragment>
      ))}
      <button type="button" data-share="">
        Share page
      </button>
    </div>
  );
}
