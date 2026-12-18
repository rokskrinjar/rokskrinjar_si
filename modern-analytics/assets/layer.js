/* Layer page: Overview / Compare tabs (Overview opens first), a sortable option list and one profile at a time beside it.
   Without JavaScript every part stays visible, one after the other. */
(function () {
  "use strict";
  const tabs = [...document.querySelectorAll("[data-lp]")];
  const panes = [...document.querySelectorAll("[data-pane]")];
  const rows = [...document.querySelectorAll("tr[data-v]")];
  const profiles = [...document.querySelectorAll(".lp-detail .vendor")];
  const detail = document.querySelector(".lp-detail");
  const narrow = window.matchMedia("(max-width: 900px)");
  const setHash = h => { try { history.replaceState(null, "", "#" + h); } catch (e) { /* local files */ } };
  let current = rows[0] && rows[0].dataset.v;

  function showPane(id) {
    panes.forEach(p => p.classList.toggle("on", p.dataset.pane === id));
    tabs.forEach(b => b.setAttribute("aria-selected", b.dataset.lp === id ? "true" : "false"));
    if (window.maFit) window.maFit();
  }
  function select(id, scroll) {
    if (!profiles.some(p => p.id === id)) return;
    current = id;
    profiles.forEach(p => p.classList.toggle("on", p.id === id));
    rows.forEach(r => r.classList.toggle("on", r.dataset.v === id));
    detail.scrollTop = 0;
    if (scroll && narrow.matches) detail.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (profiles.some(p => p.id === h)) { showPane("options"); select(h); }
    else if (h === "options") { showPane("options"); select(current); }
    else showPane("overview"); // the overview opens first
  }

  tabs.forEach(b => b.addEventListener("click", () => { showPane(b.dataset.lp); if (b.dataset.lp === "options") select(current); setHash(b.dataset.lp === "options" ? current : b.dataset.lp); }));
  rows.forEach(r => r.addEventListener("click", e => { e.preventDefault(); select(r.dataset.v, true); setHash(r.dataset.v); }));

  // sort by a criterion: best first; a second click sorts back to the original order
  const tbody = rows[0] && rows[0].parentNode, original = rows.slice();
  let sortedBy = null;
  document.querySelectorAll("[data-sort]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.sort;
    sortedBy = sortedBy === k ? null : k;
    const order = sortedBy ? original.slice().sort((x, y) => (+y.dataset[k]) - (+x.dataset[k])) : original;
    order.forEach(r => tbody.appendChild(r));
    document.querySelectorAll("[data-sort]").forEach(x => x.setAttribute("aria-pressed", x.dataset.sort === sortedBy ? "true" : "false"));
  }));

  window.addEventListener("hashchange", fromHash);
  select(current);
  fromHash();
})();
