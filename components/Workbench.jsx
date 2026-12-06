import React from "react";
const pages = [
  ["/projects/", "Work"],
  ["/about/", "Profile"],
  ["/blog/", "Journal"],
  ["/contact/", "Contact"],
  ["/ask/", "Ask"],
];
export function StudioHeader({ profile, path }) {
  return (
    <header className="bench-header">
      <div className="bench-wrap mast">
        <a className="signature" href="/">
          <i aria-hidden="true">
            <b />
            <b />
            <b />
          </i>
          {profile.name}
        </a>
        <nav aria-label="Main navigation">
          {pages.map(([href, title]) => (
            <a
              href={href}
              key={href}
              aria-current={path.startsWith(href) ? "page" : undefined}
            >
              {title}
            </a>
          ))}
        </nav>
        <a className="resume-key" href="/resume/">
          Résumé
        </a>
        <details className="mobile-index">
          <summary>Menu</summary>
          <div>
            {pages.map(([href, title]) => (
              <a href={href} key={href}>
                {title}
              </a>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
export function Workbench({ d }) {
  const p = d.profile,
    projects = d.projects.slice(0, 3),
    role = p.role.trim().split(/\s+/),
    last = role.pop();
  return (
    <>
      <section className="bench-hero" id="intro">
        <div className="bench-wrap cockpit">
          <div className="pilot">
            <div className="spec-label">
              <i />
              {p.location}
            </div>
            <h1>
              <span>{role.join(" ")}</span>
              <em>{last}.</em>
            </h1>
            <p>{p.intro}</p>
            <div className="bench-actions">
              <a className="hotkey" href="#selected-work">
                Explore projects
              </a>
              <a href="/about/">Meet {p.name.split(" ")[0]}</a>
            </div>
          </div>
          <div className="machine" data-machine="">
            <div className="machine-stage">
              <div className="machine-halo" />
              <div className="machine-object">
                <img
                  width="950"
                  height="800"
                  alt="An interactive vintage workstation with an amber power key and green phosphor display"
                  src="/workstation/terminal.webp"
                />
                <svg
                  className="crt-fallback"
                  viewBox="0 0 950 800"
                  aria-hidden="true"
                >
                  <g transform="matrix(.515 .105 0 .578 263 172.6)">
                    <rect width="640" height="420" rx="16" fill="#14241c" />
                    <g fill="#a1e9ad" fontFamily="monospace">
                      <text x="34" y="80" fontSize="25">
                        &gt; PROJECT LOADED
                      </text>
                      <text x="34" y="200" fontSize="57" data-crt-title="">
                        {projects[0]?.title || "Portfolio"}
                      </text>
                      <text x="34" y="261" fontSize="25" data-crt-company="">
                        {projects[0]?.company}
                      </text>
                      <rect x="34" y="320" width="20" height="5" />
                    </g>
                  </g>
                </svg>
                <canvas aria-hidden="true" />
              </div>
            </div>
            {projects.length > 0 && (
              <div className="deck">
                <span className="deck-label">Load project</span>
                <div role="group" aria-label="Load project on workstation">
                  {projects.map((work, i) => (
                    <button
                      type="button"
                      key={work.slug}
                      data-disk={i}
                      data-title={work.title}
                      data-company={work.company}
                      data-path={"/projects/" + work.slug + "/"}
                      aria-pressed={!i}
                    >
                      {work.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {projects.length > 0 && (
              <a
                className="active-case"
                data-active-case=""
                href={"/projects/" + projects[0].slug + "/"}
              >
                Open {projects[0].title} case study
              </a>
            )}
          </div>
        </div>
      </section>
      <section id="selected-work" className="bench-wrap bench-work">
        <div className="section-head">
          <div>
            <div className="spec-label">Project collection</div>
            <h2>
              {d.pageCopy.selectedTitle}
              <em>.</em>
            </h2>
          </div>
          <a href="/projects/">Full archive</a>
        </div>
        <div className="showcase">
          {projects.map((work) => (
            <article className="feature" key={work.slug}>
              <a
                className="work-art"
                href={"/projects/" + work.slug + "/"}
                aria-label={"Read " + work.title + " case study"}
              >
                {work.art && (
                  <img
                    src={work.art}
                    alt=""
                    width="960"
                    height="600"
                    loading="lazy"
                  />
                )}
              </a>
              <div className="work-info">
                <div className="spec-label">
                  {work.company} / {work.category}
                </div>
                <h3>
                  <a href={"/projects/" + work.slug + "/"}>{work.title}</a>
                </h3>
                <p>{work.description}</p>
                <div className="tools-line">{work.stack.join(" · ")}</div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="profile-band">
        <div className="bench-wrap profile-grid">
          <div>
            <div className="spec-label">Profile</div>
            <h2>
              Behind
              <br />
              <em>the work.</em>
            </h2>
          </div>
          <div>
            <p>{p.about}</p>
            <a href="/resume/">Read my résumé</a>
          </div>
        </div>
      </section>
    </>
  );
}
