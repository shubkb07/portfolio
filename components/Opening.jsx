import React from "react";
export function Masthead({ p }) {
  const pages = [
    ["/projects/", "Projects"],
    ["/about/", "About"],
    ["/blog/", "Writing"],
    ["/contact/", "Contact"],
    ["/resume/", "Résumé"],
    ["/ask/", "Ask about my work"],
  ];
  return (
    <header className="folio-mast">
      <div className="folio-mast-inner">
        <a className="folio-sign" href="/" aria-label={p.name + " home"}>
          {p.brand}
          <span>{p.domain}</span>
        </a>
        <nav className="folio-nav" aria-label="Main navigation">
          <a href="#selected-work">Work</a>
          {pages.slice(1, 4).map(([url, label]) => (
            <a key={url} href={url}>
              {label}
            </a>
          ))}
        </nav>
        <details className="folio-menu">
          <summary>Menu</summary>
          <nav aria-label="All portfolio pages">
            {pages.map(([url, label]) => (
              <a key={url} href={url}>
                {label}
              </a>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
export function Opening({ d }) {
  const p = d.profile,
    works = d.projects.slice(0, 3),
    words = p.name.trim().split(/\s+/);
  return (
    <section className="folio-opening" id="intro" aria-labelledby="folio-name">
      <div className="folio-spread">
        <div className="folio-byline">
          <span>{p.role}</span>
          <span>{p.location}</span>
        </div>
        <div className="folio-layout">
          <div className="folio-lead">
            <h1 id="folio-name">
              <span>{words[0]}</span> <span>{words.slice(1).join(" ")}</span>
            </h1>
            <p>{p.intro}</p>
            <div className="folio-actions">
              <a href="#selected-work">Explore work</a>
              <a href="/resume/">View résumé</a>
            </div>
          </div>
          {works.length > 0 && (
            <div className="folio-edition" aria-label="Featured projects">
              {works.map((work, i) => (
                <a
                  className="folio-print"
                  key={work.slug}
                  data-print={i}
                  hidden={i !== 0}
                  href={"/projects/" + work.slug + "/"}
                >
                  {work.art && (
                    <img
                      src={work.art}
                      width="960"
                      height="540"
                      loading={i ? "lazy" : "eager"}
                      alt=""
                    />
                  )}
                  <span className="print-credit">
                    {work.company} / {work.category}
                  </span>
                  <span className="print-title">{work.title}</span>
                </a>
              ))}
              <div
                className="folio-selectors"
                role="group"
                aria-label="Choose a featured project"
              >
                {works.map((work, i) => (
                  <button
                    key={work.slug}
                    data-preview={i}
                    type="button"
                    aria-pressed={i === 0}
                  >
                    {work.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="folio-baseline">
          <a href="#approach">Scroll to explore</a>
          <span>
            {p.brand}
            {p.domain}
          </span>
        </div>
      </div>
    </section>
  );
}
