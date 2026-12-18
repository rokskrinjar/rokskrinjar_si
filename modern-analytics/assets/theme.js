/* Light / dark switch. The <head> of each page already set data-theme before paint. */
(function () {
  "use strict";
  const root = document.documentElement, btn = document.querySelector("[data-theme-btn]");
  if (!btn) return;
  const label = () => { const light = root.dataset.theme === "light"; btn.setAttribute("aria-label", light ? btn.dataset.toDark : btn.dataset.toLight); btn.title = btn.getAttribute("aria-label"); };
  btn.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("ma-theme", root.dataset.theme); } catch (e) {}
    label();
  });
  label();
})();

/* Fit to one screen: elements marked data-fit get the height left between their top and the bottom of the window
   (desktop only). Layout only: sizes, no colours or text. */
(function () {
  "use strict";
  const wide = window.matchMedia("(min-width: 901px)");
  function fit() {
    document.querySelectorAll("[data-fit]").forEach(el => {
      if (!wide.matches || !el.getClientRects().length) { el.style.height = ""; return; }
      const top = el.getBoundingClientRect().top + window.scrollY;
      const min = +(el.dataset.fit || 420);
      el.style.height = Math.max(min, Math.min(1100, window.innerHeight - top - 16)) + "px";
    });
  }
  window.maFit = fit;
  fit();
  window.addEventListener("resize", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
