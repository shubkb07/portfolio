document.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-menu]");
  if (toggle)
    toggle.setAttribute(
      "aria-expanded",
      String(toggle.closest("header").classList.toggle("open")),
    );
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    for (const button of document.querySelectorAll("[data-filter]"))
      button.setAttribute("aria-pressed", String(button === filter));
    for (const card of document.querySelectorAll("[data-group]"))
      card.hidden =
        filter.dataset.filter !== "All" &&
        card.dataset.group !== filter.dataset.filter;
  }
});
const prefetched = new Set();
document.addEventListener("pointerover", (event) => {
  const link = event.target.closest("a");
  if (
    !link ||
    link.origin !== location.origin ||
    (!/^\/(projects|about|blog|resume|contact|ask)\//.test(link.pathname) &&
      !link.hasAttribute("data-page")) ||
    prefetched.has(link.href) ||
    navigator.connection?.saveData
  )
    return;
  prefetched.add(link.href);
  const hint = document.createElement("link");
  hint.rel = "prefetch";
  hint.href = link.href;
  document.head.append(hint);
});
if ("serviceWorker" in navigator)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("/sw.js").catch(() => {}),
  );
