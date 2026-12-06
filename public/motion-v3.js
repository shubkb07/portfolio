// Draw the stack as a topographic mesh. Each layer has its own height field.
(() => {
  const atlas = document.querySelector(".atlas");
  if (!atlas) return;
  const map = atlas.querySelector(".atlas-map");
  const canvas = map.querySelector("canvas");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  const toggle = map.querySelector(".motion-toggle");
  const layers = [...atlas.querySelectorAll("[data-layer]")];
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = preference.matches;
  try {
    paused ||= localStorage.getItem("terrain-motion") === "paused";
  } catch {}
  let active = 0,
    frame = 0,
    last = 0,
    time = 0,
    visible = true;
  const hues = [24, 194, 272, 145];
  const columns = 33,
    rows = 22;
  const vertices = Array.from({ length: rows }, (_, j) =>
    Array.from({ length: columns }, (_, i) => {
      const u = (i / (columns - 1)) * 2 - 1,
        v = (j / (rows - 1)) * 2 - 1;
      return {
        u,
        v,
        envelope: Math.exp(-1.45 * (u * u + v * v)),
        x: 440 + u * 254 + v * 142,
        base: 270 + v * 76 - u * 44,
        y: 0,
      };
    }),
  );
  function height(p) {
    const { u, v, envelope } = p;
    const phase = time * 1.5;
    const radius = Math.hypot(u, v);
    const wave = [
      () => Math.sin(u * 5 + phase) * Math.cos(v * 3 - phase * 0.6),
      () => Math.sin(u * 8 + v * 4 - phase * 1.45),
      () => Math.cos(radius * 13 - phase),
      () => Math.sin(u * 8 + phase) * Math.cos(v * 8 - phase),
    ][active]();
    return envelope * (83 + wave * 65);
  }
  function draw(blend = 1) {
    ctx.clearRect(0, 0, 880, 440);
    const hue = hues[active];
    for (const row of vertices)
      for (const p of row) p.y += (p.base - height(p) - p.y) * blend;
    function stroke(points, light, width) {
      ctx.beginPath();
      points.forEach((p, i) =>
        i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y),
      );
      ctx.lineWidth = width;
      ctx.strokeStyle = "hsl(" + hue + " 87% " + light + "%)";
      ctx.stroke();
    }
    for (let i = 0; i < columns; i++)
      stroke(
        vertices.map((row) => row[i]),
        39,
        1.6,
      );
    vertices.forEach((row, j) =>
      stroke(row, j % 4 === 0 ? 76 : 53, j % 4 === 0 ? 2.8 : 1.6),
    );
    const tracer = vertices[11][Math.floor((time * 5) % columns)];
    ctx.beginPath();
    ctx.arc(tracer.x, tracer.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }
  function tick(now) {
    if (!last || now - last >= 32) {
      time += last ? Math.min(now - last, 80) / 1000 : 0;
      last = now;
      draw(0.22);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    toggle.textContent = paused ? "Play animation" : "Pause animation";
    if (!paused && visible && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  draw();
  map.dataset.live = "true";
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    paused = !paused;
    try {
      localStorage.setItem("terrain-motion", paused ? "paused" : "playing");
    } catch {}
    sync();
  });
  preference.addEventListener("change", () => {
    paused = preference.matches;
    sync();
  });
  layers.forEach((button, index) =>
    button.addEventListener("click", () => {
      active = index;
      if (paused) draw();
    }),
  );
  if ("IntersectionObserver" in window)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(map);
  document.addEventListener("visibilitychange", sync);
  sync();
})();
