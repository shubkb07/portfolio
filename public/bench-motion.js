(() => {
  const root = document.querySelector(".bench");
  if (!root) return;
  const pref = matchMedia("(prefers-reduced-motion: reduce)");
  const machine = root.querySelector(".machine"),
    stage = machine?.querySelector(".machine-stage"),
    obj = machine?.querySelector(".machine-object");
  const disks = [...root.querySelectorAll("[data-disk]")],
    link = root.querySelector("[data-active-case]"),
    toggle = root.querySelector(".journey-motion"),
    line = root.querySelector(".reading-progress");
  let paused = pref.matches,
    visible = false,
    render = null,
    attempted = false,
    id = 0,
    last = 0,
    time = 0,
    px = 0,
    py = 0,
    x = 0,
    y = 0,
    disk = 0;
  try {
    paused ||= localStorage.getItem("bench-motion") === "paused";
  } catch {}
  function schedule() {
    if (!id && !document.hidden) id = requestAnimationFrame(frame);
  }
  function settings() {
    document.documentElement.dataset.motion = paused ? "paused" : "playing";
    toggle.hidden = false;
    toggle.textContent = paused ? "Play motion" : "Pause motion";
    schedule();
  }
  toggle.addEventListener("click", () => {
    paused = !paused;
    try {
      localStorage.setItem("bench-motion", paused ? "paused" : "playing");
    } catch {}
    settings();
  });
  pref.addEventListener("change", () => {
    paused = pref.matches;
    settings();
  });
  async function load() {
    attempted = true;
    try {
      const mod = await import("/machine-engine.mjs");
      render = await mod.loadMachine(machine.querySelector("canvas"));
      schedule();
    } catch {
      render = null;
    }
  }
  function frame(now) {
    id = 0;
    if (!visible || document.hidden) {
      last = 0;
      return;
    }
    if (!paused && last && now - last < 32) {
      schedule();
      return;
    }
    if (!paused) {
      time += last ? Math.min(0.08, (now - last) / 1000) : 0;
      x += (px - x) * 0.12;
      y += (py - y) * 0.12;
    }
    last = now;
    if (!paused && !attempted) void load();
    if (render) {
      render(
        stage.clientWidth,
        stage.clientHeight,
        x,
        y,
        time,
        disks[disk]?.dataset.title || "Portfolio",
        disks[disk]?.dataset.company || "",
      );
      machine.dataset.live = "";
      obj.style.transform = "";
    } else {
      obj.style.transform = paused
        ? "none"
        : "perspective(900px) rotateY(" +
          (x * 13 + Math.sin(time * 0.55) * 3) +
          "deg) rotateX(" +
          -y * 7 +
          "deg) translateY(" +
          Math.sin(time * 0.7) * 3 +
          "px)";
    }
    if (!paused) schedule();
  }
  function scroll() {
    const total = document.documentElement.scrollHeight - innerHeight;
    line.style.transform =
      "scaleX(" + Math.min(1, Math.max(0, scrollY / Math.max(1, total))) + ")";
    if (stage) {
      const box = stage.getBoundingClientRect();
      visible = box.bottom > 0 && box.top < innerHeight;
      if (visible) {
        py = Math.max(
          -1,
          Math.min(1, (box.top - innerHeight * 0.2) / innerHeight),
        );
        schedule();
      }
    }
  }
  for (const [i, b] of disks.entries())
    b.addEventListener("click", () => {
      disk = i;
      machine.querySelector("[data-crt-title]").textContent = b.dataset.title;
      machine.querySelector("[data-crt-company]").textContent =
        b.dataset.company;
      disks.forEach((v, j) => v.setAttribute("aria-pressed", String(i === j)));
      link.href = b.dataset.path;
      link.textContent = "Open " + b.dataset.title + " case study";
      if (!paused && !render)
        obj.animate?.(
          [{ transform: "scale(.96)" }, { transform: "scale(1)" }],
          { duration: 350 },
        );
      schedule();
    });
  stage?.addEventListener(
    "pointermove",
    (event) => {
      if (paused) return;
      const r = stage.getBoundingClientRect();
      px = ((event.clientX - r.left) / r.width) * 2 - 1;
      py = ((event.clientY - r.top) / r.height) * 2 - 1;
      schedule();
    },
    { passive: true },
  );
  stage?.addEventListener("pointerleave", () => {
    px = py = 0;
    schedule();
  });
  machine?.querySelector("canvas").addEventListener("webglcontextlost", () => {
    render = null;
    delete machine.dataset.live;
    schedule();
  });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            if (!paused)
              e.target.animate?.(
                [
                  { opacity: 0.2, translate: "0 32px" },
                  { opacity: 1, translate: "0 0" },
                ],
                { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)" },
              );
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.06 },
    );
    root
      .querySelectorAll(
        ".feature,.section-head,.profile-grid,.district h2,.tool-group,.entry,.sub-panel,.inside h1,.card",
      )
      .forEach((v) => io.observe(v));
  }
  const menu = root.querySelector(".mobile-index");
  document.addEventListener("click", (e) => {
    if (menu?.open && !menu.contains(e.target)) menu.open = false;
  });
  menu?.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  addEventListener("scroll", scroll, { passive: true });
  addEventListener("resize", scroll);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    scroll();
  });
  settings();
  scroll();
})();
