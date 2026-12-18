/* Home page: count up the numbers once they are in view. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const nums = [...document.querySelectorAll("[data-count]")].filter(b => /^\d[\d,]*$/.test(b.textContent.trim()));
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    const b = en.target, end = +b.textContent.replace(/,/g, ""), t0 = performance.now(), dur = 900;
    const step = now => { const p = Math.min(1, (now - t0) / dur); b.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString("en"); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  nums.forEach(b => io.observe(b));
})();
