import { createHash } from "node:crypto";
import PDFDocument from "pdfkit";

// The cache signature changes when either source content or the template changes.
const templateRevision = "2026-12-05.2";
export const documentKinds = ["resume", "cv"];
export const documentLayouts = ["atlas", "editorial", "classic"];

const styles = {
  atlas: {
    accent: "#19584e",
    ink: "#162e2a",
    subtle: "#435d57",
    line: "#bdd0c9",
    head: "Helvetica-Bold",
    body: "Helvetica",
    bold: "Helvetica-Bold",
  },
  editorial: {
    accent: "#843a27",
    ink: "#282423",
    subtle: "#625851",
    line: "#d9c9bf",
    head: "Times-Roman",
    body: "Helvetica",
    bold: "Helvetica-Bold",
  },
  classic: {
    accent: "#292c32",
    ink: "#191b21",
    subtle: "#41464e",
    line: "#b8bbc0",
    head: "Times-Bold",
    body: "Times-Roman",
    bold: "Times-Bold",
  },
};
function checkOptions(kind, layout) {
  if (!documentKinds.includes(kind) || !documentLayouts.includes(layout))
    throw new RangeError("Unknown résumé format");
}
export function documentVersion(d, kind = "resume", layout = "atlas") {
  checkOptions(kind, layout);
  return createHash("sha256")
    .update(
      JSON.stringify([
        templateRevision,
        kind,
        layout,
        d.profile,
        d.experience,
        d.projects.map(
          ({ title, company, category, description, url, stack, body }) => [
            title,
            company,
            category,
            description,
            url,
            stack,
            body,
          ],
        ),
        d.legacy.skills,
        d.legacy.education,
        d.legacy.projects,
        d.legacy.achievements,
        d.legacy.certifications,
      ]),
    )
    .digest("hex");
}
const prettyUrl = (s) =>
  s.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
const upperFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

class Sheet {
  constructor(pdf, d, kind, layout) {
    this.pdf = pdf;
    this.d = d;
    this.kind = kind;
    this.layout = layout;
    this.style = styles[layout];
    this.title = kind === "cv" ? "Curriculum vitae" : "Résumé";
    this.left = layout === "classic" ? 49 : 42;
    this.right = 595.28 - this.left;
    this.bottom = 780;
    this.page = 0;
    this.newPage();
  }
  paint(value, x, y, size, font, color, options = {}) {
    this.pdf
      .font(font)
      .fontSize(size)
      .fillColor(color)
      .text(value, x, y, { lineBreak: false, ...options });
  }
  rule(x1, y1, x2, y2, color, width = 0.7) {
    this.pdf
      .save()
      .lineWidth(width)
      .strokeColor(color)
      .moveTo(x1, y1)
      .lineTo(x2, y2)
      .stroke()
      .restore();
  }
  newPage() {
    const { pdf, style, left, right } = this;
    pdf.addPage();
    this.page++;
    this.contentLeft = this.left;
    this.y = 38;
    if (this.layout === "atlas")
      pdf.rect(0, 0, 9, pdf.page.height).fill(style.accent);
    if (this.page > 1) {
      this.paint(this.d.profile.name, left, 30, 10, style.bold, style.ink);
      this.rule(left, 48, right, 48, style.line);
      this.y = 61;
    }
    this.rule(left, 800, right, 800, style.line);
    this.paint(this.title, left, 810, 9, style.body, style.subtle);
    this.paint(
      String(this.page),
      right - 18,
      810,
      9,
      style.body,
      style.subtle,
      { width: 18, align: "right" },
    );
  }
  keep(height) {
    if (this.y + height > this.bottom) this.newPage();
  }
  // Explicit line metrics keep linked text, page breaks and footer positions
  // consistent across all six renditions, including long editorial updates.
  lines(value, font, size, width) {
    this.pdf.font(font).fontSize(size);
    const result = [];
    for (const part of String(value).split(/\r?\n/)) {
      let line = "";
      for (const word of part.trim().split(/\s+/).filter(Boolean)) {
        const next = line ? line + " " + word : word;
        if (this.pdf.widthOfString(next) <= width) {
          line = next;
          continue;
        }
        if (line) result.push(line);
        line = word;
        if (this.pdf.widthOfString(word) > width) {
          line = "";
          for (const ch of word) {
            if (line && this.pdf.widthOfString(line + ch) > width) {
              result.push(line);
              line = "";
            }
            line += ch;
          }
        }
      }
      result.push(line);
    }
    return result;
  }
  para(text, opts = {}) {
    if (!text) return;
    const {
      size = 10.2,
      font = this.style.body,
      color = this.style.ink,
      x = this.contentLeft ?? this.left,
      width = this.right - x,
      lh = size * 1.32,
      after = 3,
      align = "left",
      link,
    } = opts;
    const lines = this.lines(text, font, size, width);
    this.keep(Math.min(2, lines.length) * lh);
    for (const ln of lines) {
      this.keep(lh);
      const left =
        align === "center"
          ? x +
            (width - this.pdf.font(font).fontSize(size).widthOfString(ln)) / 2
          : x;
      this.paint(ln, left, this.y, size, font, color, link ? { link } : {});
      this.y += lh;
    }
    this.y += after;
  }
  masthead() {
    const { profile: p } = this.d,
      { style, left, right } = this;
    if (this.layout === "atlas") {
      this.para(this.title.toUpperCase(), {
        size: 9,
        font: style.bold,
        color: style.accent,
        after: 7,
      });
      this.para(p.name, { size: 33, font: style.head, lh: 36, after: 2 });
      this.para([p.role, p.location].filter(Boolean).join("  /  "), {
        size: 12,
        color: style.accent,
        after: 5,
      });
    } else if (this.layout === "editorial") {
      this.rule(left, 33, right, 33, style.accent, 2.5);
      this.y = 43;
      this.para(this.title.toUpperCase(), {
        size: 9.2,
        font: style.bold,
        color: style.accent,
        after: 5,
      });
      this.para(p.name, { size: 36, lh: 38, font: style.head, after: 1 });
      this.para([p.role, p.location].filter(Boolean).join("  •  "), {
        size: 11.8,
        color: style.subtle,
        after: 6,
      });
    } else {
      this.para(p.name, {
        size: 30,
        font: style.head,
        align: "center",
        after: 1,
      });
      this.para([p.role, p.location].filter(Boolean).join("  |  "), {
        size: 12,
        align: "center",
        after: 5,
      });
    }
    const items = [
      [p.email, "mailto:" + p.email],
      [prettyUrl(p.github), p.github],
      [prettyUrl(p.linkedin), p.linkedin],
    ];
    const size = 9.3,
      font = style.body;
    const spans = items.map(([value]) =>
      this.pdf.font(font).fontSize(size).widthOfString(value),
    );
    const gap = 12,
      total = spans.reduce((a, b) => a + b, 2 * gap);
    if (total <= right - left) {
      let cursor =
        this.layout === "classic" ? left + (right - left - total) / 2 : left;
      items.forEach(([value, link], i) => {
        this.paint(value, cursor, this.y, size, font, style.accent, { link });
        cursor += spans[i] + gap;
      });
      this.y += 15;
    } else
      for (const [value, link] of items)
        this.para(value, { size, font, link, after: 1, color: style.accent });
    this.y += 3;
  }
  section(name) {
    this.keep(56);
    const { style, left, right } = this;
    this.y += 7;
    if (this.layout === "atlas") {
      if (this.page === 1) {
        const headingLines = this.lines(name, style.bold, 9.8, 93);
        headingLines.forEach((value, i) =>
          this.paint(
            value,
            left,
            this.y + i * 13,
            9.8,
            style.bold,
            style.accent,
          ),
        );
        this.contentLeft = left + 111;
        this.rule(left, this.y - 5, right, this.y - 5, style.line, 0.55);
        this.y += 1;
        return;
      }
      this.contentLeft = left;
      this.pdf.rect(left, this.y + 1, 3, 12).fill(style.accent);
      this.para(name.toUpperCase(), {
        x: left + 10,
        size: 10.6,
        font: style.bold,
        color: style.accent,
        after: 6,
      });
    } else if (this.layout === "editorial") {
      this.rule(left, this.y, right, this.y, style.line);
      this.y += 5;
      this.para(name, {
        size: 17,
        font: style.head,
        color: style.accent,
        lh: 19,
        after: 3,
      });
    } else {
      this.para(name.toUpperCase(), { size: 11.6, font: style.bold, after: 0 });
      this.rule(left, this.y, right, this.y, style.line);
      this.y += 5;
    }
  }
  sub(title, meta, link) {
    this.keep(36);
    const size = this.layout === "classic" ? 11.8 : 11.1;
    this.para(title, { size, font: this.style.bold, link, after: 1 });
    if (meta)
      this.para(meta, { size: 9.4, color: this.style.subtle, after: 3 });
  }
}

function experience(s, d) {
  if (!d.experience.length) return;
  s.section("Experience");
  for (const e of d.experience) {
    s.sub([e.role, e.company].filter(Boolean).join("  |  "), e.period);
    s.para(e.highlights.join(" "), { after: 5 });
  }
}
function skills(s, d) {
  const items = Object.entries(d.legacy.skills).filter(([, v]) => v.length);
  if (!items.length) return;
  s.section("Technical skills");
  items.forEach(([k, v]) =>
    s.para(upperFirst(k) + "  ·  " + v.join(", "), { after: 2 }),
  );
}
function education(s, d) {
  if (!d.legacy.education.length) return;
  s.section("Education");
  for (const e of d.legacy.education)
    s.para(
      [e.title, e.specialization, e.institution].filter(Boolean).join("  ·  "),
      { after: 2 },
    );
}

function summaryProjects(s, d) {
  if (!d.projects.length) return;
  s.section("Selected project impact");
  // Prefer outcomes with measured improvements, plus the leading portfolio
  // project and an independent build. New or reordered projects stay eligible.
  const measured = d.projects.filter((p) =>
    p.body.some((t) => /\d[%–-]|\d\s+seconds/i.test(t)),
  );
  const independent = d.projects.find((p) =>
    /personal|open source/i.test(p.company + " " + p.category),
  );
  const selected = [
    ...new Set(
      [d.projects[0], ...measured, independent, ...d.projects].filter(Boolean),
    ),
  ].slice(0, 4);
  for (const p of selected) {
    const detail =
      p.body.find((t) => /\d[%–-]|\d\s+seconds/i.test(t)) ||
      p.body.find((t) => /delivered|released/i.test(t)) ||
      p.body[0] ||
      p.description;
    s.para(p.title + "  ·  " + detail, { after: 4 });
  }
}
function fullProjects(s, d) {
  if (!d.projects.length) return;
  s.newPage();
  s.section("Project portfolio");
  for (const p of d.projects) {
    s.keep(70);
    s.sub(
      [p.title, p.company].filter(Boolean).join("  |  "),
      null,
      p.url || undefined,
    );
    s.para(p.description, { font: s.style.bold, size: 10, after: 2 });
    s.para(p.body.join(" "), { after: 2 });
    if (p.stack.length)
      s.para(p.stack.join("  /  "), {
        color: s.style.subtle,
        size: 9.2,
        after: 6,
      });
  }
}
function credentials(s, d) {
  if (!(d.legacy.projects.length || d.legacy.certifications.length)) return;
  s.newPage();
  if (d.legacy.projects.length) {
    s.section("Earlier projects");
    for (const p of d.legacy.projects) {
      s.sub(p.title, null, p.url || undefined);
      s.para(p.description, { after: 5 });
    }
  }
  if (d.legacy.certifications.length) {
    s.section("Professional development");
    for (const c of d.legacy.certifications) {
      const meta = [c.issuer, c.date?.slice(0, 4)].filter(Boolean).join(", ");
      s.para(c.title + "  ·  " + meta, {
        size: 10,
        after: 3,
        link: c.url?.startsWith("https://") ? c.url : undefined,
      });
    }
  }
}
export function resumePDF(d, kind = "resume", layout = "atlas") {
  checkOptions(kind, layout);
  const pdf = new PDFDocument({
    size: "A4",
    margin: 0,
    autoFirstPage: false,
    compress: true,
    info: {
      Title:
        d.profile.name +
        " | " +
        (kind === "cv" ? "Curriculum vitae" : "Résumé"),
      Author: d.profile.name,
      Subject: d.profile.role,
      CreationDate: new Date(0),
    },
  });
  return new Promise((resolve, reject) => {
    const chunks = [];
    pdf.on("data", (chunk) => chunks.push(chunk));
    pdf.once("error", reject);
    pdf.once("end", () => resolve(Buffer.concat(chunks)));
    const s = new Sheet(pdf, d, kind, layout);
    s.masthead();
    if (d.profile.about || d.profile.intro) {
      s.section("Profile");
      s.para(kind === "cv" ? d.profile.about : d.profile.intro);
    }
    experience(s, d);
    if (kind === "resume") summaryProjects(s, d);
    skills(s, d);
    education(s, d);
    if (d.legacy.achievements.length) {
      s.section("Open source and achievements");
      d.legacy.achievements.forEach((t) => s.para(t));
    }
    if (kind === "cv") {
      fullProjects(s, d);
      credentials(s, d);
    }
    pdf.end();
  });
}
