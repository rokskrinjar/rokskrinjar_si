/* Sales Ops Manual · chapter 8 and Studio Pricing: leakyPipe, waterfall, seesaw, corridor, corridors. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const stepName = k => t('pr.step.' + k.replace('.', '_'));
  function groupLabel(g) {
    const P = State.preset;
    if (P === 'saas') return t('plan.' + (D.products[g.cat] ? D.products[g.cat].name : 'starter')) + ' · ' + t('size.' + ['S', 'M', 'L', 'KA'][g.sz]);
    if (P === 'projects') return t('cat.projects.' + D.cats[g.cat].key) + ' · ' + t('size.' + ['S', 'M', 'L', 'KA'][g.sz]);
    return t('cat.distribution.' + D.cats[g.cat].key) + ' · ' + t('seg.distribution.' + D.segments[g.seg]) + ' · ' + t('size.' + ['S', 'M', 'L', 'KA'][g.sz]);
  }
  App.groupLabel = groupLabel;

  // ---------------------------------------------------------------- the leaky pipe (per €100 of list price)
  W.register('leakyPipe', {
    mount(slot) {
      const wf = SO.waterfall(), k = 100 / wf.list, steps = wf.steps, narrow = W.width(slot) < 560;
      const inp = { pk: wf.pocket, pl: wf.list };
      let s;
      if (!narrow) {
        const w = 720, y = 60, x0 = 70, x1 = 650, n = steps.length, dx = (x1 - x0 - 80) / n;
        s = `<svg viewBox="0 0 ${w} 210" class="pipe" role="img" aria-label="${esc(t('pr.pipeAria'))}"><rect x="${x0}" y="${y - 14}" width="${x1 - x0}" height="28" rx="14" class="tube"/>`;
        s += `<text x="${x0 - 8}" y="${y - 22}" class="lbl">${esc(t('pr.list'))}</text><text x="${x0 - 8}" y="${y + 36}" class="big">€100</text>`;
        steps.forEach((st, i) => { const x = x0 + 60 + i * dx + dx / 2, v = st.v * k, drop = Math.min(70, 18 + v * 5);
          s += `<g role="button" tabindex="0" data-f="leak" data-in="${esc(JSON.stringify(inp))}"><path d="M${x} ${y + 14} q -6 ${drop * .55} 0 ${drop} q 6 ${-drop * .45} 0 ${-drop}" class="drip${st.vis ? '' : ' hid'}"/>
            <text x="${x}" y="${y + 36 + drop}" text-anchor="middle" class="neg">−€${esc(Fmt.num(v, 1))}</text>${W.lines(x, y + 52 + drop, W.wrap(stepName(st.k), 14).slice(0, 2), 'sm', 'middle', 12)}</g>`; });
        s += `<text x="${x1 + 8}" y="${y - 22}" class="lbl">${esc(t('pr.pocket'))}</text><text x="${x1 + 8}" y="${y + 36}" class="big">€${esc(Fmt.num(wf.pocket * k, 1))}</text></svg>`;
      } else {
        s = `<svg viewBox="0 0 360 ${100 + steps.length * 44}" class="pipe" role="img" aria-label="${esc(t('pr.pipeAria'))}"><rect x="150" y="30" width="28" height="${40 + steps.length * 44}" rx="14" class="tube"/><text x="140" y="24" text-anchor="end" class="lbl">${esc(t('pr.list'))} €100</text>`;
        steps.forEach((st, i) => { const y = 60 + i * 44, v = st.v * k, l = Math.min(24, 6 + v * 1.5); s += `<path d="M178 ${y} q ${l} -4 ${l + 6} 10 q -10 2 ${-l - 6} -6" class="drip${st.vis ? '' : ' hid'}"/><text x="214" y="${y + 4}" class="neg">−€${esc(Fmt.num(v, 1))}</text>${W.lines(214, y + 18, W.wrap(stepName(st.k), 22).slice(0, 2), 'sm', null, 12)}`; });
        s += `<text x="140" y="${84 + steps.length * 44}" text-anchor="end" class="lbl">${esc(t('pr.pocket'))} €${esc(Fmt.num(wf.pocket * k, 1))}</text></svg>`;
      }
      slot.innerHTML = `<figure class="dg">${s}<figcaption>${App.md('pr.pipeCap', { leak: F.num('leak', inp), inv: `<b>${Fmt.pct(wf.invoiceShare, 1)}</b>` })}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- price waterfall (totals, by customer size)
  W.register('waterfall', {
    mount(slot) {
      const st = { sz: null };
      function draw() {
        const wf = SO.waterfall({ size: st.sz }), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), narrow = width < 480;
        const lab = narrow ? 104 : 170, x0 = lab + 6, x1 = width - (narrow ? 66 : 86), sc = (x1 - x0) / wf.list, rh = 22, gap = 8;
        const bars = [{ k: 'list', v: wf.list, tot: true }].concat(wf.steps).concat([{ k: 'pocket', v: wf.pocket, tot: true, end: true }]);
        let s = `<svg class="ch" viewBox="0 0 ${width} ${bars.length * (rh + gap) + 6}" role="img" aria-label="${esc(t('pr.wfAria'))}">`, cum = wf.list, y = 4;
        bars.forEach(b => {
          const name = b.k === 'list' ? t('pr.list') : b.k === 'pocket' ? t('pr.pocket') : stepName(b.k);
          s += W.lines(0, y + 15, narrow ? W.wrap(name, 15).slice(0, 2) : [name], b.tot ? 'lbl' : '', null, 11);
          if (b.tot) { s += `<rect x="${x0}" y="${y}" width="${(b.v * sc).toFixed(1)}" height="${rh}" style="fill:var(${b.end ? '--ac' : '--q3'})"/><text x="${(x0 + b.v * sc + 6).toFixed(1)}" y="${y + 15}" class="lbl">${esc(Fmt.eurK(b.v))}</text>`; }
          else { const a = x0 + (cum - b.v) * sc; s += `<rect x="${a.toFixed(1)}" y="${y}" width="${Math.max(1, b.v * sc).toFixed(1)}" height="${rh}" style="fill:var(--neg)${b.vis ? '' : ';opacity:.55'}"/><text x="${(a - 6).toFixed(1)}" y="${y + 15}" text-anchor="end" class="neg">−${esc(Fmt.eurK(b.v))}</text>`; if (b.as) s += `<text x="${(x0 + cum * sc + 6).toFixed(1)}" y="${y + 15}" class="sm">${esc(t('ui.asShort'))}</text>`; cum -= b.v; }
          y += rh + gap;
        });
        s += '</svg>';
        const seg = `<div class="seg" role="group" aria-label="${esc(t('prof.size'))}"><button type="button" data-sz="" aria-pressed="${st.sz == null}">${esc(t('bd.all'))}</button>${['S', 'M', 'L', 'KA'].map((z, i) => `<button type="button" data-sz="${i}" aria-pressed="${st.sz === i}">${esc(z)}</button>`).join('')}</div>`;
        slot.innerHTML = W.card({ title: t('pr.wfTitle'), per: State.preset === 'saas' ? t('cu.perArr', { m: Fmt.month(35) }) : SO.label('l12'), chips: [W.chipLive(), W.chipAs(), seg],
          body: `${s}<div class="legend"><span><i style="background:var(--neg)"></i>${esc(t('pr.lgVis'))}</span><span><i style="background:var(--neg);opacity:.55"></i>${esc(t('pr.lgHid'))}</span><span><i style="background:var(--ac)"></i>${esc(t('pr.pocket'))}</span></div>
            <p class="insight">${App.md('pr.wfIns', { leak: F.num('leak', { pk: wf.pocket, pl: wf.list }), inv: `<b>${Fmt.pct(wf.invoiceShare, 1)}</b>`, hid: `<b>${Fmt.pct(wf.leak - wf.invoiceShare, 1)}</b>`, real: F.num('priceReal', { R: wf.net, Lp: wf.list }) })}</p>` });
        slot.querySelectorAll('[data-sz]').forEach(b => b.addEventListener('click', () => { st.sz = b.dataset.sz === '' ? null : +b.dataset.sz; W.redraw(slot, draw, `[data-sz="${b.dataset.sz}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- the seesaw: discount against volume
  W.register('seesaw', {
    mount(slot) {
      const gmR = (() => { let r = 0, g = 0; for (let m = 24; m <= 35; m++) { r += D.cube.total[m]; g += D.cube.totalGM[m]; } return g / r; })();
      const st = { m: Math.round(gmR * 100) / 100, d: .05, p: .01 };
      function draw() {
        const dv = SO.breakEven(st.d, st.m), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 220, x0 = 40, x1 = width - 10, dmax = .2, vmax = 1.5;
        // seesaw picture
        const tilt = Math.max(-14, Math.min(14, (Math.min(dv, 1.5) - st.d) * 18));
        let see = `<svg viewBox="0 0 360 120" class="seesaw" role="img" aria-label="${esc(t('pr.seeAria'))}"><path d="M165 104 L180 78 L195 104 Z" class="fulc"/><g transform="rotate(${tilt.toFixed(1)} 180 78)"><rect x="40" y="72" width="280" height="8" rx="3" class="plank"/>
          <rect x="52" y="${72 - 10 - st.d * 160}" width="44" height="${10 + st.d * 160}" class="wt d"/><rect x="264" y="${72 - 10 - Math.min(dv, 1.5) * 26}" width="44" height="${10 + Math.min(dv, 1.5) * 26}" class="wt v"/></g>
          <text x="74" y="116" text-anchor="middle" class="sm">${esc(t('pr.seeD', { d: Fmt.pct(st.d, 0) }))}</text><text x="286" y="116" text-anchor="middle" class="sm">${esc(t('pr.seeV', { v: isFinite(dv) ? '+' + Fmt.pct(dv, 0) : '∞' }))}</text></svg>`;
        // break-even curves
        const X = d => x0 + (x1 - x0) * d / dmax, Y = v => 8 + (1 - Math.min(vmax, v) / vmax) * (H - 36);
        let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('pr.beAria'))}">`;
        [0, .5, 1, 1.5].forEach(v => { s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end" class="sm">${v * 100}</text>`; });
        [0, .05, .1, .15, .2].forEach(d => { s += `<text x="${X(d)}" y="${H - 10}" text-anchor="middle" class="sm">${Math.round(d * 100)}</text>`; });
        const curve = (m, cls, lab) => { let p = ''; for (let d = 0; d <= dmax; d += .0025) { if (d >= m * .95) break; const v = SO.breakEven(d, m); if (v > vmax) { p += 'L' + X(d).toFixed(1) + ' ' + Y(vmax).toFixed(1); break; } p += (d ? 'L' : 'M') + X(d).toFixed(1) + ' ' + Y(v).toFixed(1); } return `<path d="${p}" class="${cls}"/>` + (lab ? `<text x="${x1 - 2}" y="${Y(Math.min(vmax, SO.breakEven(dmax, m))) + (SO.breakEven(dmax, m) > vmax ? 14 : -6)}" text-anchor="end" class="sm">${esc(lab)}</text>` : ''); };
        [.3, .4, .5].forEach(m => { s += curve(m, 'bec', t('pr.mLabel', { m: Math.round(m * 100) })); });
        s += curve(st.m, 'bec you', '');
        if (isFinite(dv) && dv <= vmax) s += `<circle cx="${X(st.d)}" cy="${Y(dv)}" r="5" fill="var(--accent)"/><text x="${X(st.d) + 8}" y="${Y(dv) - 6}" class="lbl">+${esc(Fmt.pct(dv, 0))}</text>`;
        s += '</svg>';
        const pr = SO.priceRise(st.p, st.m);
        slot.innerHTML = W.card({ title: t('pr.seeTitle'), per: t('pr.seePer', { m: Fmt.pct(gmR, 1) }), chips: [W.chipLive()],
          body: `${see}${s}<div class="legend"><span><i style="background:var(--accent)"></i>${esc(t('pr.yourM', { m: Fmt.pct(st.m, 0) }))}</span><span><i style="background:var(--q4)"></i>${esc(t('pr.otherM'))}</span><span>${esc(t('pr.beAxis'))}</span></div>
            <div class="ctrl"><label for="ss-m-${slot.dataset.i}">${esc(t('pr.margin'))}</label><input id="ss-m-${slot.dataset.i}" type="range" min="0.1" max="0.7" step="0.01" value="${st.m}" data-k="m"><output>${Fmt.pct(st.m, 0)}</output>
              <label for="ss-d-${slot.dataset.i}">${esc(t('pr.disc'))}</label><input id="ss-d-${slot.dataset.i}" type="range" min="0" max="0.2" step="0.005" value="${st.d}" data-k="d"><output>${Fmt.pct(st.d, 1)}</output>
              <label for="ss-p-${slot.dataset.i}">${esc(t('pr.rise'))}</label><input id="ss-p-${slot.dataset.i}" type="range" min="0" max="0.1" step="0.005" value="${st.p}" data-k="p"><output>${Fmt.pct(st.p, 1)}</output></div>
            <p class="insight">${App.md('pr.seeIns', { d: Fmt.pct(st.d, 1), m: Fmt.pct(st.m, 0), v: F.num('breakEven', { d: st.d, m: st.m }, isFinite(dv) ? '+' + Fmt.pct(dv, 0) : '∞', { noBadge: true }), p: Fmt.pct(st.p, 1), l: F.num('priceRise', { p: st.p, m: st.m }, Fmt.pct(pr, 1), { noBadge: true }) })}</p>` });
        slot.querySelectorAll('[data-k]').forEach(r => r.addEventListener('input', () => { st[r.dataset.k] = +r.value; W.redraw(slot, draw, `[data-k="${r.dataset.k}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- one price corridor
  W.register('corridor', {
    mount(slot) {
      const C = SO.corridors(), big = C.groups.slice().sort((a, b) => b.list - a.list).slice(0, 6), st = { g: big[0].key };
      function draw() {
        const cd = SO.corridorDots(st.g), g = cd.g, dots = cd.dots.filter(d => d.list > 0), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 240, x0 = 44, x1 = width - 10;
        const lmin = Math.log(Math.max(1, Math.min(...dots.map(d => d.list)))), lmax = Math.log(Math.max(...dots.map(d => d.list)) + 1);
        const rlo = Math.max(0, Math.min(g.q10 - .08, ...dots.map(d => d.r)) - .02), rhi = Math.min(1.05, Math.max(g.q90 + .05, ...dots.map(d => d.r)) + .02);
        const X = l => x0 + (x1 - x0) * (Math.log(Math.max(1, l)) - lmin) / (lmax - lmin || 1), Y = r => 8 + (1 - (r - rlo) / (rhi - rlo)) * (H - 34);
        let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('pr.corAria'))}"><rect x="${x0}" y="${Y(g.q90)}" width="${x1 - x0}" height="${Y(g.q10) - Y(g.q90)}" class="band"/>`;
        for (let r = Math.ceil(rlo * 20) / 20; r <= rhi; r += .05) s += `<text x="${x0 - 6}" y="${Y(r) + 4}" text-anchor="end" class="sm">${Math.round(r * 100)}</text>`;
        s += `<line x1="${x0}" x2="${x1}" y1="${Y(g.med)}" y2="${Y(g.med)}" class="ax"/><text x="${x1}" y="${Y(g.med) - 4}" text-anchor="end" class="sm">${esc(t('pr.median'))}</text><text x="${x1}" y="${Y(g.q10) + 12}" text-anchor="end" class="sm">${esc(t('pr.lower'))}</text><text x="${x1}" y="${Y(g.q90) - 4}" text-anchor="end" class="sm">${esc(t('pr.upper'))}</text>`;
        dots.forEach(d => { s += `<circle cx="${X(d.list).toFixed(1)}" cy="${Y(d.r).toFixed(1)}" r="3.2" class="${d.r < g.q10 ? 'dot bad' : 'dot'}" data-prof="cust:${d.cust}" role="button" tabindex="-1"/>`; });
        s += `<text x="${x0}" y="${H - 6}" class="sm">${esc(t('pr.corX'))}</text></svg>`;
        const below = dots.filter(d => d.r < g.q10);
        const sel = `<label class="sel">${esc(t('pr.group'))} <select data-g>${big.map(x => `<option value="${x.key}"${x.key === st.g ? ' selected' : ''}>${esc(groupLabel(x))}</option>`).join('')}</select></label>`;
        slot.innerHTML = W.card({ title: t('pr.corTitle'), per: groupLabel(g), chips: [W.chipLive()],
          body: `<div class="bd-top">${sel}</div>${s}<div class="legend"><span><i class="band-i"></i>${esc(t('pr.lgBand'))}</span><span><i style="background:var(--neg);border-radius:50%"></i>${esc(t('pr.lgBelow'))}</span></div>
            <p class="insight">${App.md('pr.corIns', { n: `<b>${Fmt.int(below.length)}</b>`, of: Fmt.int(dots.length), lo: F.num('corridorFlag', { p: g.q10 - .01, q: g.q10 }, Fmt.pct(g.q10, 0)), med: `<b>${Fmt.pct(g.med, 0)}</b>` })}</p>` });
        slot.querySelector('[data-g]').addEventListener('change', e => { st.g = +e.target.value; W.redraw(slot, draw, '[data-g]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- leakage table, by seller, and the "raise to the corridor" simulator
  W.register('corridors', {
    mount(slot, opts) {
      const full = opts.mode === 'full';
      const st = { e: State.a('elasticity'), view: 'rep' };
      function draw() {
        const C = SO.corridors(), m = (() => { let r = 0, g = 0; for (let k = 24; k <= 35; k++) { r += D.cube.total[k]; g += D.cube.totalGM[k]; } return g / r; })();
        const dp = C.listFlag ? C.gainToQ10 / C.listFlag : 0, lostVol = Math.min(1, -st.e * dp), gain = C.gainToQ10, lost = lostVol * C.listFlag * (1 - dp) * m;
        const groups = C.groups.slice(0, full ? 20 : 8).map(g => `<tr><td>${esc(groupLabel(g))}</td><td class="r">${Fmt.pct(g.q10, 0)} · ${Fmt.pct(g.med, 0)} · ${Fmt.pct(g.q90, 0)}</td><td class="r">${Fmt.pct(g.flagged / g.n, 0)}</td><td class="r">${F.num('leakMoney', { L: g.leak, n: g.flagged })}</td></tr>`).join('');
        const list = st.view === 'rep' ? C.byRep.slice(0, full ? 25 : 8).map(x => `<tr><td>${App.profLink('rep', x.rep, D.reps[x.rep].name)}</td><td class="r">${Fmt.eurK(x.v)}</td></tr>`).join('')
          : C.byCust.slice(0, full ? 25 : 8).map(x => `<tr><td>${App.profLink('cust', x.cust, D.customers[x.cust].name)}</td><td class="r">${Fmt.eurK(x.v)}</td></tr>`).join('');
        const seg = `<div class="seg" role="group" aria-label="${esc(t('pr.byWhat'))}"><button type="button" data-v="rep" aria-pressed="${st.view === 'rep'}">${esc(t('pr.byRep'))}</button><button type="button" data-v="cust" aria-pressed="${st.view === 'cust'}">${esc(t('pr.byCust'))}</button></div>`;
        slot.innerHTML = W.card({ title: t('pr.corsTitle'), per: t('pr.corsPer', { n: Fmt.int(C.flagged), s: Fmt.pct(C.share, 1) }), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('pr.leakTot'))}</span></div><div class="v">${F.num('leakMoney', { L: C.leak, n: C.flagged })}</div><div class="cap">${esc(t('pr.leakTotSub'))}</div></div>
              <div class="fac kpi"><div class="k"><span>${esc(t('pr.gain'))}</span></div><div class="v pos">+${Fmt.eurK(gain)}</div><div class="cap">${esc(t('pr.gainSub'))}</div></div>
              <div class="fac kpi"><div class="k"><span>${esc(t('pr.risk'))}</span></div><div class="v neg">−${Fmt.eurK(lost)}</div><div class="cap">${esc(t('pr.riskSub', { v: Fmt.pct(lostVol, 1) }))}</div></div></div>
            <div class="ctrl"><label for="cr-e-${slot.dataset.i}">${esc(t('as.elasticity'))}</label><input id="cr-e-${slot.dataset.i}" type="range" min="-3" max="0" step="0.05" value="${st.e}" data-e><output>${Fmt.num(st.e, 2)}</output></div>
            <div class="split" style="margin-top:14px"><div><div class="dr-t">${esc(t('pr.groups'))}</div><div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('pr.group'))}</th><th class="r">${esc(t('pr.corr3'))}</th><th class="r">${esc(t('pr.flagged'))}</th><th class="r">${esc(t('pr.leakCol'))}</th></tr></thead><tbody>${groups}</tbody></table></div></div>
              <div><div class="bd-top">${seg}</div><table class="tbl"><thead><tr><th>${esc(t(st.view === 'rep' ? 'cu.seller' : 'cu.customer'))}</th><th class="r">${esc(t('pr.leakCol'))}</th></tr></thead><tbody>${list}</tbody></table></div></div>
            <p class="insight">${App.md('pr.corsIns', { g: `<b>${Fmt.eurK(gain)}</b>`, l: `<b>${Fmt.eurK(lost)}</b>`, net: `<b class="${gain - lost >= 0 ? 'pos' : 'neg'}">${Fmt.eurK(gain - lost)}</b>`, r: C.byRep[0] ? App.profLink('rep', C.byRep[0].rep, D.reps[C.byRep[0].rep].name) : '–' })}</p>` });
        const e = slot.querySelector('[data-e]'); e.addEventListener('input', () => { st.e = +e.value; W.redraw(slot, draw, '[data-e]'); });
        slot.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { st.view = b.dataset.v; W.redraw(slot, draw, `[data-v="${st.view}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
