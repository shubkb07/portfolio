import { Opening } from "./Opening";
import React from "react";
export function Journey({ d }) {
  const p = d.profile;
  const stack = [
    ...new Set([...p.terminalStack, p.database, p.cache].filter(Boolean)),
  ];
  return (
    <>
      {" "}
      <Opening d={d} />
      <div className="odyssey" id="journey">
        <div className="scene-stage" aria-hidden="true">
          <div className="sculpture">
            <img src="/flux-poster.webp" alt="" width="850" height="850" />
            <canvas />
          </div>
        </div>
        <section
          className="journey-frame"
          data-chapter="approach"
          id="approach"
        >
          <div className="shell">
            <div className="journey-copy">
              <div className="scene-caption">About my work</div>
              <h2>
                From interface
                <br />
                <em>to infrastructure.</em>
              </h2>
              <p>{p.about}</p>
              <a className="chapter-link" href="/about/">
                More about me
              </a>
            </div>
          </div>
        </section>
        <section className="journey-frame" data-chapter="stack" id="stack">
          <div className="shell">
            <div className="journey-copy">
              <div className="scene-caption">Stack explorer</div>
              <h2>
                Inside
                <br />
                <em>the stack.</em>
              </h2>
              <p>Select a layer to reshape the sculpture.</p>
              <div className="scene-layers">
                {stack.map((name, i) => (
                  <button
                    type="button"
                    key={name}
                    data-form={i}
                    aria-pressed={!i}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
export function ProjectGallery({ d }) {
  const projects = d.projects.slice(0, 3);
  return (
    <section className="exhibits" id="selected-work">
      <div className="stack-ribbon" aria-hidden="true">
        <div>
          {[0, 1, 2].map((copy) => (
            <span key={copy}>
              {[...new Set(d.projects.flatMap((p) => p.stack))]
                .slice(0, 10)
                .map((skill) => (
                  <b key={skill}>
                    {skill}
                    <i>✳</i>
                  </b>
                ))}
            </span>
          ))}
        </div>
      </div>
      <div className="shell">
        <div className="gallery-title">
          <div className="scene-caption">Project archive</div>
          <h2>
            {d.pageCopy.selectedTitle}
            <b>.</b>
          </h2>
          <a href="/projects/">All projects</a>
        </div>
        <div className="exhibit-list">
          {projects.map((p, i) => (
            <article className="exhibit" key={p.slug} data-tone={i}>
              <a
                className="exhibit-image"
                href={"/projects/" + p.slug + "/"}
                aria-label={"Explore " + p.title}
              >
                {p.art && (
                  <img
                    src={p.art}
                    alt=""
                    loading="lazy"
                    width="960"
                    height="540"
                  />
                )}
              </a>
              <div className="exhibit-copy">
                <div className="scene-caption">
                  {p.company} / {p.category}
                </div>
                <h3>{p.title}</h3>
                <p>{p.description}</p>
                <div className="tags">
                  {p.stack.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <a href={"/projects/" + p.slug + "/"}>Read case study</a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
