(() => {
  const root = document.querySelector(".current");
  if (!root) return;
  const field = root.querySelector(".field"),
    button = root.querySelector("[data-motion]"),
    reduced = matchMedia("(prefers-reduced-motion:reduce)");
  let paused = reduced.matches,
    visible = true,
    frame,
    draw,
    started = false,
    time = 0,
    last = 0,
    tx = 0,
    ty = 0,
    x = 0,
    y = 0;
  try {
    paused ||= localStorage.getItem("current-motion") === "paused";
  } catch {}
  function canvasField(canvas) {
    const context = canvas.getContext("2d");
    if (!context) return null;
    let gradient;
    return (width, height, clock, mx, my, progress) => {
      const ratio = Math.min(1.25, 1600 / width);
      const w = Math.round(width * ratio),
        h = Math.round(height * ratio);
      if (w !== canvas.width || h !== canvas.height || !gradient) {
        canvas.width = w;
        canvas.height = h;
        gradient = context.createLinearGradient(0, 0, w, 0);
        gradient.addColorStop(0, "#986aff");
        gradient.addColorStop(0.38, "#79ebff");
        gradient.addColorStop(0.7, "#726cff");
        gradient.addColorStop(1, "#df76ff");
      }
      context.clearRect(0, 0, w, h);
      context.strokeStyle = gradient;
      context.globalCompositeOperation = "lighter";
      context.globalAlpha = 0.44;
      context.lineWidth = 1;
      const count = w < 700 ? 52 : 94;
      for (let row = 0; row < count; row++) {
        const depth = row / count;
        context.beginPath();
        for (let i = 0; i <= 128; i++) {
          const u = i / 128;
          const delta = u * 2 - 1 - mx;
          const wave =
            0.22 *
              Math.sin(
                u * 5.8 +
                  depth * 2.55 -
                  0.85 +
                  0.58 * Math.sin(clock * 0.82) +
                  mx * 0.42,
              ) +
            0.115 * Math.sin(u * 10 - depth * 2.2 + clock * 0.56) +
            0.065 * Math.sin(depth * 4 + u * 4) +
            0.08 * (depth - 0.5) +
            0.18 * my * Math.exp(-4 * delta * delta);
          context.lineTo(u * w, h * (0.45 - wave + 0.14 * progress));
        }
        context.stroke();
      }
    };
  }
  function fallback() {
    const canvas = document.createElement("canvas");
    field.querySelector("canvas").replaceWith(canvas);
    draw = canvasField(canvas);
    if (draw) field.dataset.live = "canvas";
    else delete field.dataset.live;
  }
  function render(now) {
    if (paused || !visible || document.hidden) return;
    if (now - last >= 32) {
      time += Math.min((now - last) / 1000, 0.05);
      last = now;
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      const progress = Math.min(scrollY / field.clientHeight, 1);
      field.style.setProperty(
        "--shift",
        x * 23 + Math.sin(time * 0.7) * 14 + "px",
      );
      field.style.setProperty(
        "--drift",
        y * -21 + progress * 32 + Math.cos(time * 0.65) * 12 + "px",
      );
      draw?.(field.clientWidth, field.clientHeight, time, x, y, progress);
    }
    frame = requestAnimationFrame(render);
  }
  async function sync() {
    root.toggleAttribute("data-paused", paused);
    root.toggleAttribute("data-moving", !paused);
    document.documentElement.toggleAttribute("data-still", paused);
    if (!field) return;
    button.hidden = false;
    button.textContent = paused ? "Play motion" : "Pause motion";
    cancelAnimationFrame(frame);
    if (!visible || paused || document.hidden) return;
    frame = requestAnimationFrame(render);
    if (started) return;
    started = true;
    const canvas = field.querySelector("canvas");
    if (
      navigator.connection?.saveData ||
      !canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      })
    ) {
      fallback();
      return;
    }
    try {
      const engine = await import("/current-field.mjs");
      draw = engine.createField(canvas);
      field.dataset.live = "webgl";
      canvas.addEventListener("webglcontextlost", fallback, { once: true });
    } catch {
      fallback();
    }
  }
  button?.addEventListener("click", () => {
    paused = !paused;
    try {
      localStorage.setItem("current-motion", paused ? "paused" : "playing");
    } catch {}
    sync();
  });
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    sync();
  });
  if (field)
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    }).observe(field);
  document.addEventListener("visibilitychange", sync);
  root.addEventListener(
    "pointermove",
    (e) => {
      if (paused || e.pointerType === "touch") return;
      tx = (2 * e.clientX) / innerWidth - 1;
      ty = 1 - (2 * e.clientY) / innerHeight;
      const a =
        e.target.closest(".card")?.querySelector(".art") ||
        e.target.closest(".art");
      if (a) {
        const r = a.getBoundingClientRect();
        a.style.setProperty(
          "--rx",
          ((e.clientX - r.left) / r.width) * 20 - 10 + "deg",
        );
        a.style.setProperty(
          "--ry",
          ((e.clientY - r.top) / r.height) * -18 + 9 + "deg",
        );
      }
    },
    { passive: true },
  );
  root.querySelectorAll(".art").forEach((art) => {
    (art.closest(".card") || art).addEventListener("pointerleave", () => {
      art.style.removeProperty("--rx");
      art.style.removeProperty("--ry");
    });
  });
  const moving = [
    ...root.querySelectorAll(
      ".art,.bio,.job,.stories .entry,.sub-panel,.contact-finale,.inside .entry,.journal-list a,.inside h2,.inside .page-title,.inside .contact-box,.inside .download-box",
    ),
  ];
  const intro = root.querySelector(".intro");
  const hero = root.querySelector(".hero");
  const progressBar = root.querySelector(".reading-progress");
  let scheduled = false;
  function scrollScene() {
    scheduled = false;
    if (paused) return;
    const height = innerHeight;
    const positions = moving.map((el) =>
      (el.closest(".card") || el).getBoundingClientRect(),
    );
    if (intro) {
      const progress = Math.min(1, Math.max(0, scrollY / hero.offsetHeight));
      intro.style.setProperty("--travel", progress);
    }
    progressBar.style.transform =
      "scaleX(" +
      Math.min(
        1,
        scrollY / Math.max(1, document.documentElement.scrollHeight - height),
      ) +
      ")";
    moving.forEach((el, i) => {
      const r = positions[i];
      if (r.bottom < -80 || r.top > height + 80) return;
      const phase = (height - r.top) / (height + r.height);
      el.style.setProperty("--phase", phase.toFixed(4));
      const edge = Math.max(
        0,
        1 - Math.min(height - r.top, r.bottom) / (height * 0.35),
      );
      el.style.setProperty("--edge", Math.min(1, edge).toFixed(3));
    });
  }
  function queueScroll() {
    if (!scheduled && !paused) {
      scheduled = true;
      requestAnimationFrame(scrollScene);
    }
  }
  addEventListener("scroll", queueScroll, { passive: true });
  addEventListener("resize", queueScroll);
  addEventListener("pageshow", () => {
    root.classList.remove("depart");
    queueScroll();
  });
  button?.addEventListener("click", queueScroll);
  root.addEventListener(
    "pointermove",
    (event) => {
      if (paused || event.pointerType === "touch") return;
      root.style.setProperty("--px", event.clientX + "px");
      root.style.setProperty("--py", event.clientY + "px");
      const tile = event.target.closest(
        ".job,.stories .entry,.sub-panel,.bio,.journal-list a,.contact-finale",
      );
      if (!tile) return;
      const rect = tile.getBoundingClientRect();
      tile.style.setProperty("--local-x", event.clientX - rect.left + "px");
      tile.style.setProperty("--local-y", event.clientY - rect.top + "px");
    },
    { passive: true },
  );
  root.addEventListener("click", (event) => {
    const anchor = event.target.closest("a[href]");
    if (
      paused ||
      !anchor ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      anchor.target ||
      anchor.hasAttribute("download") ||
      anchor.origin !== location.origin ||
      anchor.pathname === location.pathname ||
      !anchor.pathname.endsWith("/") ||
      anchor.pathname.startsWith("/admin/")
    )
      return;

    event.preventDefault();
    if (document.querySelector(".page-lift")) return;
    const panel = document.createElement("div");
    panel.className = "page-lift";
    panel.setAttribute("aria-hidden", "true");
    const name = anchor.pathname.split("/").filter(Boolean).pop() || "Home";
    panel.textContent = name.replaceAll("-", " ");
    document.body.append(panel);
    const offset = scrollY;
    const viewport = document.createElement("div");
    viewport.className = "depart";
    const parent = root.parentNode;
    const spacer = document.createElement("div");
    spacer.style.height = root.offsetHeight + "px";
    parent.insertBefore(spacer, root);
    document.body.append(viewport);
    viewport.append(root);
    root.style.marginTop = -offset + "px";
    const restore = () => {
      if (!viewport.isConnected) return;
      root.style.marginTop = "";
      spacer.replaceWith(root);
      viewport.remove();
      panel.remove();
    };
    addEventListener("pageshow", restore, { once: true });
    setTimeout(() => location.assign(anchor.href), 490);
    setTimeout(() => {
      if (viewport.isConnected) restore();
    }, 4500);
  });
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) {
          target.classList.remove("in-frame");
          continue;
        }
        target.classList.add("in-frame");
      }
    },
    { threshold: 0.04 },
  );
  root
    .querySelectorAll(
      ".heading,.card-text,.job,.stories .entry,.sub-panel,.article>p,.article>h2,.inside .entry,.journal-list a,.contact-box,.footlinks,.footer-inner",
    )
    .forEach((el) => reveal.observe(el));
  queueScroll();
  const menu = root.querySelector(".menu");
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  sync();
})();
