/* Sales Ops Manual · widget "fourFactors": the revenue identity for the selected industry, the growth of each factor
   in log points (they add up exactly), a computed finding and a what-if slider on the weakest factor.
   Chapters 1 and 4 (embed); Studio Revenue (full). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('fourFactors', {
    mount(slot, opts) {
      const st = { s: null };
      function draw() {
        const id = SO.identity({ per: opts.per || 'ytd', cmp: opts.cmp || 'pytd' });
        const mult = id.factors.filter(f => !f.additive), add = id.factors.filter(f => f.additive);
        const w = id.worst;
        if (st.s === null) st.s = Math.max(-.1, Math.min(.1, Math.round((w.d || 0) / .005) * .005));
        const width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40);
        const tiles = id.factors.map(f => `<button type="button" class="fac" data-f="${f.fid}" data-in="${esc(JSON.stringify(f.inputs1))}"><div class="k"><span>${esc(t('fac.' + f.k))}</span>${F.tex(f.sym)}</div><div class="v">${esc(Fmt.unit(f.v1, f.unit === 'eur2' ? 'eur' : f.unit))}</div><div class="d ${W.deltaCls(f.d)}">${Fmt.delta(f.d)}</div></button>`).join('');
        // log-point bars
        const rows = mult.map(f => ({ k: t('fac.' + f.k), v: f.log, fid: f.fid })).concat([{ k: id.additive ? t('fac.book') : t('fac.R'), v: id.additive ? mult.reduce((s, f) => s + f.log, 0) : id.lnR, tot: true }]);
        const lab = width < 520 ? 104 : 150, mx = Math.max(...rows.map(r => Math.abs(r.v)), 1e-6);
        const half = (width - lab - 100) / 2, z = lab + 50 + half, sc = half / mx, rh = 18, gap = 10;
        let svg = `<svg class="ch" viewBox="0 0 ${width} ${rows.length * (rh + gap) + 14}" role="img" aria-label="${esc(t('wg.ff.aria'))}"><line class="gr" x1="${z}" y1="0" x2="${z}" y2="${rows.length * (rh + gap) + 6}"/>`;
        rows.forEach((r, i) => {
          const y = 4 + i * (rh + gap) + (r.tot ? 8 : 0), wv = Math.abs(r.v) * sc, x = r.v >= 0 ? z : z - wv;
          if (r.tot) svg += `<line class="gr" x1="0" y1="${y - 8}" x2="${width}" y2="${y - 8}"/>`;
          svg += W.svgText(0, y + 13, r.k, r.tot ? 'lbl' : '');
          svg += `<rect x="${x.toFixed(1)}" y="${y}" width="${Math.max(1, wv).toFixed(1)}" height="${rh}" rx="1" style="fill:var(${r.v >= 0 ? '--pos' : '--neg'})"/>`;
          const tx = r.v >= 0 ? z + wv + 6 : z - wv - 6;
          svg += `<text x="${tx.toFixed(1)}" y="${y + 13}" class="lbl" text-anchor="${r.v >= 0 ? 'start' : 'end'}">${esc((r.v >= 0 ? '+' : '−') + Fmt.num(Math.abs(r.v) * 100, 2))}</text>`;
        });
        svg += '</svg>';
        const parts = mult.map(f => (f.log >= 0 ? '+ ' : '− ') + Fmt.num(Math.abs(f.log * 100), 2)).join(' ').replace(/^\+ /, '');
        const sumLog = mult.reduce((s, f) => s + f.log, 0);
        // finding
        const best = mult.slice().sort((a, b) => b.log - a.log)[0];
        const dR = id.d;
        const ins = App.md(id.additive ? 'wg.ff.insP' : (dR >= 0 ? 'wg.ff.insUp' : 'wg.ff.insDown'), {
          dR: `<b class="${W.deltaCls(dR)}">${Fmt.delta(dR)}</b>`, worst: `<b>${esc(t('fac.' + w.k))}</b>`, wd: `<b class="${W.deltaCls(w.d)}">${Fmt.delta(w.d)}</b>`,
          best: `<b>${esc(t('fac.' + best.k))}</b>`, bd: `<b class="${W.deltaCls(best.d)}">${Fmt.delta(best.d)}</b>`,
          svc: add.length ? `<b class="${W.deltaCls(add[0].d)}">${Fmt.delta(add[0].d)}</b>` : ''
        }) + ` <button type="button" class="fref" data-f="logDecomp" data-in="${esc(JSON.stringify(Object.fromEntries(mult.map((f, i) => ['abcd'[i], f.log]))))}" aria-label="${esc(I18N.p(F.get('logDecomp').name))}">ⓘ</button>`;
        // what-if: the weakest factor had changed by s instead of its actual change
        const R1w = id.additive ? (id.book1 * (1 + st.s) / (1 + w.d) + add[0].v1) : id.R1 * (1 + st.s) / (1 + w.d);
        const dW = R1w / id.R0 - 1;
        const cap = id.additive ? t('wg.ff.capP', { sum: Fmt.num(sumLog * 100, 2), pct: Fmt.delta(Math.exp(sumLog) - 1) }) : t('wg.ff.cap', { parts, sum: Fmt.num(sumLog * 100, 2), pct: Fmt.delta(Math.exp(sumLog) - 1) });
        const per = id.snapshot ? t('wg.ff.perSnap', { a: Fmt.month(id.m1), b: Fmt.month(id.m0) }) : t('wg.ff.per', { a: SO.label(opts.per || 'ytd'), b: SO.label(opts.cmp || 'pytd') });
        slot.innerHTML = W.card({
          title: t('wg.ff.title'), per, chips: [W.chipLive()],
          body: `<div class="factors${id.factors.length === 3 ? ' n3' : ''}">${tiles}</div>${svg}<div class="cap">${esc(cap)}</div><p class="insight">${ins}</p>
            <div class="ctrl"><label for="ff-${slot.dataset.i}">${esc(t('wg.ff.whatif', { f: t('fac.' + w.k) }))}</label><input id="ff-${slot.dataset.i}" type="range" min="-0.1" max="0.1" step="0.005" value="${st.s}"><output>${esc(t('wg.ff.out', { f: Fmt.delta(st.s), r: Fmt.delta(dW) }))}</output></div>`
        });
        const r = slot.querySelector('input[type=range]');
        r.addEventListener('input', () => { st.s = +r.value; const y = window.scrollY; draw(); window.scrollTo(0, y); slot.querySelector('input[type=range]').focus(); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
