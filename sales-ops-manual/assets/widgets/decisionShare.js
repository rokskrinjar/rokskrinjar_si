/* Sales Ops Manual · widget "decisionShare": hours per week on each of the eight functions → share of time on decisions.
   Defaults are the assumption hFn (panel ⚙); the sliders are a what-if that can be saved back as the assumption. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('decisionShare', {
    mount(slot) {
      const st = { h: State.a('hFn').slice() };
      function draw() {
        const h = st.h, tot = h.reduce((a, b) => a + b, 0), hd = h[0] + h[1] + h[2] + h[3], s = SO.sdec(h);
        const saved = JSON.stringify(h) === JSON.stringify(State.a('hFn'));
        const w = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), bw = Math.max(1, w);
        let x = 0, bar = `<svg class="ch" viewBox="0 0 ${bw} 46" role="img" aria-label="${esc(t('wg.ds.aria'))}">`;
        h.forEach((v, i) => { const ww = tot ? v / tot * bw : 0; bar += `<rect x="${x.toFixed(1)}" y="4" width="${Math.max(0, ww - 1).toFixed(1)}" height="22" style="fill:var(${i < 4 ? '--ac' : '--q3'})"/>`; if (ww > 18) bar += `<text x="${(x + ww / 2).toFixed(1)}" y="19" text-anchor="middle" style="fill:var(${i < 4 ? '--paper' : '--ink'});font-size:11px">${i + 1}</text>`; x += ww; });
        bar += `<line x1="${bw / 2}" y1="0" x2="${bw / 2}" y2="30" class="ax" stroke-dasharray="3 2"/><text x="${bw / 2}" y="42" text-anchor="middle" class="sm">${esc(t('wg.ds.half'))}</text></svg>`;
        const rows = h.map((v, i) => `<label for="ds-${i}-${slot.dataset.i}"><span class="no">${i + 1}</span> ${esc(t('fn.' + (i + 1) + '.name'))}</label><input id="ds-${i}-${slot.dataset.i}" type="range" min="0" max="20" step="0.5" value="${v}" data-h="${i}"><output>${Fmt.num(v, 1)} h</output>`).join('');
        slot.innerHTML = W.card({ title: t('wg.ds.title'), per: t('wg.ds.per', { h: Fmt.num(tot, 1) }), chips: [W.chipAs()],
          body: `<div class="ds-res"><div class="big">${F.num('sdec', { hd, ht: tot })}</div><div>${App.md(s < .5 ? 'wg.ds.low' : 'wg.ds.ok', { hd: Fmt.num(hd, 1), ht: Fmt.num(tot, 1) })}</div></div>${bar}
            <div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('wg.ds.design'))}</span><span><i style="background:var(--q3)"></i>${esc(t('wg.ds.run'))}</span></div>
            <div class="ctrl ds">${rows}</div>
            <div class="acts"><button type="button" class="ib" data-save ${saved ? 'disabled' : ''}>${esc(t('wg.ds.save'))}</button><button type="button" class="ib" data-def>${esc(t('wg.ds.def'))}</button></div>` });
        slot.querySelectorAll('[data-h]').forEach(r => r.addEventListener('input', () => { st.h[+r.dataset.h] = +r.value; W.redraw(slot, draw, `[data-h="${r.dataset.h}"]`); }));
        slot.querySelector('[data-save]').addEventListener('click', () => { State.setA('hFn', st.h.slice()); App.toast(t('wg.ds.saved')); });
        slot.querySelector('[data-def]').addEventListener('click', () => { st.h = State.aDefault('hFn').slice(); W.redraw(slot, draw, '[data-def]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
