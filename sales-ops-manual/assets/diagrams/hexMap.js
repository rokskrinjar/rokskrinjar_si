/* Sales Ops Manual · diagram "hexMap": the invented country (D.geo) with its 12 regions, customer density and branches. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('hexMap', {
    mount(slot, opts) {
      const g = D.geo, vb = [g.viewBox[0] - 14, g.viewBox[1] - 6, g.viewBox[2] + 28, g.viewBox[3] + 12];
      const ramp = ['--q1', '--q2', '--q1', '--q3', '--q2', '--q1', '--q2', '--q3', '--q1', '--q2', '--q3', '--q2'];
      // colour regions so that neighbours differ: greedy by region id order
      const neigh = g.regions.map(() => new Set());
      g.cells.forEach(a => g.cells.forEach(b => { if (a.reg !== b.reg && Math.hypot(a.x - b.x, a.y - b.y) < g.hexR * 1.9) neigh[a.reg].add(b.reg); }));
      const shade = []; const pal = ['--q1', '--q2', '--q3'];
      g.regions.forEach((r, i) => { const used = new Set([...neigh[i]].map(j => shade[j]).filter(Boolean)); shade[i] = pal.find(p => !used.has(p)) || ramp[i]; });
      let s = `<svg viewBox="${vb.join(' ')}" role="img" aria-label="${esc(t('cover.mapAria', { n: g.regions.length }))}">`;
      g.cells.forEach(c => { s += `<polygon points="${SOGeo.hexPoints(c, g.hexR, .5)}" style="fill:var(${shade[c.reg]})"/>`; });
      // one dot per ~N active customers, placed at customer coordinates
      const act = D.customers.filter(c => c.status !== 'lost');
      const step = Math.max(1, Math.round(act.length / 420));
      act.forEach((c, i) => { if (i % step === 0) s += `<circle cx="${c.x}" cy="${c.y}" r="1.1" class="hx-dot"/>`; });
      (D.branches || []).forEach(b => { s += `<rect x="${b.x - 3.4}" y="${b.y - 3.4}" width="6.8" height="6.8" rx="1.3" class="hx-branch"/>`; });
      if (!opts || opts.labels !== false) g.regions.forEach(r => { s += `<text x="${r.x}" y="${r.y - 6}" text-anchor="middle">${esc(r.name)}</text>`; });
      s += '</svg>';
      const branches = D.branches && D.branches.length;
      slot.innerHTML = `<div class="hexmap">${s}<div class="hexcap">${branches ? `<span><svg width="10" height="10" aria-hidden="true"><rect x="1" y="1" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>${esc(t('cover.branch'))}</span>` : ''}<span><svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="2" fill="currentColor"/></svg>${esc(t('cover.dots', { n: step }))}</span><span>${esc(t('cover.mapCap', { n: g.regions.length }))}</span></div></div>`;
      return { destroy() { } };
    }
  });
})();
