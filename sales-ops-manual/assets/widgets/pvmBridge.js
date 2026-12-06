/* Sales Ops Manual · widget "pvmBridge": the revenue bridge from the comparison period to this period. Distribution: price,
   volume, mix, new and lost customers. SaaS: ARR new, expansion, contraction, churn. Projects: deal count, deal size, service.
   Horizontal waterfall (readable on phones); totals in IBCS grey (previous = light, actual = dark), steps green/red.
   The axis does not start at zero: the totals carry a break mark. Chapter 4; Studio Revenue. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('pvmBridge', {
    mount(slot, opts) {
      const st = { per: opts.per || 'ytd' };
      function draw() {
        const cmp = st.per === 'l12' ? 'p12' : 'pytd';
        const br = SO.bridge({ per: st.per, cmp }), P = State.preset;
        const width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), narrow = width < 480;
        const lab = narrow ? 96 : 150, right = narrow ? 64 : 84, x0 = lab + 6, x1 = width - right;
        let cum = br.R0; const pts = [br.R0];
        br.bars.forEach(b => { if (!b.tot) { cum += b.v; pts.push(cum); } });
        const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || hi * .05;
        const floor = Math.max(0, lo - span * .9), sc = (x1 - x0) / (hi + span * .15 - floor), X = v => x0 + (v - floor) * sc;
        const rh = 24, gap = 9; let y = 6; cum = br.R0;
        let s = `<svg class="ch" viewBox="0 0 ${width} ${br.bars.length * (rh + gap) + 10}" role="group" aria-label="${esc(t('br.aria'))}">`;
        br.bars.forEach((b, i) => {
          const name = t('br.' + br.kind + '.' + b.k, { a: SO.label(cmp), b: SO.label(st.per), ma: Fmt.month(br.m0 || 0), mb: Fmt.month(br.m1 || 0) });
          s += `<g role="button" tabindex="0" data-f="${b.fid}" data-in="${esc(JSON.stringify(b.inputs))}" aria-label="${esc(name + ': ' + Fmt.eurK(b.v))}">`;
          s += W.lines(0, y + 16, narrow ? W.wrap(name, 15).slice(0, 2).map((l, k, a) => l) : [name], b.tot ? 'lbl' : '', null, 11);
          if (b.tot) {
            const xe = X(b.v);
            s += `<rect x="${x0}" y="${y}" width="${(xe - x0).toFixed(1)}" height="${rh}" style="fill:var(${i === 0 ? '--py' : '--ac'})"/>`;
            s += `<path d="M${x0 + 10} ${y - 1} l4 ${rh / 2 + 1} l-4 ${rh / 2 + 1}" class="brk"/>`;
            s += `<text x="${(xe + 6).toFixed(1)}" y="${y + 16}" class="lbl">${esc(Fmt.eurK(b.v))}</text>`;
            cum = b.v;
          } else {
            const a = X(cum), c = X(cum + b.v), xs = Math.min(a, c), w = Math.max(1, Math.abs(c - a));
            s += `<line x1="${a.toFixed(1)}" x2="${a.toFixed(1)}" y1="${y - gap}" y2="${y}" class="ax"/>`;
            const good = b.k === 'lost' || b.k === 'churn' || b.k === 'contraction' ? b.v >= 0 : b.v >= 0;
            s += `<rect x="${xs.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${rh}" style="fill:var(${good ? '--pos' : '--neg'})"/>`;
            const tx = b.v >= 0 ? xs + w + 6 : xs - 6;
            s += `<text x="${tx.toFixed(1)}" y="${y + 16}" text-anchor="${b.v >= 0 ? 'start' : 'end'}" class="${b.v >= 0 ? 'pos' : 'neg'}">${b.v >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(b.v)))}</text>`;
            cum += b.v;
          }
          s += '</g>'; y += rh + gap;
        });
        s += '</svg>';
        const B = k => (br.bars.find(x => x.k === k) || { v: 0 }).v, sg = v => `<b class="${v >= 0 ? 'pos' : 'neg'}">${v >= 0 ? '+' : '−'}${Fmt.eurK(Math.abs(v))}</b>`;
        const d = br.R1 / br.R0 - 1;
        let ins;
        if (br.kind === 'pvm') ins = App.md('br.ins.pvm', { d: `<b class="${W.deltaCls(d)}">${Fmt.delta(d)}</b>`, p: sg(B('price')), v: sg(B('volume')), m: sg(B('mix')), n: sg(B('new')), l: sg(B('lost')), share: F.num('share', { x: -B('lost'), n: B('new') }, Fmt.pct(B('new') ? -B('lost') / B('new') : 0, 0)) });
        else if (br.kind === 'arr') ins = App.md('br.ins.arr', { d: `<b class="${W.deltaCls(d)}">${Fmt.delta(d)}</b>`, n: sg(B('new')), e: sg(B('expansion')), c: sg(B('contraction') + B('churn')), nrr: F.num('nrr', br.bars[2].inputs), grr: F.num('grr', br.bars[3].inputs) });
        else ins = App.md('br.ins.deal', { d: `<b class="${W.deltaCls(d)}">${Fmt.delta(d)}</b>`, c: sg(B('count')), z: sg(B('size')), s: sg(B('service')) });
        const perSel = `<div class="seg" role="group" aria-label="${esc(t('ui.period'))}"><button type="button" data-per="ytd" aria-pressed="${st.per === 'ytd'}">${esc(t('ui.ytd'))}</button><button type="button" data-per="l12" aria-pressed="${st.per === 'l12'}">${esc(t('ui.last12'))}</button></div>`;
        slot.innerHTML = W.card({ title: t('br.title.' + br.kind), per: br.kind === 'arr' ? t('br.perSnap', { a: Fmt.month(br.m0), b: Fmt.month(br.m1) }) : t('wg.ff.per', { a: SO.label(st.per), b: SO.label(cmp) }), chips: [W.chipLive(), perSel],
          body: `${s}<div class="legend"><span><i style="background:var(--py)"></i>${esc(t('br.lgPrev'))}</span><span><i style="background:var(--ac)"></i>${esc(t('br.lgAct'))}</span><span><i style="background:var(--pos)"></i>${esc(t('br.lgUp'))}</span><span><i style="background:var(--neg)"></i>${esc(t('br.lgDown'))}</span><span>${esc(t('br.lgBreak'))}</span></div><p class="insight">${ins}</p>` });
        slot.querySelectorAll('[data-per]').forEach(b => b.addEventListener('click', () => { st.per = b.dataset.per; W.redraw(slot, draw, `[data-per="${st.per}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
