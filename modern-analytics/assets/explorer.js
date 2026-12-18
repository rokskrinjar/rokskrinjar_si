/* Modern Analytics explorer: an isometric, animated stack of the layers with three lenses
   (data, processes, people) and a map of the options per layer. Plain SVG + JS, no libraries. */
(function () {
  "use strict";
  const D = JSON.parse(document.getElementById("ex-data").textContent);
  const X = D.content, U = X.ui;
  const t = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  const NS = "http://www.w3.org/2000/svg";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const LAYER = Object.fromEntries(D.layers.map(l => [l.id, l]));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let lens = "data", sel = "semantic", mapLayer = "semantic", mapSel = null, roleHL = null;

  if (document.getElementById("scene")) scene();
  if (document.getElementById("map-svg")) map();

  function scene() {
  // ---------- isometric geometry ----------
  const C = Math.cos(Math.PI / 6), S = 0.5;
  const O = { x: 300, y: 600 };
  const P = (x, y, z) => [O.x + (x - y) * C, O.y + (x + y) * S - z];
  const pts = a => a.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const STACK = ["ingest", "store", "transform", "semantic", "ai", "consume"];
  const GAP = 92, T = 12, W = 80;
  const Z = Object.fromEntries(STACK.map((id, i) => [id, i * GAP]));
  const HW = id => (id === "ai" ? 54 : W);
  const LX = O.x - 168, RX = O.x + 178;

  const svg = document.getElementById("scene");
  const narrow = window.matchMedia("(max-width: 560px)");
  const fitView = () => svg.setAttribute("viewBox", narrow.matches ? "20 14 450 790" : "-8 4 706 800");
  fitView(); narrow.addEventListener("change", fitView);
  const gWall = el("g", {}, svg), gGround = el("g", {}, svg), gSlabs = el("g", {}, svg), gFx = el("g", { class: "fx" }, svg), gLabels = el("g", {}, svg);

  // govern: the back wall that holds the whole stack
  const wy = -W - 24, wz0 = -14, wz1 = Z.consume + 26;
  const wall = el("g", { class: "slab wall", "data-layer": "govern", tabindex: 0, role: "button", "aria-label": t(U.aria.slab, { n: LAYER.govern.n, name: LAYER.govern.name }) }, gWall);
  el("polygon", { class: "wall-face", points: pts([P(-W, wy, wz0), P(W, wy, wz0), P(W, wy, wz1), P(-W, wy, wz1)]) }, wall);
  for (let i = 1; i < 8; i++) { const x = -W + i * (2 * W / 8); el("line", { class: "wall-rib", x1: P(x, wy, wz0)[0], y1: P(x, wy, wz0)[1], x2: P(x, wy, wz1)[0], y2: P(x, wy, wz1)[1] }, wall); }
  for (const id of STACK) { const z = Z[id] - 4; el("line", { class: "wall-rib", x1: P(-W, wy, z)[0], y1: P(-W, wy, z)[1], x2: P(W, wy, z)[0], y2: P(W, wy, z)[1] }, wall); }
  // govern objects on the wall: checks (data), a loop (process), a figure (people)
  [0.25, 0.5, 0.75].forEach((f, i) => { const p = P(-W + f * 2 * W, wy, wz1 - 40 - i * 120); el("text", { class: "o-data wall-check", x: p[0], y: p[1] }, wall).textContent = "✓"; });

  // ground: sources
  const SOURCES = [[-55, 62], [-5, 78], [45, 66], [82, 24]].map(([x, y], i) => [U.scene.sources[i], x, y]);
  const zg = -86;
  for (const [, x, y] of SOURCES) box(gGround, x, y, zg, 26, 26, 20, "src");
  for (const [name, x, y] of SOURCES) {
    const p = P(x + 26, y + 26, zg);
    el("text", { class: "src-label", x: p[0], y: p[1] + 13, "text-anchor": "middle" }, gGround).textContent = name;
  }
  el("text", { class: "ground-label", x: P(-55, 62, zg)[0] - 34, y: P(-55, 62, zg)[1] + 4, "text-anchor": "end" }, gGround).textContent = U.scene.your_systems;

  // primitives
  function box(parent, x, y, z, w, d, h, cls) {
    const g = el("g", { class: "box " + (cls || "") }, parent);
    el("polygon", { class: "bx-l", points: pts([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]) }, g);
    el("polygon", { class: "bx-r", points: pts([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)]) }, g);
    el("polygon", { class: "bx-t", points: pts([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]) }, g);
    return g;
  }
  function cyl(parent, x, y, z, r, h, cls) {
    const g = el("g", { class: "cyl " + (cls || "") }, parent);
    const b = P(x, y, z), t = P(x, y, z + h), rx = r * Math.SQRT2 * C, ry = r * Math.SQRT2 * S;
    el("path", { class: "cy-side", d: `M${b[0] - rx},${b[1]} A${rx},${ry} 0 0 0 ${b[0] + rx},${b[1]} L${t[0] + rx},${t[1]} L${t[0] - rx},${t[1]} Z` }, g);
    el("ellipse", { class: "cy-top", cx: t[0], cy: t[1], rx, ry }, g);
    return g;
  }
  function person(parent, x, y, z, cls, delay) {
    const p = P(x, y, z);
    const outer = el("g", { class: "person " + (cls || ""), style: `transform-origin:${p[0]}px ${p[1]}px` }, parent);
    const g = el("g", { class: "fig", style: `animation-delay:${delay || 0}s` }, outer);
    el("ellipse", { class: "shadow", cx: p[0], cy: p[1], rx: 7, ry: 3 }, g);
    el("rect", { class: "body", x: p[0] - 4.5, y: p[1] - 17, width: 9, height: 15, rx: 4.5 }, g);
    el("circle", { class: "head", cx: p[0], cy: p[1] - 22, r: 4.2 }, g);
    return outer;
  }
  function sign(parent, x, y, z, text, cls) {
    const p = P(x, y, z), w = 8 + text.length * 5.6;
    const g = el("g", { class: "sign " + (cls || "") }, parent);
    el("line", { x1: p[0], y1: p[1], x2: p[0], y2: p[1] - 10, class: "pole" }, g);
    el("rect", { x: p[0] - w / 2, y: p[1] - 25, width: w, height: 15, rx: 3 }, g);
    el("text", { x: p[0], y: p[1] - 14.5, "text-anchor": "middle" }, g).textContent = text;
    return g;
  }
  function screen(parent, x, y, z, kind, cls) {
    const p = P(x, y, z);
    const g = el("g", { class: "screen " + (cls || "") }, parent);
    el("line", { x1: p[0], y1: p[1], x2: p[0], y2: p[1] - 6, class: "pole" }, g);
    el("rect", { class: "scr", x: p[0] - 17, y: p[1] - 30, width: 34, height: 24, rx: 2.5 }, g);
    if (kind === "bars") [6, 11, 8, 15].forEach((h, i) => el("rect", { class: "bar", x: p[0] - 12 + i * 7, y: p[1] - 9 - h, width: 4.5, height: h }, g));
    if (kind === "chat") { el("rect", { class: "bubble", x: p[0] - 13, y: p[1] - 26, width: 17, height: 6, rx: 3 }, g); el("rect", { class: "bubble b2", x: p[0] - 3, y: p[1] - 17, width: 16, height: 6, rx: 3 }, g); }
    if (kind === "line") el("polyline", { class: "spark", points: `${p[0] - 13},${p[1] - 11} ${p[0] - 6},${p[1] - 16} ${p[0]},${p[1] - 13} ${p[0] + 6},${p[1] - 22} ${p[0] + 13},${p[1] - 19}` }, g);
    if (kind === "table") [0, 1, 2].forEach(i => el("line", { class: "row", x1: p[0] - 13, x2: p[0] + 13, y1: p[1] - 24 + i * 6, y2: p[1] - 24 + i * 6 }, g));
    return g;
  }
  function loop(parent, x, y, z, r, dur) {
    const c = P(x, y, z), rx = r * Math.SQRT2 * C, ry = r * Math.SQRT2 * S;
    const g = el("g", { class: "o-proc loop" }, parent);
    const d = `M${c[0] - rx},${c[1]} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0`;
    el("path", { class: "loop-path", d }, g);
    for (const off of [0, 0.5]) {
      const dot = el("circle", { class: "loop-dot", r: 3.6 }, g);
      if (!reduce) { const m = el("animateMotion", { dur: dur + "s", repeatCount: "indefinite", path: d, begin: -(off * dur) + "s" }, dot); }
      else { dot.setAttribute("cx", c[0] + rx); dot.setAttribute("cy", c[1]); }
    }
    return g;
  }

  // per-layer objects, placed on the front half of each slab so they stay visible
  const OBJ = {
    ingest: g => { [[18, 52], [48, 30], [55, 62]].forEach(([x, y]) => cyl(g, x, y, Z.ingest, 7, 13, "o-data pipe")); loop(g, 2, 8, Z.ingest + 1, 30, 5); person(g, -30, 62, Z.ingest, "o-people", 0); },
    store: g => { cyl(g, 30, 44, Z.store, 15, 26, "o-data db"); cyl(g, -8, 62, Z.store, 11, 18, "o-data db"); loop(g, 0, 0, Z.store + 1, 32, 7); person(g, 62, 10, Z.store, "o-people", 0.4); },
    transform: g => { [0, 1, 2].forEach(i => box(g, 14, 30, Z.transform + i * 7, 34, 22, 5, "o-data tbl")); const p = P(60, 40, Z.transform + 22); el("text", { class: "o-data tick", x: p[0], y: p[1] }, g).textContent = "✓"; loop(g, -10, -4, Z.transform + 1, 30, 4); person(g, -28, 60, Z.transform, "o-people", 0.2); person(g, 64, -6, Z.transform, "o-people", 0.9); },
    semantic: g => {
      const c = P(0, 0, Z.semantic + 1), r = 22;
      el("ellipse", { class: "gate", cx: c[0], cy: c[1], rx: r * Math.SQRT2 * C, ry: r * Math.SQRT2 * S }, g);
      el("ellipse", { class: "gate gate2", cx: c[0], cy: c[1], rx: r * 0.55 * Math.SQRT2 * C, ry: r * 0.55 * Math.SQRT2 * S }, g);
      sign(g, -38, 58, Z.semantic, U.scene.metrics[0], "o-data"); sign(g, 22, 66, Z.semantic, U.scene.metrics[1], "o-data"); sign(g, 66, 22, Z.semantic, U.scene.metrics[2], "o-data");
      loop(g, 0, 0, Z.semantic + 1, 44, 6);
      person(g, -52, 40, Z.semantic, "o-people owner", 0); person(g, 54, 54, Z.semantic, "o-people", 0.5); person(g, 4, 72, Z.semantic, "o-people", 1);
    },
    ai: g => { box(g, 6, 16, Z.ai, 22, 22, 16, "o-data agent"); const p = P(17, 27, Z.ai + 16); el("text", { class: "o-data spark-ico", x: p[0], y: p[1] + 4, "text-anchor": "middle" }, g).textContent = "✦"; sign(g, 40, 40, Z.ai, U.scene.mcp, "o-data mcp"); loop(g, -6, -6, Z.ai + 1, 24, 3.5); person(g, -24, 40, Z.ai, "o-people", 0.3); },
    consume: g => { screen(g, -40, 58, Z.consume, "bars", "o-data"); screen(g, 8, 70, Z.consume, "chat", "o-data"); screen(g, 56, 44, Z.consume, "line", "o-data"); screen(g, 66, -4, Z.consume, "table", "o-data"); loop(g, -12, -12, Z.consume + 1, 34, 8); [[-62, 24], [-18, 74], [30, 74], [72, 30]].forEach(([x, y], i) => person(g, x, y, Z.consume, "o-people", i * 0.35)); },
  };

  // slabs
  const slabG = {};
  for (const id of STACK) {
    const w = HW(id), z = Z[id];
    const g = el("g", { class: "slab s-" + id, "data-layer": id, tabindex: 0, role: "button", "aria-label": t(U.aria.slab, { n: LAYER[id].n, name: LAYER[id].name }) }, gSlabs);
    el("polygon", { class: "f-l", points: pts([P(-w, w, z), P(w, w, z), P(w, w, z - T), P(-w, w, z - T)]) }, g);
    el("polygon", { class: "f-r", points: pts([P(w, -w, z), P(w, w, z), P(w, w, z - T), P(w, -w, z - T)]) }, g);
    el("polygon", { class: "f-t", points: pts([P(-w, -w, z), P(w, -w, z), P(w, w, z), P(-w, w, z)]) }, g);
    OBJ[id](g);
    slabG[id] = g;
  }
  slabG.govern = wall;

  // labels (left: number + name; right: the lens tag)
  const tagEls = {};
  function addLabels(id, lx, ly, cx, cy) {
    const L = LAYER[id];
    const g = el("g", { class: "lbl", "data-layer": id }, gLabels);
    el("line", { class: "lead", x1: lx + 6, y1: ly, x2: cx, y2: cy }, g);
    const t = el("text", { class: "lbl-name", x: lx, y: ly + 4, "text-anchor": "end" }, g);
    el("tspan", { class: "lbl-n" }, t).textContent = L.n + "  ";
    el("tspan", {}, t).textContent = L.name;
    const r = el("g", { class: "tag", "data-layer": id }, gLabels);
    tagEls[id] = r;
  }
  for (const id of STACK) { const w = HW(id); const lc = P(-w, w, Z[id]); addLabels(id, LX, lc[1], lc[0] - 4, lc[1]); }
  { const top = P(-W, wy, wz1); addLabels("govern", LX, top[1] + 6, top[0] - 4, top[1] + 6); }
  function drawTags() {
    for (const id in tagEls) {
      const g = tagEls[id]; g.innerHTML = "";
      let a, ty;
      if (id === "govern") { a = P(W, wy, wz1); ty = a[1] + 2; }
      else { a = P(HW(id), -HW(id), Z[id]); ty = a[1]; }
      const text = X.layers[id].tag[lens];
      el("line", { class: "lead", x1: a[0] + 6, y1: a[1], x2: RX - 6, y2: ty }, g);
      el("circle", { class: "tag-dot", cx: RX, cy: ty, r: 3 }, g);
      el("text", { class: "tag-text", x: RX + 9, y: ty + 4 }, g).textContent = text;
    }
  }

  // ---------- flow of data ----------
  const zTop = id => Z[id] + 2;
  const TARGETS = [[-40, 58, "consume"], [8, 70, "consume"], [56, 44, "consume"], [66, -4, "consume"]];
  const paths = [];
  for (const [, sx, sy] of SOURCES) {
    const s = [sx + 13, sy + 13];
    const up = [P(s[0], s[1], zg + 20), P(s[0] * 0.7, s[1] * 0.7, zTop("ingest")), P(s[0] * 0.45, s[1] * 0.45, zTop("store")), P(s[0] * 0.2, s[1] * 0.2, zTop("transform")), P(0, 0, zTop("semantic"))];
    for (const [tx, ty] of TARGETS) {
      const viaAI = Math.abs(tx - 8) < 1; // the chat screen asks through the assistant
      const down = viaAI ? [P(17, 27, Z.ai + 18), P(tx, ty, Z.consume + 18)] : [P(tx * 0.4, ty * 0.4, Z.ai + 30), P(tx, ty, Z.consume + 18)];
      paths.push(measure(up.concat(down), up.length - 1));
    }
  }
  function measure(p, gateIdx) {
    const seg = []; let L = 0, gateAt = 0;
    for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); seg.push(d); L += d; if (i === gateIdx) gateAt = L; }
    return { p, seg, L, gateAt };
  }
  function at(path, s) {
    let i = 0; while (i < path.seg.length - 1 && s > path.seg[i]) { s -= path.seg[i]; i++; }
    const f = Math.min(1, s / path.seg[i]); const a = path.p[i], b = path.p[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  const parts = [];
  const N = reduce ? 0 : 26;
  for (let i = 0; i < N; i++) {
    const path = paths[i % paths.length];
    parts.push({ path, s: Math.random() * path.L, v: 38 + Math.random() * 22, c: el("circle", { class: "pt", r: 2.6 }, gFx) });
  }
  let last = 0, running = true;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    for (const q of parts) {
      q.s += q.v * dt;
      if (q.s > q.path.L) { q.s = 0; q.path = paths[(Math.random() * paths.length) | 0]; }
      const [x, y] = at(q.path, q.s);
      q.c.setAttribute("cx", x.toFixed(1)); q.c.setAttribute("cy", y.toFixed(1));
      const gov = q.s > q.path.gateAt;
      if (gov !== q.gov) { q.gov = gov; q.c.setAttribute("class", gov ? "pt gov" : "pt"); }
      const fade = Math.min(1, q.s / 30, (q.path.L - q.s) / 20);
      q.c.setAttribute("opacity", fade.toFixed(2));
    }
    if (running) requestAnimationFrame(frame);
  }
  if (N) {
    requestAnimationFrame(frame);
    new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!v) running = false; }).observe(svg);
  }

  // ---------- state & panel ----------
  const stage = document.getElementById("stage");
  const panel = document.getElementById("panel");
  function setLens(l) {
    lens = l;
    stage.className = "ex-stage lens-" + l;
    document.querySelectorAll("[data-lens]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lens === l ? "true" : "false"));
    drawTags(); renderPanel();
  }
  function select(id) {
    sel = id;
    for (const k in slabG) slabG[k].classList.toggle("on", k === id);
    gLabels.querySelectorAll(".lbl, .tag").forEach(g => g.classList.toggle("on", g.dataset.layer === id));
    renderPanel();
  }
  function renderPanel() {
    const L = LAYER[sel], c = X.layers[sel];
    const n = D.vendors.filter(v => v.layer === sel).length;
    const lensName = X.lenses.find(x => x.id === lens).name;
    const others = X.lenses.filter(x => x.id !== lens);
    panel.innerHTML = `
      <p class="p-num">${esc(t(U.panel.layer_of, { n: L.n, total: D.layers.length }))}</p>
      <h2>${esc(L.name)}</h2>
      <p class="p-short">${esc(L.short)}</p>
      <div class="p-lens lens-${lens}"><p class="p-lens-name">${esc(lensName)}</p><p>${esc(c[lens])}</p></div>
      <p class="p-others">${others.map(o => `<button type="button" class="linkish" data-lens="${o.id}">${esc(o.name)} →</button>`).join("")}</p>
      <p class="p-ai"><span>${esc(U.panel.ai_here)}</span>${esc(c.ai)}</p>
      <a class="btn p-opts" href="${D.base}map/index.html#${sel}">${esc(X.options_btn)} (${n}) →</a>`;
    panel.querySelectorAll("[data-lens]").forEach(b => b.addEventListener("click", () => setLens(b.dataset.lens)));
  }
  for (const id in slabG) {
    const g = slabG[id];
    g.addEventListener("click", () => select(id));
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(id); } });
  }
  gLabels.querySelectorAll(".lbl").forEach(g => g.addEventListener("click", () => select(g.dataset.layer)));
  document.querySelectorAll(".lens-switch [data-lens]").forEach(b => b.addEventListener("click", () => setLens(b.dataset.lens)));

  // roles strip: hover or tap a role to light up its layers
  const roles = document.getElementById("roles");
  roles.innerHTML = X.roles.map((r, i) => `<button type="button" class="role" data-i="${i}"><b>${esc(r.name)}</b><span>${esc(r.who)}</span></button>`).join("");
  const lightRole = i => {
    const r = X.roles[i];
    stage.classList.toggle("roling", i != null);
    for (const k in slabG) slabG[k].classList.toggle("hl", i != null && r.layers.includes(k));
    roles.querySelectorAll(".role").forEach(b => b.classList.toggle("on", i != null && +b.dataset.i === i));
  };
  roles.querySelectorAll(".role").forEach(b => {
    b.addEventListener("mouseenter", () => { if (lens !== "people") setLens("people"); lightRole(+b.dataset.i); });
    b.addEventListener("focus", () => { if (lens !== "people") setLens("people"); lightRole(+b.dataset.i); });
    b.addEventListener("click", () => { if (lens !== "people") setLens("people"); lightRole(+b.dataset.i); select(X.roles[+b.dataset.i].layers[0]); });
  });
  roles.addEventListener("mouseleave", () => lightRole(null));

  setLens("data"); select("semantic");
  }

  function map() {
  // ---------- options map ----------
  const chips = document.getElementById("map-layers");
  chips.innerHTML = D.layers.map(l => `<button type="button" data-ml="${l.id}"><span>${l.n}</span>${esc(l.name)}</button>`).join("");
  chips.querySelectorAll("[data-ml]").forEach(b => b.addEventListener("click", () => setMapLayer(b.dataset.ml)));
  const legend = document.getElementById("map-legend");
  legend.innerHTML = Object.entries(X.map.kinds).map(([k, n]) => `<span><i class="k-${k}"></i>${esc(n)}</span>`).join("") + `<span class="sz"><i class="s1"></i><i class="s2"></i>${esc(X.map.size)}</span>`;
  const msvg = document.getElementById("map-svg");
  const MW = 680, MH = 540, ml = 54, mr = 90, mt = 30, mb = 52;
  msvg.setAttribute("viewBox", `0 0 ${MW} ${MH}`);
  const mx = v => ml + (v - 1) / 4 * (MW - ml - mr), my = v => MH - mb - (v - 1) / 4 * (MH - mt - mb);
  function setMapLayer(id) {
    mapLayer = id; mapSel = null;
    if (location.hash.slice(1) !== id) try { history.replaceState(null, "", "#" + id); } catch (e) { /* some browsers refuse this for local files */ }
    chips.querySelectorAll("[data-ml]").forEach(b => b.setAttribute("aria-pressed", b.dataset.ml === id ? "true" : "false"));
    drawMap();
    const vs = D.vendors.filter(v => v.layer === id);
    const best = vs.slice().sort((a, b) => (b.scores.skills + b.scores.openness + b.scores.cost) - (a.scores.skills + a.scores.openness + a.scores.cost))[0];
    showCard(best && best.id);
  }
  function drawMap() {
    msvg.innerHTML = "";
    const g = el("g", {}, msvg);
    // quadrant wash: top right = easy to run and easy to leave
    el("rect", { class: "q-good", x: mx(3), y: my(5), width: mx(5) - mx(3), height: my(3) - my(5) }, g);
    for (let v = 1; v <= 5; v++) {
      el("line", { class: "grid", x1: mx(v), x2: mx(v), y1: my(1), y2: my(5) }, g);
      el("line", { class: "grid", y1: my(v), y2: my(v), x1: mx(1), x2: mx(5) }, g);
    }
    el("text", { class: "ax", x: mx(5), y: MH - 16, "text-anchor": "end" }, g).textContent = X.map.x;
    const ty = el("text", { class: "ax", x: 16, y: my(5), "text-anchor": "end", transform: `rotate(-90 16 ${my(5)})` }, g); ty.textContent = X.map.y;
    el("text", { class: "q-label", x: mx(5) - 6, y: my(5) + 14, "text-anchor": "end" }, g).textContent = X.map.quadrant;
    const vs = D.vendors.filter(v => v.layer === mapLayer);
    const placed = []; // label and circle boxes already used
    const qw = X.map.quadrant.length * 5.4 + 6; placed.push({ x: mx(5) - 6 - qw, y: my(5) + 2, w: qw, h: 15 }); // quadrant label
    const hit = (b) => placed.some(q => b.x < q.x + q.w && b.x + b.w > q.x && b.y < q.y + q.h && b.y + b.h > q.y) || b.x < 0 || b.x + b.w > MW || b.y < 0 || b.y + b.h > MH - 30;
    const groups = {};
    vs.forEach(v => { const k = v.scores.openness + "," + v.scores.skills; (groups[k] = groups[k] || []).push(v); });
    // start each dot at its scores (a small ring when several share them), then push dots apart until none overlap
    for (const k in groups) {
      const list = groups[k];
      list.forEach((v, i) => {
        const a = list.length > 1 ? (i / list.length) * Math.PI * 2 - Math.PI / 2 : 0, d = list.length > 1 ? 14 : 0;
        const tx = mx(v.scores.openness), ty = my(v.scores.skills);
        v._p = { tx, ty, x: tx + Math.cos(a) * d, y: ty + Math.sin(a) * d, r: 4 + (v.adoption || 1) * 2.8 };
      });
    }
    const pts = vs.map(v => v._p), gap = 22;
    for (let it = 0; it < 200; it++) {
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const p = pts[i], q = pts[j], dx = q.x - p.x, dy = q.y - p.y, dist = Math.hypot(dx, dy) || 0.01, need = p.r + q.r + gap;
        if (dist < need) { const m = (need - dist) / 2, ux = dx / dist, uy = dy / dist; p.x -= ux * m; p.y -= uy * m; q.x += ux * m; q.y += uy * m; }
      }
      for (const p of pts) { p.x += (p.tx - p.x) * 0.02; p.y += (p.ty - p.y) * 0.02; p.x = Math.min(mx(5) + 18, Math.max(mx(1) - 10, p.x)); p.y = Math.min(my(1) + 10, Math.max(my(5) - 10, p.y)); }
    }
    for (const p of pts) placed.push({ x: p.x - p.r, y: p.y - p.r, w: 2 * p.r, h: 2 * p.r });
    for (const k in groups) {
      groups[k].forEach(v => {
        const { x, y, r } = v._p;
        const b = el("g", { class: "pt-v" + (v.id === mapSel ? " on" : ""), tabindex: 0, role: "button", "aria-label": v.name, "data-v": v.id }, msvg);
        el("circle", { class: "k-" + v.kind, cx: x, cy: y, r }, b);
        const label = v.short || v.name, tw = label.length * 6.7 + 4, th = 13;
        const cx = q => Math.min(MW - tw, Math.max(0, q));
        const cands = [[x + r + 5, y - th / 2, "start"], [x - r - 5 - tw, y - th / 2, "end"], [cx(x - tw / 2), y - r - 4 - th, "middle"], [cx(x - tw / 2), y + r + 4, "middle"], [x + r + 5, y - r - th, "start"], [x + r + 5, y + r, "start"], [x - r - 5 - tw, y - r - th, "end"], [x - r - 5 - tw, y + r, "end"]];
        const all = [0, 8, 16, 26, 38].flatMap(e => cands.map(([bx, by, an]) => [an === "start" ? bx + e : an === "end" ? bx - e : bx, by + (by < y ? -e : by > y ? e : 0) * (an === "middle" || e === 0 ? 1 : 0.5), an]));
        const overlap = ([bx, by]) => placed.reduce((s, q) => s + Math.max(0, Math.min(bx + tw, q.x + q.w) - Math.max(bx, q.x)) * Math.max(0, Math.min(by + th, q.y + q.h) - Math.max(by, q.y)), 0) + (bx < 0 || bx + tw > MW || by < 0 || by + th > MH - 30 ? 1e6 : 0);
        let c = all.find(([bx, by]) => !hit({ x: bx, y: by, w: tw, h: th })) || all.slice().sort((p, q) => overlap(p) - overlap(q))[0];
        placed.push({ x: c[0], y: c[1], w: tw, h: th });
        const tx = c[2] === "start" ? c[0] : c[2] === "end" ? c[0] + tw : c[0] + tw / 2;
        el("text", { x: tx, y: c[1] + 11, "text-anchor": c[2] }, b).textContent = label;
        b.addEventListener("click", () => showCard(v.id));
        b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showCard(v.id); } });
      });
    }
  }
  const card = document.getElementById("map-card");
  const CT = U.card;
  const fmt = d => { if (!d) return ""; const [y, m, day] = d.split("-"); return `${+day} ${U.months[+m - 1]} ${y}`; };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return "source"; } };
  function showCard(id) {
    mapSel = id;
    msvg.querySelectorAll(".pt-v").forEach(b => b.classList.toggle("on", b.dataset.v === id));
    const v = D.vendors.find(x => x.id === id);
    if (!v) { card.innerHTML = ""; return; }
    const sc = v.scores;
    const bars = Object.entries(CT.bars).map(([k, n]) => [n, sc[k]]);
    card.innerHTML = `
      <p class="c-sub">${esc(v.subcategory || "")}</p>
      <h3>${esc(v.name)}</h3>
      <p class="c-tags"><span class="tag kt-${esc(v.kind)}">${esc(X.map.kinds[v.kind] || v.kind)}</span>${(v.deployment || []).filter(d => d !== "saas").map(d => `<span class="tag">${esc(d)}</span>`).join("")}</p>
      <p>${esc(v.summary)}</p>
      <div class="c-cols"><div>
      <div class="c-bars">${bars.map(([k, n]) => `<span>${k}</span><span class="cb"><i style="width:${(n || 0) * 20}%"></i></span>`).join("")}</div>
      <div class="c-pc"><ul class="pc plus">${(v.strengths || []).slice(0, 3).map(s => `<li>${esc(s)}</li>`).join("")}</ul><ul class="pc minus">${(v.weaknesses || []).slice(0, 3).map(s => `<li>${esc(s)}</li>`).join("")}</ul></div>
      </div><div>
      <dl class="c-facts">
        <dt>${esc(CT.price)}</dt><dd>${esc(v.price || "")}<br><span class="muted">${esc(t(CT.checked, { date: fmt(v.checked) }))}${v.price_src ? ` · <a href="${esc(v.price_src)}" target="_blank" rel="noopener">${esc(host(v.price_src))}</a>` : ""}</span></dd>
        ${v.adoption ? `<dt>${esc(CT.adoption)}</dt><dd>${esc(CT.adoption_levels[v.adoption])}${v.adoption_why ? `: ${esc(v.adoption_why)}` : ""}${v.adoption_src ? ` <span class="muted">· <a href="${esc(v.adoption_src)}" target="_blank" rel="noopener">${esc(host(v.adoption_src))}</a></span>` : ""}</dd>` : ""}
        <dt>${esc(CT.eu)}</dt><dd>${esc(CT.eu_status[v.eu] || v.eu || CT.unverified)}</dd>
        <dt>${esc(CT.ai)}</dt><dd>${esc(t(CT.mcp, { v: v.mcp || CT.unknown }))}</dd>
        <dt>${esc(CT.lock)}</dt><dd>${esc(v.lock || "")}</dd>
        <dt>${esc(CT.on_prem)}</dt><dd>${esc(v.on_prem || "")}</dd>
      </dl>
      </div></div>
      <p class="c-more"><a href="${D.base}layers/${v.layer}/index.html#${esc(v.id)}">${esc(t(CT.more, { n: v.nsrc || 0 }))}</a></p>`;
  }

  const start = location.hash.slice(1);
  setMapLayer(LAYER[start] ? start : "semantic");
  window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (LAYER[h] && h !== mapLayer) setMapLayer(h); });
  }
})();
