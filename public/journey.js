(() => {
  const root = document.querySelector(".cinematic");
  if (!root) return;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = root.querySelector(".sculpture");
  const odyssey = root.querySelector(".odyssey");
  const poster = stage?.querySelector("img");
  const canvas = stage?.querySelector("canvas");
  const motion = root.querySelector(".journey-motion");
  const progressLine = root.querySelector(".reading-progress");
  const frames = [...root.querySelectorAll(".journey-frame")];
  const exhibits = [...root.querySelectorAll(".exhibit")];
  const layers = [...root.querySelectorAll("[data-form]")];
  const activeAnimations = new Set();
  let paused = media.matches,
    form = 0,
    currentIndex = -1,
    draw,
    loading = false,
    failed = false;
  let frame = 0,
    last = 0,
    elapsed = 0,
    targetX = 0,
    targetY = 0,
    x = 0,
    y = 0;
  let sceneVisible = false,
    progress = 0,
    width = 1,
    height = 1,
    dirty = true;
  try {
    paused ||= localStorage.getItem("journey-motion") === "paused";
  } catch {}
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function invalidate() {
    dirty = true;
    schedule();
  }
  function playEntry(el, delay = 0) {
    if (paused || !el.animate) return;
    const animation = el.animate(
      [
        { opacity: 0.15, translate: "0 38px" },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration: 730,
        delay,
        easing: "cubic-bezier(.2,.75,.18,1)",
        fill: "backwards",
      },
    );
    activeAnimations.add(animation);
    animation.onfinish = () => activeAnimations.delete(animation);
  }
  function syncMotion() {
    document.documentElement.dataset.motion = paused ? "paused" : "playing";
    motion.hidden = false;
    motion.textContent = paused ? "Play motion" : "Pause motion";
    if (paused) {
      for (const animation of activeAnimations) animation.cancel();
      activeAnimations.clear();
    }
    last = 0;
    invalidate();
  }
  motion.addEventListener("click", () => {
    paused = !paused;
    try {
      localStorage.setItem("journey-motion", paused ? "paused" : "playing");
    } catch {}
    syncMotion();
  });
  media.addEventListener("change", () => {
    paused = media.matches;
    syncMotion();
  });
  layers.forEach((button, i) =>
    button.addEventListener("click", () => {
      form = i % 4;
      layers.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      invalidate();
    }),
  );
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          playEntry(el);
          obs.unobserve(el);
        }),
      { threshold: 0.08 },
    );
    root
      .querySelectorAll(
        ".journey-copy,.gallery-title,.exhibit-copy,.district h2,.case-menu,.tool-group,.lower .entry,.sub-panel,.inside .entry,.inside .card,.inside h1,.article h2",
      )
      .forEach((el) => obs.observe(el));
  }
  for (const art of root.querySelectorAll(".exhibit-image, .card .cover")) {
    art.addEventListener(
      "pointermove",
      (event) => {
        if (paused || event.pointerType !== "mouse") return;
        const box = art.getBoundingClientRect();
        art.style.setProperty("--pointer-x", event.clientX - box.left + "px");
        art.style.setProperty("--pointer-y", event.clientY - box.top + "px");
        art.dataset.pointing = "true";
      },
      { passive: true },
    );
    art.addEventListener("pointerleave", () => delete art.dataset.pointing);
  }
  root.addEventListener(
    "pointermove",
    (e) => {
      if (paused || e.pointerType === "touch") return;
      targetX = (e.clientX / innerWidth - 0.5) * 2;
      targetY = (e.clientY / innerHeight - 0.5) * 2;
      schedule();
    },
    { passive: true },
  );
  root.addEventListener("pointerleave", () => {
    targetX = targetY = 0;
    schedule();
  });
  async function enableRenderer() {
    if (loading || failed || draw || paused) return;
    loading = true;
    try {
      const engine = await import("/sculpture-engine.mjs");
      draw = engine.start(canvas);
      invalidate();
    } catch {
      failed = true;
    } finally {
      loading = false;
    }
  }
  canvas?.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    draw = null;
    failed = true;
    delete stage.dataset.live;
    invalidate();
  });
  const ribbon = root.querySelector(".stack-ribbon > div");
  const chapterLinks = [...root.querySelectorAll(".chapter-bar a")].map(
    (link) => [link, document.getElementById(link.hash.slice(1))],
  );
  let touchStart = null,
    twist = 0;
  odyssey?.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "touch" && !e.target.closest("button,a"))
        touchStart = { x: e.clientX, twist };
    },
    { passive: true },
  );
  odyssey?.addEventListener(
    "pointermove",
    (e) => {
      if (!touchStart || e.pointerType !== "touch" || paused) return;
      twist = touchStart.twist + ((e.clientX - touchStart.x) / innerWidth) * 4;
      schedule();
    },
    { passive: true },
  );
  const release = () => {
    touchStart = null;
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  function measure() {
    if (ribbon)
      ribbon.style.transform = paused
        ? "none"
        : "translateX(" +
          -Math.max(0, innerHeight - ribbon.getBoundingClientRect().top) *
            0.24 +
          "px)";
    let current = null;
    for (const [link, target] of chapterLinks) {
      if (target && target.getBoundingClientRect().top < innerHeight * 0.55)
        current = link;
    }
    for (const [link] of chapterLinks) {
      if (link === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }

    const vh = innerHeight;
    progressLine.style.transform =
      "scaleX(" +
      Math.min(
        1,
        scrollY / Math.max(1, document.documentElement.scrollHeight - vh),
      ) +
      ")";
    if (stage) {
      const rect = odyssey.getBoundingClientRect();
      sceneVisible = rect.bottom > 0 && rect.top < vh;
      width = stage.clientWidth;
      height = stage.clientHeight;
      progress = Math.max(
        0,
        Math.min(2, (-rect.top / Math.max(1, rect.height - vh)) * 2),
      );
      const index = progress < 0.55 ? 0 : progress < 1.55 ? 1 : form;
      if (index !== currentIndex) {
        currentIndex = index;
        poster.src = index ? "/flux-" + index + ".webp" : "/flux-poster.webp";
      }
      for (const el of frames) {
        const pos = el.getBoundingClientRect().top / vh;
        el.querySelector(".journey-copy").style.transform = paused
          ? ""
          : "translateY(" +
            Math.round(Math.max(-1, Math.min(1, pos)) * -35) +
            "px)";
      }
    }
    for (const el of exhibits) {
      const pos = el.getBoundingClientRect().top / vh;
      const img = el.querySelector("img");
      if (img)
        img.style.transform = paused
          ? "none"
          : "scale(1.14) translateY(" +
            Math.max(-4, Math.min(4, (pos - 0.35) * 9)) +
            "%)";
    }
  }
  function paint(now) {
    frame = 0;
    if (dirty) {
      measure();
      dirty = false;
    }
    if (!stage || !sceneVisible || document.hidden) {
      last = 0;
      return;
    }
    if (!paused && last && now - last < 30) {
      schedule();
      return;
    }
    if (!paused) {
      elapsed += last ? Math.min(0.08, (now - last) / 1000) : 0;
      x += (targetX - x) * 0.12;
      y += (targetY - y) * 0.12;
      void enableRenderer();
    }
    last = now;
    if (draw) {
      draw({
        width,
        height,
        t: elapsed,
        progress: paused ? 0 : progress,
        x: paused ? 0 : x + twist,
        y: paused ? 0 : y,
        index: currentIndex,
        gentle: paused,
      });
      stage.dataset.live = "true";
    } else {
      poster.style.transform = paused
        ? "none"
        : "perspective(800px) rotateY(" +
          ((x + twist) * 15 + Math.sin(elapsed * 0.4) * 8) +
          "deg) rotateZ(" +
          (progress * 28 + Math.sin(elapsed * 0.55) * 4) +
          "deg) translate(" +
          x * 8 +
          "px," +
          y * 7 +
          "px)";
    }
    if (!paused) schedule();
  }
  addEventListener("scroll", invalidate, { passive: true });
  addEventListener("resize", invalidate, { passive: true });
  document.addEventListener("visibilitychange", () => {
    last = 0;
    invalidate();
  });
  if ("ResizeObserver" in window) new ResizeObserver(invalidate).observe(root);
  syncMotion();
})();
(() => {
  const buttons = [...document.querySelectorAll("[data-preview]")];
  const prints = [...document.querySelectorAll("[data-print]")];
  function select(index) {
    buttons.forEach((button, i) =>
      button.setAttribute("aria-pressed", String(i === index)),
    );
    prints.forEach((print, i) => {
      print.hidden = i !== index;
    });
  }
  buttons.forEach((button, i) => {
    button.addEventListener("click", () => select(i));
    button.addEventListener("focus", () => select(i));
    button.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") select(i);
    });
  });
  const menu = document.querySelector(".folio-menu");
  if (!menu) return;
  document.addEventListener("click", (e) => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
})();
