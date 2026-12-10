/* Sales Ops Manual · Sales Ops App, the rhythm and the plan (Year 1, step A6). rwWeek (the last thirteen weeks against the
   same weeks last year, and what this week needs), rwMonth (the month as a scorecard: each line green or red), yrBridge
   (next year's plan from the bottom up: base, losses, growth, price, white space, new customers, gap to target), meGoal
   (one seller against their plan, month by month). All read AD.* (engine/appdata.js). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const P = () => State.preset;
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const tile = (label, value, sub, cls) => `<div class="kt${cls ? ' ' + cls : ''}"><span class="kl">${esc(label)}</span><span class="kv">${value}</span>${sub ? `<span class="kd">${sub}</span>` : ''}</div>`;
  const filt = () => AD.isF() ? `<span class="chip">${esc(t('app.f.on'))}</span>` : '';
  const mount = draw => ({ mount(slot) { const d = () => draw(slot); d(); return { update: d, destroy() { } }; } });
  const cls = v => v >= 0 ? 'pos' : 'neg';
  const sgn = (v, f) => (v >= 0 ? '+' : '−') + f(Math.abs(v));
  const day = d => new Intl.DateTimeFormat(I18N.locale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2023, 11, 1) + d * 864e5));
  const mon = (m, o) => new Intl.DateTimeFormat(I18N.locale(), Object.assign({ month: 'long', year: 'numeric', timeZone: 'UTC' }, o || {})).format(Date.UTC(SO.calendar()[m].y, SO.calendar()[m].m, 1));

  // ------------------------------------------------------------ the week: thirteen weeks against last year, and what this week needs
  const weeks = () => SO._memo('adWeeks|' + AD.fKey(), () => {
    const f = AD.f(), L = D.lines, end = D.meta.today, w1 = new Float64Array(13), w0 = new Float64Array(13);
    for (let i = D.monthStart[20]; i < L.n; i++) { const d = L.day[i]; if (!AD.match(D.customers[L.cust[i]], f)) continue;
      const k1 = Math.floor((end - d) / 7), k0 = Math.floor((end - 364 - d) / 7); if (k1 >= 0 && k1 < 13) w1[12 - k1] += L.net[i]; if (k0 >= 0 && k0 < 13) w0[12 - k0] += L.net[i]; }
    return { w1, w0, end };
  });
  W.register('rwWeek', mount(slot => {
    const Wk = weeks(), w = W.width(slot, 300) - 40, h = 220, pl = 50, pb = 24, bw = (w - pl - 6) / 13, mx = Math.max(1, ...Wk.w1, ...Wk.w0) * 1.1, Y = v => 8 + (1 - v / mx) * (h - pb - 8);
    let svg = `<svg class="ch rww" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('rw.wk.title'))}">`;
    [0, .5, 1].forEach(f => { svg += `<line class="gl" x1="${pl}" x2="${w}" y1="${Y(mx / 1.1 * f)}" y2="${Y(mx / 1.1 * f)}"/><text class="ax-t" x="${pl - 6}" y="${Y(mx / 1.1 * f) + 4}" text-anchor="end">${esc(Fmt.eurK(mx / 1.1 * f))}</text>`; });
    Array.from(Wk.w1).forEach((v, i) => { const x = pl + i * bw + 3, ww = bw - 6, p0 = Wk.w0[i];
      svg += `<rect class="${v >= p0 ? 'p' : 'n'}" x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${ww.toFixed(1)}" height="${(h - pb - Y(v)).toFixed(1)}"><title>${esc(day(Wk.end - (12 - i) * 7 - 6) + ' – ' + day(Wk.end - (12 - i) * 7) + ' · ' + Fmt.eurK(v) + ' · ' + t('ao.yr.py') + ' ' + Fmt.eurK(p0))}</title></rect><line class="py" x1="${x.toFixed(1)}" x2="${(x + ww).toFixed(1)}" y1="${Y(p0).toFixed(1)}" y2="${Y(p0).toFixed(1)}"/>`;
      if (i % 3 === 0 || i === 12) svg += `<text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle">${esc(day(Wk.end - (12 - i) * 7))}</text>`; });
    svg += '</svg>';
    const last = Wk.w1[12], lp = Wk.w0[12], f4 = sum(Array.from(Wk.w1.slice(9))), p4 = sum(Array.from(Wk.w0.slice(9))), S = AD.custSum(), Dl = AD.deals(), due = Dl.open.filter(o => o.expClose <= 36);
    slot.innerHTML = W.card({ title: t('rw.wk.title'), per: t('rw.wk.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('rw.wk.last'), esc(Fmt.eurK(last)), F.num('growth', { x1: last, x0: lp }, `<span class="${cls(last - lp)}">${Fmt.delta(lp ? last / lp - 1 : 0)}</span>`, { noBadge: true }) + ' ' + esc(t('ao.yr.vsPy')))}${tile(t('rw.wk.four'), esc(Fmt.eurK(f4)), F.num('growth', { x1: f4, x0: p4 }, `<span class="${cls(f4 - p4)}">${Fmt.delta(p4 ? f4 / p4 - 1 : 0)}</span>`, { noBadge: true }) + ' ' + esc(t('ao.yr.vsPy')))}
        ${tile(t('rw.wk.risk'), `<span class="neg">${Fmt.int(S.nRisk)}</span>`, esc(Fmt.eurK(S.vRisk)))}${tile(t('rw.wk.due'), Fmt.int(due.length), esc(Fmt.eurK(sum(due, o => o.value))))}</div>
        ${svg}<div class="legend"><span><i class="lg-up"></i>${esc(t('rw.wk.up'))}</span><span><i class="lg-dn"></i>${esc(t('rw.wk.dn'))}</span><span><i class="lg-py"></i>${esc(t('ao.yr.py'))}</span></div>
        <p class="insight">${App.md('rw.wk.ins', { f: `<b class="${cls(f4 - p4)}">${Fmt.delta(p4 ? f4 / p4 - 1 : 0)}</b>`, n: `<b>${Fmt.int(due.length)}</b>`, r: `<b class="neg">${Fmt.int(S.nRisk)}</b>` })}</p>` });
  }));

  // ------------------------------------------------------------ the month as a scorecard
  W.register('rwMonth', mount(slot => {
    const Y = AD.months(), m = Y.b1, Pr = AD.prices(), MB = AD.marginBridge(), bt = SO.backtest(), lastE = bt.rows[bt.rows.length - 1];
    const v = Y.act[m], p = Y.plan[m], py = Y.act[m - 12], gm = v ? Y.gm[m] / v : 0, gm0 = py ? Y.gm[m - 12] / py : 0, d1 = Pr.disc[m], d0 = Pr.disc[m - 12];
    const f = AD.f(), nw = D.customers.filter(c => c.acquired === m && AD.match(c, f)).length, lo = D.customers.filter(c => c.churned === m && AD.match(c, f)).length;
    const err = lastE ? Math.abs(lastE.f - lastE.a) / lastE.a : 0, bar = State.a('mapeMax');
    const L_ = (k, val, ok, note) => `<tr><td>${esc(t('rw.mo.' + k))}</td><td class="r"><b>${val}</b></td><td>${note || ''}</td><td><span class="dot ${ok ? 'ok' : 'lo'}"></span></td></tr>`;
    const rows = [
      Y.planOk ? L_('plan', F.num('attain', { R: v, Q: p }, Fmt.pct(p ? v / p : 0, 0)), v >= p, esc(Fmt.eurK(v) + ' / ' + Fmt.eurK(p))) : '',
      L_('py', `<span class="${cls(v - py)}">${Fmt.delta(py ? v / py - 1 : 0)}</span>`, v >= py, esc(t('rw.mo.pyN', { v: Fmt.eurK(py) }))),
      L_('gm', Fmt.pct(gm, 1), gm >= gm0, `<span class="${cls(gm - gm0)}">${esc(Fmt.pp(gm - gm0, 1))}</span>`),
      d1 != null && d0 != null ? L_('disc', Fmt.pct(d1, 1), d1 <= d0, `<span class="${d1 <= d0 ? 'pos' : 'neg'}">${esc(Fmt.pp(d1 - d0, 1))}</span>`) : '',
      L_('cust', `+${Fmt.int(nw)} / −${Fmt.int(lo)}`, nw >= lo, esc(t('rw.mo.custN'))),
      L_('fc', F.num('mape', { E: lastE ? Math.abs(lastE.f - lastE.a) : 0, A: lastE ? lastE.a : 1 }, Fmt.pct(err, 1)), err <= bar, esc(t('mat.bar.lower', { b: Fmt.pct(bar, 0) })))
    ].join('');
    const ok = (rows.match(/dot ok/g) || []).length, all = (rows.match(/class="dot/g) || []).length;
    slot.innerHTML = W.card({ title: t('rw.mo.title', { m: mon(m) }), per: t('rw.mo.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="rwsc"><div class="rwscore"><b class="${ok >= all / 2 ? 'pos' : 'neg'}">${ok} / ${all}</b><span>${esc(t('rw.mo.green'))}</span></div><div class="tscroll"><table class="tbl rwt"><tbody>${rows}</tbody></table></div></div>
        <p class="insight">${App.md('rw.mo.ins', { k: `<b>${ok}</b>`, n: all })}</p>` });
    void MB;
  }));

  // ------------------------------------------------------------ next year's plan from the bottom up
  W.register('yrBridge', mount(slot => {
    const G = AD.growth(), steps = [{ k: 'base', v: G.R0, tot: true }, { k: 'lost', v: G.lost }, { k: 'keep', v: G.keep }, { k: 'price', v: G.price }, { k: 'cross', v: G.cross }, { k: 'new', v: G.nw }, { k: 'proj', v: G.proj, tot: true }, { k: 'gap', v: G.gap, gap: true }, { k: 'target', v: G.target, tot: true, tgt: true }];
    let run = 0; const lv = steps.map(s => { if (s.tot) run = s.v; else run += s.v; return run; });
    const hi = Math.max(...lv, G.target), loL = Math.min(...steps.map((s, i) => s.tot ? s.v : Math.min(lv[i], lv[i] - s.v))), lo = Math.max(0, loL - (hi - loL) * 1.2);
    const w = W.width(slot, 300) - 40, h = 260, n = steps.length, bw = (w - 20) / n, Y = v => h - 40 - (v - lo) / ((hi - lo) || 1) * (h - 66);
    let svg = `<svg class="ch wfl yrb" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('yr.br.title'))}">`, cum = 0;
    steps.forEach((s, i) => { const x = 10 + i * bw + 5, ww = bw - 10; let y0, y1, k;
      if (s.tot) { y0 = Y(s.v); y1 = Y(lo); k = s.tgt ? 'tgt' : 'tot'; cum = s.v; } else { const a = cum, b = cum + s.v; y0 = Y(Math.max(a, b)); y1 = Y(Math.min(a, b)); k = s.gap ? (s.v > 0 ? 'gapn' : 'p') : s.v >= 0 ? 'p' : 'n'; cum = b; }
      svg += `<rect class="wf ${k}" x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${ww.toFixed(1)}" height="${Math.max(1, y1 - y0).toFixed(1)}"/><text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${(y0 - 6).toFixed(1)}" text-anchor="middle">${s.tot ? '' : s.v >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(s.v)))}</text>`;
      W.wrap(t('yr.br.' + s.k), 11).slice(0, 2).forEach((l, j) => { svg += `<text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 24 + j * 12}" text-anchor="middle">${esc(l)}</text>`; }); });
    svg += `<line class="ax" x1="6" x2="${w - 6}" y1="${Y(lo)}" y2="${Y(lo)}"/>${lo > 0 ? `<path class="brk" d="M2 ${Y(lo) - 10} l8 -4 M2 ${Y(lo) - 4} l8 -4"/>` : ''}</svg>`;
    const fx = F.num('growthBridge', { R0: G.R0, Lo: G.lost, Ke: G.keep, Pr: G.price, Xs: G.cross, Nw: G.nw }, Fmt.eurK(G.proj));
    slot.innerHTML = W.card({ title: t('yr.br.title', { y: SO.planYear() }), per: t('yr.br.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('yr.br.target'), esc(Fmt.eurK(G.target)), esc(t('yr.br.targetSub', { g: Fmt.delta(G.g - 1) })))}${tile(t('yr.br.proj'), fx, esc(t('yr.br.projSub')))}${tile(t('yr.br.gap'), `<span class="${G.gap > 0 ? 'neg' : 'pos'}">${esc(sgn(G.gap, Fmt.eurK))}</span>`, esc(t(G.gap > 0 ? 'yr.br.gapNeg' : 'yr.br.gapPos')))}</div>
        ${svg}<p class="insight">${App.md(G.gap > 0 ? 'yr.br.insNeg' : 'yr.br.insPos', { g: `<b class="${G.gap > 0 ? 'neg' : 'pos'}">${esc(Fmt.eurK(Math.abs(G.gap)))}</b>`, l: `<b class="neg">${esc(Fmt.eurK(-G.lost))}</b>` })}</p><p class="cap">${esc(t('yr.br.cap'))}</p>` });
  }));

  // ------------------------------------------------------------ one seller against their plan
  W.register('meGoal', mount(slot => {
    const saved = State.LS.get('appMe.' + P()), rows = SO.attainment().rows, pickR = rows.find(x => x.rep === saved) || rows.slice().sort((a, b) => b.act - a.act)[0];
    if (!pickR) { slot.innerHTML = W.card({ title: '', body: W.na('app.f.emptyS') }); return; }
    const r = D.reps[pickR.rep], [a1, b1] = D.meta.periods.ytd, ms = []; for (let m = a1; m <= b1; m++) ms.push(m);
    const act = ms.map(m => D.cube.repMonth[r.id * 36 + m]), bud = ms.map(m => D.budget.rep[r.id * 37 + m]);
    const w = W.width(slot, 300) - 40, h = 190, pl = 50, pb = 22, bw = (w - pl - 6) / ms.length, mx = Math.max(1, ...act, ...bud) * 1.1, Y = v => 8 + (1 - v / mx) * (h - pb - 8);
    let svg = `<svg class="ch aoy" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('me.gl.title'))}">`;
    ms.forEach((m, i) => { const x = pl + i * bw + 3, ww = bw - 6; svg += `<rect class="yb ${act[i] >= bud[i] ? 'ok' : 'lo'}" x="${x.toFixed(1)}" y="${Y(act[i]).toFixed(1)}" width="${ww.toFixed(1)}" height="${(h - pb - Y(act[i])).toFixed(1)}"/><line class="pl2" x1="${x.toFixed(1)}" x2="${(x + ww).toFixed(1)}" y1="${Y(bud[i]).toFixed(1)}" y2="${Y(bud[i]).toFixed(1)}"/><text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle">${esc(mon(m, { month: 'short', year: undefined }))}</text>`; });
    svg += '</svg>';
    const A = pickR.A, pay = SO.payoutF(A);
    slot.innerHTML = W.card({ title: t('me.gl.title'), per: r.name, chips: [W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('me.gl.att'), F.num('attain', { R: pickR.act, Q: pickR.bud }, `<span class="${A >= 1 ? 'pos' : 'neg'}">${Fmt.pct(A, 0)}</span>`), esc(Fmt.eurK(pickR.act) + ' / ' + Fmt.eurK(pickR.bud)))}${tile(t('me.gl.gap'), `<span class="${cls(pickR.act - pickR.bud)}">${esc(sgn(pickR.act - pickR.bud, Fmt.eurK))}</span>`)}${tile(t('me.gl.pay'), F.num('payout', { A, A0: State.a('A0'), pi0: State.a('pi0'), lambda: State.a('lambda'), Ac: State.a('Ac') }, Fmt.pct(pay, 0)), esc(t('me.gl.paySub')))}</div>
        ${svg}<div class="legend"><span><i class="lg-up"></i>${esc(t('ao.yr.ok'))}</span><span><i class="lg-dn"></i>${esc(t('ao.yr.lo'))}</span><span><i class="lg-pl"></i>${esc(t('ao.yr.planL'))}</span></div>
        <p class="insight">${App.md('me.gl.ins', { a: `<b class="${A >= 1 ? 'pos' : 'neg'}">${Fmt.pct(A, 0)}</b>`, p: `<b>${Fmt.pct(pay, 0)}</b>` })}</p><p class="cap">${esc(t('me.gl.cap'))}</p>` });
  }));
})();
