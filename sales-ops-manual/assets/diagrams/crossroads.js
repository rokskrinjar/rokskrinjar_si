/* Sales Ops Manual · diagram + widget "crossroads": six flows meet at Sales Ops. Each road shows what is exchanged (↔) and
   the typical friction (△). Selecting a road shows an example of that friction measured on the demo data. Chapter 2; Studio Functions. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const KEYS = ['lead', 'fin', 'mkt', 'log', 'hr', 'it'];
  function example(k) {
    const o = SO.interfaces(), P = State.preset;
    if (k === 'lead') { const w = o.lead.worst; return App.md('ifc.lead.ex', { k: `<b>${o.lead.behind}</b>`, n: o.lead.n, r: esc(w.name), att: F.num('attain', { R: w.act, Q: w.pl }) }); }
    if (k === 'fin') { const f = o.fin;
      if (P === 'saas') return App.md('ifc.fin.ex.saas', { book: F.num('bookings', { V: f.book, n: f.nBook }), arr: F.num('arrId', SO.identity().factors.reduce((a, x) => (a[x.k === 'N' ? 'N' : x.k] = x.v1, a), {}), Fmt.eurK(f.arr)), net: F.num('priceReal', { R: f.net, Lp: f.list }, Fmt.eurK(f.net)) });
      if (P === 'projects') return App.md('ifc.fin.ex.projects', { book: F.num('bookings', { V: f.book, n: f.nBook }), net: F.num('priceReal', { R: f.net, Lp: f.list }, Fmt.eurK(f.net)), gm: F.num('gm', { R: f.net, COGS: f.net - f.gm }) });
      return App.md('ifc.fin.ex.distribution', { list: F.num('priceReal', { R: f.net, Lp: f.list }, Fmt.eurK(f.list)), net: F.num('priceReal', { R: f.net, Lp: f.list }, Fmt.eurK(f.net)), gm: F.num('gm', { R: f.net, COGS: f.net - f.gm }) }); }
    if (k === 'mkt') { const m = o.mkt;
      if (P === 'distribution') return App.md(m.digGrowth >= m.othGrowth ? 'ifc.mkt.ex.distribution' : 'ifc.mkt.ex.distribution2', { n: Fmt.int(m.digN), dg: `<span class="${W.deltaCls(m.digGrowth)}">${F.num('growth', { x1: m.x1, x0: m.x0 }, Fmt.delta(m.digGrowth))}</span>`, og: `<span class="${W.deltaCls(m.othGrowth)}">${F.num('growth', { x1: m.y1, x0: m.y0 }, Fmt.delta(m.othGrowth))}</span>` });
      return App.md('ifc.mkt.ex.' + P, { k: Fmt.int(m.k), n: Fmt.int(m.n), s: F.num('share', { x: m.k, n: m.n }, Fmt.pct(m.n ? m.k / m.n : 0, 0)) }); }
    if (k === 'log') { const l = o.log;
      if (P === 'distribution') return App.md('ifc.log.ex.distribution', { from: esc(Fmt.month(l.a)), to: esc(Fmt.month(l.b)), att: F.num('attain', { R: l.act, Q: l.pl }), att2: `<b>${Fmt.pct(l.attOther, 1)}</b>`, lost: `<b>${Fmt.int(l.lost)}</b>` });
      if (P === 'saas') return App.md('ifc.log.ex.saas', { uc: `<b>${Fmt.pct(l.uChurn, 0)}</b>`, ua: `<b>${Fmt.pct(l.uActive, 0)}</b>`, n: Fmt.int(l.n) });
      return App.md('ifc.log.ex.projects', { m: esc(Fmt.month(l.a)), m0: F.num('gmPct', { GM: l.before.g, R: l.before.r }), m1: F.num('gmPct', { GM: l.after.g, R: l.after.r }) }); }
    if (k === 'hr') { const h = o.hr; if (!h || !h.ok) return App.md('ifc.hr.none');
      const d = h.v1 / h.v0 - 1, dt = h.t1 / h.t0 - 1;
      return App.md(d < dt ? 'ifc.hr.ex' : 'ifc.hr.exHeld', { name: App.profLink('rep', h.rep.id, h.rep.name), mo: h.months, n: Fmt.int(h.n), d: `<span class="${W.deltaCls(d)}">${F.num('growth', { x1: h.v1, x0: h.v0 }, Fmt.delta(d))}</span>`, dt: `<span class="${W.deltaCls(dt)}">${F.num('growth', { x1: h.t1, x0: h.t0 }, Fmt.delta(dt))}</span>` }); }
    const i = o.it; return App.md('ifc.it.ex', { cust: Fmt.int(i.cust), prod: Fmt.int(i.prod), lines: Fmt.int(i.lines), at: F.num(i.attrib.fid, i.attrib.inputs) });
  }
  W.register('crossroads', {
    mount(slot, opts) {
      const st = { sel: opts.sel || (State.preset === 'saas' ? 'log' : 'fin'), table: false };
      function svgLand() {
        const w = 720, h = 380, cx = 360, cy = 190, bw = 220, bh = 104;
        const pos = [[130, 66], [130, 190], [130, 314], [590, 66], [590, 190], [590, 314]];
        let s = `<svg viewBox="0 0 ${w} ${h}" class="xr" role="group" aria-label="${esc(t('xr.aria'))}">`;
        pos.forEach(([x, y]) => { s += `<path class="road" d="M${cx} ${cy} L${x} ${y}"/><path class="lane" d="M${cx} ${cy} L${x} ${y}"/>`; });
        KEYS.forEach((k, i) => s += node(k, pos[i][0] - bw / 2, pos[i][1] - bh / 2, bw, bh, 30));
        return s + `<circle class="hub" cx="${cx}" cy="${cy}" r="50"/><text x="${cx}" y="${cy + 5}" text-anchor="middle" class="hubt">Sales Ops</text></svg>`;
      }
      function svgPort() {
        const w = 360, cx = 180, cy = 46, bw = 170, bh = 120, rows = [150, 282, 414];
        let s = `<svg viewBox="0 0 ${w} ${rows[2] + bh / 2 + 8}" class="xr" role="group" aria-label="${esc(t('xr.aria'))}">`;
        const pos = KEYS.map((k, i) => [i % 2 ? 268 : 92, rows[i >> 1]]);
        pos.forEach(([x, y]) => { s += `<path class="road" d="M${cx} ${cy} L${x} ${y - bh / 2}"/><path class="lane" d="M${cx} ${cy} L${x} ${y - bh / 2}"/>`; });
        KEYS.forEach((k, i) => s += node(k, pos[i][0] - bw / 2, pos[i][1] - bh / 2, bw, bh, 22));
        return s + `<circle class="hub" cx="${cx}" cy="${cy}" r="40"/><text x="${cx}" y="${cy + 5}" text-anchor="middle" class="hubt">Sales Ops</text></svg>`;
      }
      function node(k, x, y, bw, bh, chars) {
        const ex = W.wrap('↔ ' + W.tp('ifc.' + k + '.x'), chars).slice(0, 2), fr = W.wrap('△ ' + W.tp('ifc.' + k + '.f'), chars).slice(0, 3);
        return `<g class="xn${st.sel === k ? ' on' : ''}" role="button" tabindex="0" data-ifc="${k}" aria-pressed="${st.sel === k}"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6"/>
          ${W.lines(x + 12, y + 22, [W.tp('ifc.' + k + '.name')], 'nm')}${W.lines(x + 12, y + 42, ex, 'ex', null, 14)}${W.lines(x + 12, y + 46 + ex.length * 14, fr, 'fr', null, 14)}</g>`;
      }
      function draw() {
        const narrow = W.width(slot) < 560;
        const sel = st.sel;
        const tbl = `<table class="tbl"><thead><tr><th>${esc(t('xr.th.flow'))}</th><th>↔ ${esc(t('xr.th.x'))}</th><th>△ ${esc(t('xr.th.f'))}</th></tr></thead><tbody>${KEYS.map(k => `<tr><td><b>${esc(W.tp('ifc.' + k + '.name'))}</b></td><td>${esc(W.tp('ifc.' + k + '.x'))}</td><td>${esc(W.tp('ifc.' + k + '.f'))}</td></tr>`).join('')}</tbody></table>`;
        slot.innerHTML = W.card({ title: t('xr.title'), per: t('xr.per'), chips: [W.chipLive(), `<button type="button" class="chip btn" data-tbl aria-pressed="${st.table}">${esc(t(st.table ? 'ui.chart' : 'ui.table'))}</button>`],
          body: (st.table ? tbl : `<div class="dgw">${narrow ? svgPort() : svgLand()}</div>`) +
            `<div class="pick" aria-live="polite"><div class="k">${esc(W.tp('ifc.' + sel + '.name'))} · ${esc(t('xr.inData'))}</div><p>${example(sel)}</p>
            <div class="chips">${KEYS.map(k => `<button type="button" class="chip btn" data-ifc="${k}" aria-pressed="${sel === k}">${esc(W.tp('ifc.' + k + '.name'))}</button>`).join('')}</div></div>` });
        slot.querySelectorAll('[data-ifc]').forEach(g => g.addEventListener('click', () => { st.sel = g.dataset.ifc; W.redraw(slot, draw, `.chips [data-ifc="${st.sel}"]`); }));
        slot.querySelector('[data-tbl]').addEventListener('click', () => { st.table = !st.table; W.redraw(slot, draw, '[data-tbl]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
