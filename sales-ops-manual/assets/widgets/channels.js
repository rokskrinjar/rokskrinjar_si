/* Sales Ops Manual · chapter 10 and Studio Channels: solarSystem, cts (cost to serve + routine-order simulator), matched,
   didChart (event study + payback), credit (who gets the credit), bin (replenishment). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const chName = k => t('chan.' + State.preset + '.' + k);

  // ---------------------------------------------------------------- the channel solar system
  W.register('solarSystem', {
    mount(slot) {
      const RANK = { distribution: ['field', 'phone', 'branch', 'edi', 'eshop', 'app', 'autoRepl'], saas: ['salesLed', 'partner', 'selfServe'], projects: ['direct', 'partner', 'portal'] }[State.preset];
      const ch = SO.channels(), list = RANK.map(k => ch.list.find(x => x.k === k)).filter(Boolean), n = list.length, narrow = W.width(slot) < 560;
      const Wd = narrow ? 360 : 720, Hh = narrow ? 360 : 400, cx = Wd / 2, cy = narrow ? 180 : 195, r0 = narrow ? 30 : 40, step = ((narrow ? 165 : 185) - r0) / n;
      let s = `<svg viewBox="0 0 ${Wd} ${Hh}" class="solar" role="img" aria-label="${esc(t('ch.solarAria'))}">`;
      list.forEach((c, i) => { s += `<circle cx="${cx}" cy="${cy}" r="${r0 + (i + 1) * step}" class="orbit"/>`; });
      s += `<circle cx="${cx}" cy="${cy}" r="${r0}" class="sun"/>${W.lines(cx, cy - 3, W.wrap(t('ch.sun'), 10).slice(0, 2), 'sunt', 'middle', 12)}`;
      const legend = [];
      list.forEach((c, i) => {
        const a = -Math.PI * .85 + i * (Math.PI * 1.7 / Math.max(1, n - 1)) * (n > 3 ? 1 : .9), R = r0 + (i + 1) * step, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), pr = 4 + Math.sqrt(c.oShare) * (narrow ? 18 : 24);
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${pr.toFixed(1)}" class="planet"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" class="pn">${i + 1}</text>`;
        if (!narrow) { const right = x >= cx; s += `<text x="${(x + (right ? pr + 6 : -pr - 6)).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}" class="pl">${esc(chName(c.k))}</text>`; }
        legend.push(`<tr><td><span class="no">${i + 1}</span> ${esc(chName(c.k))}</td><td class="r">${Fmt.eur(c.cost)}</td><td class="r">${Fmt.pct(c.oShare, 0)}</td><td class="r">${Fmt.pct(c.rShare, 0)}</td></tr>`);
      });
      if (!narrow) s += `<text x="${cx}" y="${Hh - 6}" text-anchor="middle" class="sm">${esc(t('ch.orbitNote'))}</text>`;
      s += '</svg>';
      slot.innerHTML = `<figure class="dg"><div class="solarwrap">${s}<table class="tbl"><thead><tr><th>${esc(t('ch.channel'))}</th><th class="r">${esc(t('ch.costOrder'))}</th><th class="r">${esc(t('ch.orders'))}</th><th class="r">${esc(t('ch.revenue'))}</th></tr></thead><tbody>${legend.join('')}</tbody></table></div>
        <figcaption>${esc(t('ch.solarCap', { v: Fmt.eur(SO.cVisit(SO.capacity().by[1].theta)) }))}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- cost to serve, contribution and moving routine orders
  W.register('cts', {
    mount(slot, opts) {
      const st = { s: .3 };
      function draw() {
        const c = SO.cts(), abc = SO.abc(), ch = SO.channels(), nCh = D.channels.length, cc = State.a('cChan');
        const by = [0, 1, 2].map(k => ({ k, n: 0, gm: 0, chan: 0, visit: 0 }));
        c.rows.forEach(r => { const k = abc.cls[r.id]; if (k < 0) return; const b = by[k]; b.n++; b.gm += r.gm; b.chan += r.chan; b.visit += r.visit; });
        // routine-order simulator: share s of orders from the two most expensive order channels of B and C customers moves to the cheapest manual-free channel
        const sorted = ch.list.slice(), from = sorted.slice(0, 2).map(x => x.i), to = sorted[sorted.length - 1], toTarget = sorted.find(x => x.k === 'eshop' || x.k === 'selfServe' || x.k === 'portal') || to;
        let moved = 0, saved = 0; c.rows.forEach(r => { if (abc.cls[r.id] < 1) return; from.forEach(i => { const o = c.ordByCust[r.id * nCh + i] * st.s; moved += o; saved += o * ((cc[D.channels[i]] || 0) - toTarget.cost); }); });
        const rowsHtml = by.map(b => `<tr><td><b>${['A', 'B', 'C'][b.k]}</b></td><td class="r">${Fmt.int(b.n)}</td><td class="r">${Fmt.eurK(b.gm)}</td><td class="r">${Fmt.eurK(b.chan)}</td><td class="r">${Fmt.eurK(b.visit)}</td><td class="r ${b.gm - b.chan - b.visit < 0 ? 'neg' : ''}">${Fmt.eurK(b.gm - b.chan - b.visit)}</td></tr>`).join('');
        const neg = c.neg.slice().sort((a, b) => a.contrib - b.contrib).slice(0, opts.mode === 'full' ? 15 : 0);
        const ex = c.rows.slice().sort((a, b) => b.cts - a.cts)[0];
        slot.innerHTML = W.card({ title: t('ch.ctsTitle'), per: t('ch.ctsPer'), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('cv.class'))}</th><th class="r">${esc(t('cu.cust'))}</th><th class="r">${esc(t('ch.gm'))}</th><th class="r">${esc(t('ch.chanCost'))}</th><th class="r">${esc(t('ch.visitCost'))}</th><th class="r">${esc(t('ch.contrib'))}</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
            <p class="cap">${App.md('ch.ctsEx', { c: App.profLink('cust', ex.id, D.customers[ex.id].name), cts: F.num('cts', { ch: ex.chan, vi: ex.visit }), con: F.num('contrib', { GM: ex.gm, CTS: ex.cts }) })}</p>
            <div class="ctrl"><label for="ct-s-${slot.dataset.i}">${esc(t('ch.moveSl', { a: chName(D.channels[from[0]]), b: chName(D.channels[from[1]]), to: chName(toTarget.k) }))}</label><input id="ct-s-${slot.dataset.i}" type="range" min="0" max="1" step="0.05" value="${st.s}" data-s><output>${Fmt.pct(st.s, 0)}</output></div>
            <p class="insight">${App.md('ch.ctsIns', { neg: `<b>${Fmt.int(c.neg.length)}</b>`, n: Fmt.int(c.rows.length), mv: `<b>${Fmt.int(moved)}</b>`, sv: `<b class="pos">${Fmt.eurK(saved)}</b>` })}</p>
            ${neg.length ? `<div class="dr-t">${esc(t('ch.negList'))}</div><div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('cu.customer'))}</th><th class="r">${esc(t('ch.gm'))}</th><th class="r">CTS</th><th class="r">${esc(t('ch.contrib'))}</th></tr></thead><tbody>${neg.map(r => `<tr><td>${App.profLink('cust', r.id, D.customers[r.id].name)}</td><td class="r">${Fmt.eurK(r.gm)}</td><td class="r">${Fmt.eurK(r.cts)}</td><td class="r neg">${F.num('contrib', { GM: r.gm, CTS: r.cts }, Fmt.eurK(r.contrib), { noBadge: true })}</td></tr>`).join('')}</tbody></table></div>` : ''}` });
        const r = slot.querySelector('[data-s]'); r.addEventListener('input', () => { st.s = +r.value; W.redraw(slot, draw, '[data-s]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- more channels, bigger customer? raw, matched, before/after
  W.register('matched', {
    mount(slot) {
      const mc = SO.multichannel(), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 170, x0 = 40, x1 = width - 10, mx = Math.max(...mc.raw, ...mc.matched) * 1.1;
      const lg = v => Math.log10(Math.max(1, v)), Y = v => 10 + (1 - lg(v) / lg(mx)) * (H - 40), bw = (x1 - x0) / 4;
      let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('ch.mcAria'))}">`;
      [1, 2, 5, 10, 20, 50].filter(v => v <= mx).forEach(v => { s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end" class="sm">${v}×</text>`; });
      [0, 1, 2, 3].forEach(k => { const x = x0 + k * bw; s += `<rect x="${(x + bw * .15).toFixed(1)}" y="${Y(mc.raw[k]).toFixed(1)}" width="${(bw * .32).toFixed(1)}" height="${(Y(1) - Y(mc.raw[k]) + .5).toFixed(1)}" style="fill:var(--q3)"/><rect x="${(x + bw * .5).toFixed(1)}" y="${Y(mc.matched[k]).toFixed(1)}" width="${(bw * .32).toFixed(1)}" height="${(Y(1) - Y(mc.matched[k]) + .5).toFixed(1)}" style="fill:var(--ac)"/><text x="${(x + bw / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="sm">${k === 3 ? '4+' : k + 1}</text>`; });
      s += '</svg>';
      const ba = mc.ba;
      slot.innerHTML = W.card({ title: t('ch.mcTitle'), per: t('ch.mcPer'), chips: [W.chipLive()],
        body: `<div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('ch.mcRaw'))}</span></div><div class="v">${F.num('multiUplift', { Rk: mc.raw[3], R1: 1 }, Fmt.num(mc.raw[3], 1) + '×')}</div><div class="cap">${esc(t('ch.mcRawSub'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('ch.mcMatched'))}</span></div><div class="v">${Fmt.num(mc.matched[3], 1)}×</div><div class="cap">${esc(t('ch.mcMatchedSub'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('ch.mcBa'))}</span></div><div class="v">${ba.applicable ? F.num('did', { tau: ba.tauLog, n: ba.n }, Fmt.delta(ba.effect)) : '–'}</div><div class="cap">${esc(ba.applicable ? t('ch.mcBaSub', { lo: Fmt.delta(ba.lo), hi: Fmt.delta(ba.hi) }) : t(ba.why))}</div></div></div>
          ${s}<div class="legend"><span><i style="background:var(--q3)"></i>${esc(t('ch.lgRaw'))}</span><span><i style="background:var(--ac)"></i>${esc(t('ch.lgMatched'))}</span><span>${esc(t('ch.mcAxis'))}</span></div>
          <p class="insight">${App.md(ba.applicable ? 'ch.mcIns' : 'ch.mcInsP', { r: `<b>${Fmt.num(mc.raw[3], 1)}×</b>`, b: `<b>${ba.applicable ? Fmt.delta(ba.effect) : ''}</b>` })}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- the planted programme: event study and payback
  W.register('didChart', {
    mount(slot) {
      const d = SO.didSeries(), P = State.preset;
      if (!d.applicable) { slot.innerHTML = W.card({ title: t('ch.didTitle'), body: W.na(d.why) }); return { destroy() { } }; }
      const width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 200, x0 = 40, x1 = width - 10, vals = d.T.concat(d.C), lo = Math.min(...vals, .8) - .05, hi = Math.max(...vals) + .05;
      const X = e => x0 + (x1 - x0) * (e + 6) / 12, Y = v => 10 + (1 - (v - lo) / (hi - lo)) * (H - 36);
      let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('ch.didAria'))}">`;
      for (let v = Math.ceil(lo * 10) / 10; v <= hi; v += .2) s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end" class="sm">${Math.round(v * 100)}</text>`;
      s += `<line x1="${X(0)}" x2="${X(0)}" y1="6" y2="${H - 26}" class="ax" stroke-dasharray="3 2"/><text x="${X(0) + 4}" y="16" class="sm">${esc(t('ch.start'))}</text>`;
      const path = a => a.map((v, i) => (i ? 'L' : 'M') + X(i - 6).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
      s += `<path d="${path(d.C)}" fill="none" stroke="var(--q4)" stroke-width="2" stroke-dasharray="5 3"/><path d="${path(d.T)}" fill="none" stroke="var(--ac)" stroke-width="2.2"/>`;
      [-6, -3, 0, 3, 6].forEach(e => { s += `<text x="${X(e)}" y="${H - 12}" text-anchor="middle" class="sm">${e > 0 ? '+' + e : e}</text>`; });
      s += '</svg>';
      let pay = '';
      if (P === 'distribution') {
        let gm = 0, r = 0; for (let m = 24; m <= 35; m++) { gm += D.cube.totalGM[m]; r += D.cube.total[m]; }
        const extra = d.preMonthly * d.effect * (gm / r), pb = SO.autoReplPayback(extra, State.a('autoReplSetup'), State.a('autoReplFee'));
        pay = `<div class="fac kpi"><div class="k"><span>${esc(t('ch.payback'))}</span></div><div class="v">${isFinite(pb) ? F.num('autoReplPayback', { set: State.a('autoReplSetup'), gm: extra, fee: State.a('autoReplFee') }) : '–'}</div><div class="cap">${esc(t('ch.paybackSub', { g: Fmt.eur(extra) }))}</div></div>`;
      }
      slot.innerHTML = W.card({ title: t('ch.didTitle.' + P), per: t('ch.didPer', { n: Fmt.int(d.n) }), chips: [W.chipLive(), P === 'distribution' ? W.chipAs() : ''],
        body: `<div class="factors ${pay ? '' : 'n3'} kpis"><div class="fac kpi"><div class="k"><span>${esc(t('ch.effect'))}</span></div><div class="v pos">${F.num('did', { tau: d.tauLog, n: d.n }, Fmt.delta(d.effect))}</div><div class="cap">${esc(t('ch.ci', { lo: Fmt.delta(d.lo), hi: Fmt.delta(d.hi) }))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('ch.treated'))}</span></div><div class="v">${Fmt.int(d.n)}</div><div class="cap">${esc(t('ch.treatedSub'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('ch.preRev'))}</span></div><div class="v">${Fmt.eur(d.preMonthly)}</div><div class="cap">${esc(t('ch.preRevSub'))}</div></div>${pay}</div>
          ${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('ch.lgT.' + P))}</span><span><i style="background:var(--q4)"></i>${esc(t('ch.lgC'))}</span><span>${esc(t('ch.didAxis'))}</span></div>
          <p class="insight">${App.md('ch.didIns.' + P, { e: `<b>${Fmt.delta(d.effect)}</b>`, lo: Fmt.delta(d.lo), hi: Fmt.delta(d.hi) })}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- who gets the credit for orders that come in digitally
  W.register('credit', {
    mount(slot) {
      const st = { rule: 'record' };
      function draw() {
        const P = State.preset, own = { distribution: ['field', 'phone'], saas: ['salesLed'], projects: ['direct'] }[P].map(k => D.channels.indexOf(k)), [a1, b1] = D.meta.periods.ytd, L = D.lines;
        const act = new Float64Array(D.reps.length); for (let i = D.monthStart[a1]; i < D.monthStart[b1 + 1]; i++) { if (L.rep[i] === 255) continue; if (st.rule === 'record' || own.indexOf(L.chan[i]) >= 0) act[L.rep[i]] += L.net[i]; }
        const at = SO.attainment(), rows = at.rows.map(x => ({ rep: x.rep, A0: x.A, A1: x.bud ? act[x.rep] / x.bud : 0 }));
        const s0 = rows.filter(x => x.A0 >= 1).length / rows.length, s1 = rows.filter(x => x.A1 >= 1).length / rows.length;
        const lose = rows.slice().sort((x, y) => (x.A1 - x.A0) - (y.A1 - y.A0)).slice(0, 6);
        const seg = `<div class="seg wrap" role="group" aria-label="${esc(t('ch.creditRule'))}"><button type="button" data-r="record" aria-pressed="${st.rule === 'record'}">${esc(t('ch.ruleRecord'))}</button><button type="button" data-r="own" aria-pressed="${st.rule === 'own'}">${esc(t('ch.ruleOwn'))}</button></div>`;
        slot.innerHTML = W.card({ title: t('ch.creditTitle'), per: t('ch.creditPer'), chips: [W.chipLive()],
          body: `<div class="bd-top">${seg}</div><div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('ch.atTargetRecord'))}</span></div><div class="v">${Fmt.pct(s0, 0)}</div></div><div class="fac kpi"><div class="k"><span>${esc(t('ch.atTargetNow'))}</span></div><div class="v ${s1 < s0 ? 'neg' : ''}">${Fmt.pct(st.rule === 'record' ? s0 : s1, 0)}</div></div><div class="fac kpi"><div class="k"><span>${esc(t('ch.ownChannels'))}</span></div><div class="v sm">${esc(own.map(i => chName(D.channels[i])).join(', '))}</div></div></div>
            ${st.rule === 'own' ? `<table class="tbl"><thead><tr><th>${esc(t('cu.seller'))}</th><th class="r">${esc(t('ch.creditAll'))}</th><th class="r">${esc(t('ch.creditOwn'))}</th></tr></thead><tbody>${lose.map(x => `<tr><td>${App.profLink('rep', x.rep, D.reps[x.rep].name)}</td><td class="r">${Fmt.pct(x.A0, 0)}</td><td class="r neg">${Fmt.pct(x.A1, 0)}</td></tr>`).join('')}</tbody></table>` : ''}
            <p class="insight">${App.md(st.rule === 'own' ? 'ch.creditInsOwn' : 'ch.creditInsRecord', { s0: `<b>${Fmt.pct(s0, 0)}</b>`, s1: `<b>${Fmt.pct(s1, 0)}</b>` })}</p>` });
        slot.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { st.rule = b.dataset.r; W.redraw(slot, draw, `[data-r="${st.rule}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- one bin: reorder point and refill quantity
  W.register('bin', {
    mount(slot) {
      const P = State.preset;
      if (P === 'saas') { slot.innerHTML = W.card({ title: t('ch.binTitle'), body: W.na('ch.binNaSaas') }); return { destroy() { } }; }
      // the busiest customer × product pair among replenishment (D) or spare-part (P) lines
      const L = D.lines, pair = new Map(), wantKind = P === 'projects' ? 3 : 0;
      for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) { if (L.kind[i] !== wantKind) continue; if (P === 'distribution' && D.customers[L.cust[i]].autoReplenishSince == null) continue; const k = L.cust[i] * 4096 + L.prod[i]; const x = pair.get(k) || { q: 0, m: new Float64Array(12) }; x.q += L.qty[i]; x.m[L.month[i] - 24] += L.qty[i]; pair.set(k, x); }
      let best = null; pair.forEach((x, k) => { if (!best || x.q > best.x.q) best = { k, x }; });
      if (!best) { slot.innerHTML = W.card({ title: t('ch.binTitle'), body: W.na('na.didNoData') }); return { destroy() { } }; }
      const cust = Math.floor(best.k / 4096), prod = best.k % 4096, d0 = best.x.q / 365, mm = Array.from(best.x.m), mu = mm.reduce((a, b) => a + b, 0) / 12, sdM = Math.sqrt(mm.reduce((a, b) => a + (b - mu) ** 2, 0) / 12), sd0 = sdM / Math.sqrt(30.4);
      const unitCost = D.products[prod].cost;
      const st = { d: +d0.toFixed(1), L: State.a('leadDays'), z: State.a('z') };
      function draw() {
        const sd = sd0 * st.d / d0, s_ = SO.rop(st.d, st.L, st.z, sd), Dy = st.d * 365, H = State.a('holdPct') * unitCost, Q = Math.max(1, SO.eoq(Dy, State.a('reorderK'), H));
        // sawtooth over 60 days with deterministic usage noise
        const width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), Hh = 200, x0 = 40, x1 = width - 10, days = 60;
        let lvl = s_ + Q, pending = null, pts = [], minL = Infinity;
        for (let dd = 0; dd <= days; dd++) { const u = Math.max(0, st.d + sd * Math.sin(dd * 1.7 + prod) * 1.2); if (pending != null && dd >= pending) { lvl += Q; pending = null; } lvl -= u; if (lvl <= s_ && pending == null) pending = dd + Math.round(st.L); pts.push(lvl); minL = Math.min(minL, lvl); }
        const top = (s_ + Q) * 1.15, bottom = Math.min(0, minL), X = d => x0 + (x1 - x0) * d / days, Y = v => 10 + (1 - (v - bottom) / (top - bottom)) * (Hh - 36);
        let s = `<svg class="ch" viewBox="0 0 ${width} ${Hh}" role="img" aria-label="${esc(t('ch.binAria'))}"><rect x="${x0}" y="${Y(st.z * sd * Math.sqrt(st.L))}" width="${x1 - x0}" height="${Y(0) - Y(st.z * sd * Math.sqrt(st.L))}" class="safety"/>`;
        s += `<line x1="${x0}" x2="${x1}" y1="${Y(s_)}" y2="${Y(s_)}" class="ropl"/><text x="${x1}" y="${Y(s_) - 4}" text-anchor="end" class="sm">${esc(t('ch.rop'))}</text><line x1="${x0}" x2="${x1}" y1="${Y(0)}" y2="${Y(0)}" class="ax"/>`;
        s += `<path d="${pts.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}" fill="none" stroke="var(--ac)" stroke-width="2"/>`;
        [0, 15, 30, 45, 60].forEach(dd => { s += `<text x="${X(dd)}" y="${Hh - 12}" text-anchor="middle" class="sm">${dd}</text>`; });
        s += `<text x="${x0}" y="${Hh - 1}" class="sm">${esc(t('ch.binAxis'))}</text></svg>`;
        slot.innerHTML = W.card({ title: t('ch.binTitle'), per: t('ch.binPer', { p: D.products[prod].name, c: D.customers[cust].name }), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('ch.rop'))}</span></div><div class="v">${F.num('rop', { d: st.d, L: st.L, z: st.z, sd }, Fmt.num(s_, 0))}</div><div class="cap">${esc(t('ch.pieces'))}</div></div>
            <div class="fac kpi"><div class="k"><span>${esc(t('ch.eoq'))}</span></div><div class="v">${F.num('eoq', { Dy, K: State.a('reorderK'), H }, Fmt.int(Q))}</div><div class="cap">${esc(t('ch.pieces'))}</div></div>
            <div class="fac kpi"><div class="k"><span>${esc(t('ch.safety'))}</span></div><div class="v">${Fmt.num(st.z * sd * Math.sqrt(st.L), 0)}</div><div class="cap">${esc(t('ch.pieces'))}</div></div></div>
            ${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('ch.lgLevel'))}</span><span><i style="background:var(--q1);border:1px solid var(--q2)"></i>${esc(t('ch.safety'))}</span></div>
            <div class="ctrl"><label for="bn-d-${slot.dataset.i}">${esc(t('ch.usage'))}</label><input id="bn-d-${slot.dataset.i}" type="range" min="${Math.max(.1, +(d0 / 4).toFixed(1))}" max="${+(d0 * 3).toFixed(1)}" step="0.1" value="${st.d}" data-k="d"><output>${Fmt.num(st.d, 1)}</output>
              <label for="bn-l-${slot.dataset.i}">${esc(t('ch.lead'))}</label><input id="bn-l-${slot.dataset.i}" type="range" min="1" max="30" step="1" value="${st.L}" data-k="L"><output>${st.L}</output>
              <label for="bn-z-${slot.dataset.i}">${esc(t('as.z'))}</label><input id="bn-z-${slot.dataset.i}" type="range" min="0" max="3" step="0.05" value="${st.z}" data-k="z"><output>${Fmt.num(st.z, 2)}</output></div>
            <p class="insight">${App.md('ch.binIns.' + P, { s: `<b>${Fmt.num(s_, 0)}</b>`, q: `<b>${Fmt.int(Q)}</b>`, d: Fmt.num(st.d, 1) })}</p>` });
        slot.querySelectorAll('[data-k]').forEach(r => r.addEventListener('input', () => { st[r.dataset.k] = +r.value; W.redraw(slot, draw, `[data-k="${r.dataset.k}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
