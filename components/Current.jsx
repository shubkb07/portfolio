import React from "react";
const links = [
  ["/projects/", "Work"],
  ["/about/", "About"],
  ["/blog/", "Blog"],
  ["/resume/", "Résumé"],
  ["/ask/", "Ask"],
];
export function Navigation({ p, path }) {
  const items = links.map(([url, title]) => (
    <a
      key={url}
      href={url}
      aria-current={path.startsWith(url) ? "page" : undefined}
    >
      {title}
    </a>
  ));
  return (
    <header className="top">
      <a href="/" className="identity" aria-label={p.name + " home"}>
        <i />
        {p.brand}
        <b>{p.domain}</b>
      </a>
      <nav>{items}</nav>
      <a className="contact" href="/contact/">
        Get in touch ↗
      </a>
      <details className="menu">
        <summary>Menu</summary>
        {items}
      </details>
    </header>
  );
}
export function Art({ project, index }) {
  return (
    <div className={"art variant" + (index % 4)} aria-hidden="true">
      {project.art && !project.art.startsWith("/art/") ? (
        <img src={project.art} alt="" />
      ) : (
        <>
          <div className="planes">
            {[0, 1, 2, 3, 4].map((n) => (
              <i key={n} style={{ "--n": n }} />
            ))}
          </div>
          <strong>{project.title}</strong>
        </>
      )}
    </div>
  );
}
export function Opening({ d }) {
  const p = d.profile;
  const outcomes = d.projects
    .flatMap((project) =>
      project.body.flatMap((text) => {
        const times = text.match(
          /(\d+[–-]\d+)\s*seconds\s+to\s+(\d+[–-]\d+)\s*seconds/i,
        );
        const change = text.match(/(\d+[–-]\d+%)/);
        if (times)
          return [
            {
              project,
              value: times[2] + "s",
              caption: "Page load, down from " + times[1] + "s",
            },
          ];
        if (change)
          return [
            {
              project,
              value: change[1],
              caption: "Reported speed improvement",
            },
          ];
        return [];
      }),
    )
    .slice(0, 2);
  return (
    <section className="hero">
      <div className="field" aria-hidden="true">
        <img src="/current-field.webp" alt="" />
        <canvas />
      </div>
      <div className="intro">
        <div className="role">
          {p.role}　·　{p.location}
        </div>
        <h1>{p.name}</h1>
        <p>{p.intro}</p>
        <a className="btn" href="#work">
          Explore my work ↗
        </a>
      </div>
      <div className="results">
        <div>
          {outcomes.map(({ project, value, caption }) => (
            <a key={project.slug} href={"/projects/" + project.slug + "/"}>
              <strong>{value}</strong>
              <span>
                {project.title}
                <small>{caption}</small>
              </span>
            </a>
          ))}
        </div>
        <button type="button" data-motion="" hidden>
          Pause motion
        </button>
      </div>
    </section>
  );
}
