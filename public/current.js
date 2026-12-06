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
    document.documentElement.toggleAttribute("data-still", paused);
    if (!field) return;
    button.hidden = false;
    button.textContent = paused ? "Play motion" : "Pause motion";
    cancelAnimationFrame(frame);
    if (!visible || paused || document.hidden) return;
    frame = requestAnimationFrame(render);
    if (!started && !navigator.connection?.saveData) {
      started = true;
      try {
        const engine = await import("/current-field.mjs");
        draw = engine.createField(field.querySelector("canvas"));
        field.dataset.live = "";
      } catch {
        /* The poster remains interactive without WebGL. */
      }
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
      const a = e.target.closest(".art");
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
  const moving = [
    ...root.querySelectorAll(
      ".art,.bio,.job,.stories .entry,.sub-panel,.contact-finale,.inside .entry,.journal-list a,.inside h2,.inside .page-title,.inside .contact-box,.inside .download-box",
    ),
  ];
  const progressBar = root.querySelector(".reading-progress");
  let scheduled = false;
  function scrollScene() {
    scheduled = false;
    if (paused) return;
    const height = innerHeight;
    const positions = moving.map((el) => el.getBoundingClientRect());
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
    if ("onpageswap" in window && "onpagereveal" in window) return;
    event.preventDefault();
    root.classList.add("depart");
    setTimeout(() => location.assign(anchor.href), 340);
  });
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
