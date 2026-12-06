/* Sales Ops Manual · widget "objective": gross margin, cost of selling and sales profit per year, the value of the
   machine at discount rate δ, and the seller-time constraint. Chapter 1 (embed); Studio Home (full). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('objective', {
    mount(slot, opts) {
      const st = { delta: State.a('delta'), T: 5 };
      const years = [['y1', 'p12'], ['y2', null], ['l12', 'p12']].map(([k]) => ({ k, o: SO.objective({ per: k }) }));
      const last = years[2].o, prev = SO.objective({ per: 'p12' });
      function bars(width) {
        const lab = width < 520 ? 92 : 128, right = width < 520 ? 78 : 104, x0 = lab, x1 = width - right;
        const mx = Math.max(...years.map(y => y.o.gm)) || 1, sc = (x1 - x0) / mx, rh = 30, gap = 14, top = 8;
        let s = `<svg class="ch" viewBox="0 0 ${width} ${top + years.length * (rh + gap) + 6}" role="img" aria-label="${esc(t('wg.obj.aria'))}">`;
        years.forEach((y, i) => {
          const yy = top + i * (rh + gap), p = Math.max(0, y.o.profit), c = y.o.csell;
          const lbl = y.k === 'l12' ? t('ui.last12') : String(D.meta.months[D.meta.periods[y.k][1]].y);
          s += W.svgText(0, yy + rh / 2 + 4, lbl, i === 2 ? 'lbl' : '');
          s += `<rect x="${x0}" y="${yy}" width="${(p * sc).toFixed(1)}" height="${rh}" style="fill:var(--ac)"/>`;
          s += `<rect x="${(x0 + p * sc).toFixed(1)}" y="${yy}" width="${(c * sc).toFixed(1)}" height="${rh}" style="fill:var(--q2)"/>`;
          if (p * sc > 70) s += `<text x="${x0 + 8}" y="${yy + rh / 2 + 4}" style="fill:var(--paper);font-weight:600">${esc(Fmt.eurK(p))}</text>`;
          if (c * sc > 70) s += `<text x="${(x0 + p * sc + 8).toFixed(1)}" y="${yy + rh / 2 + 4}" style="fill:var(--ink)">${esc(Fmt.eurK(c))}</text>`;
          s += `<text x="${width}" y="${yy + rh / 2 + 4}" text-anchor="end" class="sm">${esc(t('wg.obj.cosShort', { v: Fmt.pct(y.o.cos, 1) }))}</text>`;
        });
        return s + '</svg>';
      }
      function draw() {
        const width = W.width(slot);
        const pv = F.calc('obj', { GM: last.gm, C: last.csell, delta: st.delta, T: st.T });
        const util = last.hAvail ? last.hReq / last.hAvail : 0;
        const dP = prev.profit ? last.profit / prev.profit - 1 : null;
        const tbl = `<table class="kv"><tbody>
          <tr><td>${esc(t('wg.obj.gm'))}</td><td>${F.num('gm', { R: last.net, COGS: last.net - last.gm })}</td></tr>
          <tr><td>− ${esc(t('wg.obj.pay', { n: Fmt.num(last.fte, 1) }))}</td><td>${F.num('payroll', { n: last.fte, c: State.a('repCost') })}</td></tr>
          ${D.meta.preset !== 'saas' ? `<tr><td>− ${esc(t('wg.obj.travel', { n: Fmt.int(last.visits) }))}</td><td>${F.num('travelCost', { V: last.visits, c: State.a('cTravel') })}</td></tr>` : ''}
          <tr><td>− ${esc(t('wg.obj.chan'))}</td><td>${F.num('chanCost', { O: last.orders, c: last.orders ? last.channel / last.orders : 0 })}</td></tr>
          <tr class="tot"><td>= ${esc(t('wg.obj.profit'))}</td><td>${F.num('profitSell', { GM: last.gm, C: last.csell })}</td></tr></tbody></table>`;
        const cap = `<div class="bars-h">
          <div class="row"><span>${esc(t('wg.obj.hReq'))}</span><span class="bar"><i style="width:${Math.min(100, util * 100).toFixed(1)}%;background:var(--ac)"></i></span><span class="v">${F.num('hReq', { V: last.visits, tau: State.a('tau'), theta: last.visits ? last.hReq / last.visits - State.a('tau') : 0 })}</span></div>
          <div class="row"><span>${esc(t('wg.obj.hAvail'))}</span><span class="bar"><i style="width:100%;background:var(--q2)"></i></span><span class="v">${F.num('hAvail', { n: last.fieldFte, h: State.a('h'), u: State.a('u') })}</span></div></div>`;
        slot.innerHTML = W.card({
          title: t('wg.obj.title'), per: t('wg.obj.per'), chips: [W.chipLive(), W.chipAs()],
          body: `${bars(width - (width < 520 ? 28 : 40))}
            <div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('wg.obj.profit'))}</span><span><i style="background:var(--q2)"></i>${esc(t('wg.obj.csell'))}</span><span>${esc(t('wg.obj.barNote'))}</span></div>
            <p class="insight">${App.md(dP == null ? 'wg.obj.ins0' : dP >= 0 ? 'wg.obj.insUp' : 'wg.obj.insDown', { p: F.num('profitSell', { GM: last.gm, C: last.csell }), d: `<b class="${W.deltaCls(dP)}">${Fmt.delta(dP)}</b>`, cos: `<b>${Fmt.pct(last.cos, 1)}</b>` })}</p>
            <div class="split" style="margin-top:18px"><div><div class="dr-t">${esc(t('wg.obj.lastYear', { per: SO.label('l12') }))}</div>${tbl}</div>
            <div><div class="dr-t">${esc(t('wg.obj.capacity'))}</div>${cap}<p class="cap">${App.md(util > 1 ? 'wg.obj.capOver' : 'wg.obj.capOk', { u: F.num('util', { Hr: last.hReq, Ha: last.hAvail }) })}</p></div></div>
            <div class="ctrl"><label for="ob-d-${slot.dataset.i}">${esc(t('wg.obj.delta'))}</label><input id="ob-d-${slot.dataset.i}" type="range" min="0" max="0.2" step="0.005" value="${st.delta}" data-k="delta"><output>${Fmt.pct(st.delta, 1)}</output>
              <label for="ob-t-${slot.dataset.i}">${esc(t('wg.obj.years'))}</label><input id="ob-t-${slot.dataset.i}" type="range" min="1" max="10" step="1" value="${st.T}" data-k="T"><output>${st.T}</output>
              <span>${esc(t('wg.obj.value'))}</span><span></span><output>${F.num('obj', { GM: last.gm, C: last.csell, delta: st.delta, T: st.T })}</output></div>`
        });
        slot.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('input', () => { st[r.dataset.k] = +r.value; const y = window.scrollY; draw(); window.scrollTo(0, y); const n = slot.querySelector(`[data-k="${r.dataset.k}"]`); n && n.focus(); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
