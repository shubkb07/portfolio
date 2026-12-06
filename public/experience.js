const reduced = matchMedia("(prefers-reduced-motion:reduce)"),
  design = document.querySelector(".design"),
  theme = document.querySelector("[data-theme-select]");
if (theme) {
  try {
    const v = localStorage.getItem("portfolio-design");
    if (["Carbon", "Paper", "Midnight"].includes(v)) {
      theme.value = v;
      design.dataset.theme = v;
    }
  } catch {}
  theme.addEventListener("change", () => {
    design.dataset.theme = theme.value;
    try {
      localStorage.setItem("portfolio-design", theme.value);
    } catch {}
  });
}
function announce(node, value) {
  node.textContent = value;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("a,button,summary");
  if (!b) return;
  if (b.dataset.layer) {
    const a = b.closest(".atlas");
    announce(a.querySelector("output"), b.dataset.layer);
    for (const v of a.querySelectorAll("[data-layer]"))
      v.setAttribute("aria-pressed", String(v === b));
  }
  if (b.dataset.case) {
    for (const v of document.querySelectorAll("[data-case]"))
      v.setAttribute("aria-pressed", String(v === b));
    for (const v of document.querySelectorAll("[data-study]"))
      v.hidden = v.dataset.study !== b.dataset.case;
  }
  if (b.hasAttribute("data-share")) {
    try {
      if (navigator.share)
        await navigator.share({ title: document.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        announce(b, "Link copied");
      }
    } catch (error) {
      if (error.name !== "AbortError")
        window.prompt("Copy this link", location.href);
    }
  }
  if (
    !reduced.matches &&
    !design?.hasAttribute("data-paused") &&
    e.detail &&
    e.clientX
  ) {
    const w = document.createElement("span");
    w.className = "wave";
    w.style.left = e.clientX + "px";
    w.style.top = e.clientY + "px";
    document.body.append(w);
    setTimeout(() => w.remove(), 380);
  }
});
const atlas = document.querySelector(".atlas-map");
if (atlas) {
  atlas.addEventListener("pointermove", (e) => {
    if (reduced.matches || e.pointerType !== "mouse") return;
    const r = atlas.getBoundingClientRect();
    atlas.style.setProperty(
      "--dx",
      ((e.clientX - r.left) / r.width - 0.5) * 10 + "px",
    );
    atlas.style.setProperty(
      "--dy",
      ((e.clientY - r.top) / r.height - 0.5) * 8 + "px",
    );
  });
  atlas.addEventListener("pointerleave", () => {
    atlas.style.removeProperty("--dx");
    atlas.style.removeProperty("--dy");
  });
}
if (!reduced.matches && "IntersectionObserver" in window) {
  const obs = new IntersectionObserver((entries) => {
    for (const en of entries)
      if (en.isIntersecting) {
        en.target.classList.add("revealed");
        obs.unobserve(en.target);
      }
  });
  document
    .querySelectorAll(".district,.sub-panel,.lower")
    .forEach((el) => obs.observe(el));
}
const docBox = document.querySelector(".download-box");
if (docBox)
  docBox.addEventListener("change", () => {
    docBox.querySelector("[data-pdf]").href =
      "/downloads/" +
      docBox.querySelector("[data-kind]").value +
      "-" +
      docBox.querySelector("[data-layout]").value +
      ".pdf";
  });
if (!document.querySelector(".current") && document.querySelector(".article")) {
  const bar = document.createElement("div");
  bar.className = "reading-progress";
  document.body.append(bar);
  const read = () =>
    (bar.style.transform =
      "scaleX(" +
      Math.min(
        1,
        scrollY /
          Math.max(1, document.documentElement.scrollHeight - innerHeight),
      ) +
      ")");
  read();
  addEventListener("scroll", read, { passive: true });
}
const widget = document.querySelector("[data-challenge]");
let widgetId;
if (widget) {
  const sc = document.createElement("script");
  sc.src =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  sc.onload = () => {
    widgetId = window.turnstile.render(widget, {
      sitekey: widget.dataset.challenge,
      action: "portfolio_ai",
    });
  };
  document.head.append(sc);
}
function sourceLink(container, path, title) {
  if (!/^\/(projects|blog|resume|about)\//.test(path)) return;
  const a = document.createElement("a");
  a.href = path;
  a.textContent = title || path;
  container.append(a);
}
async function ask(form, fields, status) {
  const box = document.querySelector("[data-answer]");
  box.replaceChildren();
  if (form.dataset.ask === "ai") {
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: fields.question,
        token:
          widgetId !== undefined ? window.turnstile.getResponse(widgetId) : "",
      }),
    });
    if (!response.ok)
      throw Error((await response.json()).error || "Assistant unavailable.");
    const node = document.createElement("p");
    box.append(node);
    const reader = response.body.getReader(),
      decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let i;
      while ((i = buffer.indexOf("\n")) >= 0) {
        const part = JSON.parse(buffer.slice(0, i));
        buffer = buffer.slice(i + 1);
        if (part.text) node.append(document.createTextNode(part.text));
        if (part.error) throw Error(part.error);
        for (const p of part.sources || []) sourceLink(box, p);
      }
    }
  } else {
    let docs;
    if (form.dataset.ask === "preview") {
      const r = await fetch("/knowledge.json");
      if (!r.ok) throw Error("Index unavailable.");
      const terms = fields.question
        .toLowerCase()
        .split(/\W+/)
        .filter((x) => x.length > 2);
      docs = (await r.json())
        .map((x) => ({
          ...x,
          n: terms.reduce(
            (n, t) =>
              n +
              (x.title.toLowerCase().includes(t) ? 4 : 0) +
              (x.text.toLowerCase().includes(t) ? 1 : 0),
            0,
          ),
        }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 4);
    } else {
      const r = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: "search_portfolio",
            arguments: { query: fields.question },
          },
        }),
      });
      if (!r.ok) throw Error("Search unavailable.");
      docs = JSON.parse((await r.json()).result.content[0].text);
    }
    for (const d of docs) {
      sourceLink(box, d.path, d.title);
      const p = document.createElement("p");
      announce(p, d.text.slice(0, 380));
      box.append(p);
    }
  }
  announce(status, "");
}
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (!f.matches("[data-send],[data-ask]")) return;
  e.preventDefault();
  const fields = Object.fromEntries(new FormData(f)),
    btn = f.querySelector("button"),
    status = f.querySelector("[role=status]");
  if (f.dataset.email) {
    location.href =
      "mailto:" +
      f.dataset.email +
      "?subject=" +
      encodeURIComponent(fields.topic) +
      "&body=" +
      encodeURIComponent(
        fields.message + "\n\n" + fields.name + "\n" + fields.email,
      );
    announce(status, "Continue in your email app to send.");
    return;
  }
  btn.disabled = true;
  announce(status, "Working…");
  try {
    if (f.hasAttribute("data-ask")) await ask(f, fields, status);
    else {
      const r = await fetch(f.action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(fields),
      });
      const payload = await r.json();
      announce(status, payload.message || "Please try again.");
      if (r.ok) f.reset();
    }
  } catch (error) {
    announce(status, error.message || "Could not reach the server.");
  } finally {
    btn.disabled = false;
    if (widgetId !== undefined) window.turnstile.reset(widgetId);
  }
});
