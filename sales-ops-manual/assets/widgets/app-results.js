/* Sales Ops Manual · Sales Ops App, pages Overview, Revenue and margin, Plan and forecast (Year 1, step A3).
   aoYear (the year month by month against plan and last year, with the landing), aoFindings (what moved revenue, ranked by
   euros; click to filter), aoReport (the monthly report written from the data, printable), arMargin (margin bridge: volume,
   mix, list price, discount, purchase cost, new and lost products), afLanding (cumulative year: actual, forecast, plan).
   All read AD.* (engine/appdata.js) through the App's filter. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const P = () => State.preset;
  const tile = (label, value, sub, cls) => `<div class="kt${cls ? ' ' + cls : ''}"><span class="kl">${esc(label)}</span><span class="kv">${value}</span>${sub ? `<span class="kd">${sub}</span>` : ''}</div>`;
  const filt = () => AD.isF() ? `<span class="chip">${esc(t('app.f.on'))}</span>` : '';
  const mount = draw => ({ mount(slot) { const d = () => draw(slot); d(); return { update: d, destroy() { } }; } });
  const sgn = (v, f) => (v >= 0 ? '+' : '−') + f(Math.abs(v));
  const cls = v => v >= 0 ? 'pos' : 'neg';
  const mon = (m, o) => new Intl.DateTimeFormat(I18N.locale(), Object.assign({ month: 'short', timeZone: 'UTC' }, o || {})).format(Date.UTC(SO.calendar()[m].y, SO.calendar()[m].m, 1));
  const member = (dim, k) => dim === 'region' ? D.regions[k].name : dim === 'segment' ? t('seg.' + P() + '.' + D.segments[k]) : dim === 'channel' ? t('chan.' + P() + '.' + D.channels[k]) : P() === 'saas' ? t('plan.' + D.products[k].name) : t('cat.' + P() + '.' + D.cats[k].key);

  // ------------------------------------------------------------ the year against plan
  W.register('aoYear', mount(slot => {
    const Y = AD.months(), ms = []; for (let m = Y.a1; m <= Y.yEnd; m++) ms.push(m);
    const w = W.width(slot, 300) - 40, h = 260, pl = 50, pb = 26, bw = (w - pl - 6) / ms.length;
    const val = m => m <= Y.b1 ? Y.act[m] : Y.fcm[m], mx = Math.max(...ms.map(m => Math.max(val(m), Y.act[m - 12], Y.planOk ? Y.plan[m] : 0))) * 1.1 || 1, yy = v => 8 + (1 - v / mx) * (h - pb - 8);
    let svg = `<svg class="ch aoy" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ao.yr.title'))}">`;
    [0, .5, 1].forEach(f => { const v = mx / 1.1 * f; svg += `<line class="gl" x1="${pl}" x2="${w}" y1="${yy(v)}" y2="${yy(v)}"/><text class="ax-t" x="${pl - 6}" y="${yy(v) + 4}" text-anchor="end">${esc(Fmt.eurK(v))}</text>`; });
    ms.forEach((m, i) => { const x = pl + i * bw + 3, ww = bw - 6, v = val(m), fc = m > Y.b1, good = !Y.planOk || v >= Y.plan[m];
      svg += `<rect class="yb ${fc ? 'fc' : good ? 'ok' : 'lo'}" x="${x.toFixed(1)}" y="${yy(v).toFixed(1)}" width="${ww.toFixed(1)}" height="${(h - pb - yy(v)).toFixed(1)}"><title>${esc(mon(m, { year: 'numeric' }) + ' · ' + Fmt.eurK(v) + (Y.planOk ? ' · ' + t('ao.yr.planT', { p: Fmt.eurK(Y.plan[m]) }) : ''))}</title></rect>`;
      svg += `<line class="py" x1="${x.toFixed(1)}" x2="${(x + ww).toFixed(1)}" y1="${yy(Y.act[m - 12]).toFixed(1)}" y2="${yy(Y.act[m - 12]).toFixed(1)}"/>`;
      svg += `<text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle">${esc(mon(m))}</text>`; });
    if (Y.planOk) svg += `<path class="pl" d="${ms.map((m, i) => (i ? 'L' : 'M') + (pl + i * bw + 3).toFixed(1) + ' ' + yy(Y.plan[m]).toFixed(1) + ' l' + (bw - 6).toFixed(1) + ' 0').join(' ')}"/>`;
    svg += '</svg>';
    const gmP = Y.ytd ? Y.gm1 / Y.ytd : 0, gmP0 = Y.py ? Y.gm0 / Y.py : 0;
    slot.innerHTML = W.card({ title: t('ao.yr.title'), per: t('ao.yr.per', { per: SO.label('ytd') }), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ao.yr.ytd'), esc(Fmt.eurK(Y.ytd)), F.num('growth', { x1: Y.ytd, x0: Y.py }, `<span class="${cls(Y.ytd - Y.py)}">${Fmt.delta(Y.ytd / Y.py - 1)}</span>`, { noBadge: true }) + ' ' + esc(t('ao.yr.vsPy')))}
        ${Y.planOk ? tile(t('ao.yr.plan'), F.num('attain', { R: Y.ytd, Q: Y.pl }, `<span class="${cls(Y.ytd - Y.pl)}">${Fmt.pct(Y.ytd / Y.pl, 0)}</span>`), esc(sgn(Y.ytd - Y.pl, Fmt.eurK) + ' ' + t('ao.yr.vsPlan'))) : ''}
        ${Y.planOk ? tile(t('ao.yr.land'), `<span class="${cls(Y.land - Y.plYear)}">${esc(Fmt.eurK(Y.land))}</span>`, esc(t('ao.yr.landSub', { p: Fmt.eurK(Y.plYear) }))) : tile(t('ao.yr.land'), esc(Fmt.eurK(Y.land)), esc(t('ao.yr.noPlan')))}
        ${tile(t('ao.yr.gm'), F.num('gmPct', { GM: Y.gm1, R: Y.ytd }, Fmt.pct(gmP, 1)), `<span class="${cls(gmP - gmP0)}">${esc(Fmt.pp(gmP - gmP0, 1))}</span> ${esc(t('ao.yr.vsPy'))}`)}</div>
        ${svg}<div class="legend"><span><i class="lg-up"></i>${esc(t('ao.yr.ok'))}</span><span><i class="lg-dn"></i>${esc(t('ao.yr.lo'))}</span><span><i class="lg-fc"></i>${esc(t('ao.yr.fc'))}</span><span><i class="lg-py"></i>${esc(t('ao.yr.py'))}</span>${Y.planOk ? `<span><i class="lg-pl"></i>${esc(t('ao.yr.planL'))}</span>` : ''}</div>
        <p class="insight">${App.md(Y.planOk ? 'ao.yr.ins' : 'ao.yr.insNo', { l: `<b class="${cls(Y.land - Y.plYear)}">${esc(Fmt.eurK(Y.land))}</b>`, d: `<b class="${cls(Y.land - Y.plYear)}">${esc(sgn(Y.land - Y.plYear, Fmt.eurK))}</b>`, p: esc(Fmt.eurK(Y.plYear)) })}</p>` });
  }));

  // ------------------------------------------------------------ findings ranked by euros
  W.register('aoFindings', mount(slot => {
    const Fd = AD.findings().slice(0, 12); if (!Fd.length) { slot.innerHTML = W.card({ title: '', body: W.na('app.f.emptyS') }); return; }
    const mx = Math.max(1, ...Fd.map(x => Math.abs(x.d))), f = AD.f();
    const rows = Fd.map(x => { const click = x.dim === 'region' || x.dim === 'segment'; const key = x.dim === 'region' ? 'region' : 'seg';
      return `<${click ? 'button type="button"' : 'div'} class="dvr${click ? '' : ' nb'}${click && f[key] === x.k ? ' on' : ''}"${click ? ` data-fd="${key}:${x.k}"` : ''}><span class="dl"><span class="mut">${esc(t('ao.fd.' + x.dim))}</span> ${esc(member(x.dim, x.k))}</span><span class="dbar"><i class="${x.d >= 0 ? 'p' : 'n'}" style="${x.d >= 0 ? 'left:50%' : 'right:50%'};width:${(Math.abs(x.d) / mx * 50).toFixed(1)}%"></i></span><span class="dv ${cls(x.d)}">${esc(sgn(x.d, Fmt.eurK))}</span></${click ? 'button' : 'div'}>`; }).join('');
    const neg = Fd.filter(x => x.d < 0)[0], pos = Fd.filter(x => x.d > 0)[0];
    slot.innerHTML = W.card({ title: t('ao.fd.title'), per: t('ao.fd.per', { a: SO.label('ytd'), b: SO.label('pytd') }), chips: [filt(), W.chipLive()],
      body: `<div class="dvb fdw">${rows}</div>
        <p class="insight">${App.md('ao.fd.ins', { n: neg ? `<b>${esc(member(neg.dim, neg.k))}</b> (<b class="neg">${esc(sgn(neg.d, Fmt.eurK))}</b>)` : '–', p: pos ? `<b>${esc(member(pos.dim, pos.k))}</b> (<b class="pos">${esc(sgn(pos.d, Fmt.eurK))}</b>)` : '–' })}</p><p class="cap">${esc(t('ao.fd.cap'))}</p>` });
    slot.querySelectorAll('[data-fd]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.fd.split(':'); App.appSetF({ [k]: AD.f()[k] === +v ? -1 : +v }); }));
  }));

  // ------------------------------------------------------------ the monthly report, written from the data
  W.register('aoReport', mount(slot => {
    const Y = AD.months(), m = Y.b1, Fd = AD.findings(), S = AD.custSum(), MB = AD.marginBridge();
    const neg = Fd.filter(x => x.d < 0)[0], pos = Fd.filter(x => x.d > 0)[0];
    const v = Y.act[m], p = Y.plan[m], py = Y.act[m - 12], b = x => `<b>${x}</b>`;
    const paras = [
      App.md(Y.planOk ? 'ao.rp.p1' : 'ao.rp.p1n', { m: b(esc(mon(m, { month: 'long', year: 'numeric' }))), v: b(esc(Fmt.eurK(v))), pl: `<b class="${cls(v - p)}">${Fmt.pct(p ? v / p : 0, 0)}</b>`, py: `<b class="${cls(v - py)}">${Fmt.delta(py ? v / py - 1 : 0)}</b>` }),
      App.md(Y.planOk ? 'ao.rp.p2' : 'ao.rp.p2n', { y: b(esc(Fmt.eurK(Y.ytd))), pl: `<b class="${cls(Y.ytd - Y.pl)}">${Fmt.pct(Y.pl ? Y.ytd / Y.pl : 0, 0)}</b>`, py: `<b class="${cls(Y.ytd - Y.py)}">${Fmt.delta(Y.py ? Y.ytd / Y.py - 1 : 0)}</b>`, l: b(esc(Fmt.eurK(Y.land))), lp: esc(Fmt.eurK(Y.plYear)) }),
      App.md('ao.rp.p3', { n: neg ? b(esc(t('ao.fd.' + neg.dim) + ' ' + member(neg.dim, neg.k))) + ` (<b class="neg">${esc(sgn(neg.d, Fmt.eurK))}</b>)` : '–', p: pos ? b(esc(t('ao.fd.' + pos.dim) + ' ' + member(pos.dim, pos.k))) + ` (<b class="pos">${esc(sgn(pos.d, Fmt.eurK))}</b>)` : '–' }),
      App.md('ao.rp.p4', { g: b(Fmt.pct(MB.m1, 1)), d: `<b class="${cls(MB.m1 - MB.m0)}">${esc(Fmt.pp(MB.m1 - MB.m0, 1))}</b>`, dc: `<b class="${cls(MB.disc)}">${esc(sgn(MB.disc, Fmt.eurK))}</b>`, c: `<b class="${cls(MB.cost)}">${esc(sgn(MB.cost, Fmt.eurK))}</b>` }),
      App.md('ao.rp.p5', { n: b(Fmt.int(S.nRisk)), v: `<b class="neg">${esc(Fmt.eurK(S.vRisk))}</b>` })
    ];
    slot.innerHTML = W.card({ title: t('ao.rp.title', { m: mon(m, { month: 'long', year: 'numeric' }) }), per: t('ao.rp.per'), chips: [filt(), W.chipLive()],
      body: `<div class="aorp">${paras.map(x => `<p>${x}</p>`).join('')}</div><div class="acts"><button type="button" class="ib" data-print>${esc(t('ao.rp.print'))}</button></div><p class="cap">${esc(t('ao.rp.cap'))}</p>` });
    slot.querySelector('[data-print]').addEventListener('click', () => window.print());
  }));

  // ------------------------------------------------------------ margin bridge
  W.register('arMargin', mount(slot => {
    const B = AD.marginBridge(), steps = [{ k: 'start', v: B.GM0, tot: true }, { k: 'vol', v: B.vol }, { k: 'mix', v: B.mix }, { k: 'list', v: B.list }, { k: 'disc', v: B.disc }, { k: 'cost', v: B.cost }, { k: 'new', v: B.nw }, { k: 'lost', v: B.lost }, { k: 'end', v: B.GM1, tot: true }];
    const lv = []; let c0 = 0; steps.forEach(s => { c0 = s.tot ? s.v : c0 + s.v; lv.push(c0); });
    let run = 0; const tops = steps.map(s => { const a = s.tot ? 0 : run; run = s.tot ? s.v : run + s.v; return [Math.min(a, run), Math.max(a, run)]; });
    const hi = Math.max(...tops.map(x => x[1])), loL = Math.min(...steps.map((s, i) => s.tot ? s.v : tops[i][0])), lo = Math.max(0, loL - (hi - loL) * 1.4);
    const w = W.width(slot, 300) - 40, h = 250, n = steps.length, bw = (w - 20) / n, Y = v => h - 40 - (v - lo) / ((hi - lo) || 1) * (h - 66);
    let svg = `<svg class="ch wfl" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ar.mb.title'))}">`, cum = 0;
    steps.forEach((s, i) => { const x = 10 + i * bw + 5, ww = bw - 10; let y0, y1, k;
      if (s.tot) { y0 = Y(s.v); y1 = Y(lo); k = 'tot'; cum = s.v; } else { const a = cum, b = cum + s.v; y0 = Y(Math.max(a, b)); y1 = Y(Math.min(a, b)); k = s.v >= 0 ? 'p' : 'n'; cum = b; }
      svg += `<rect class="wf ${k}" x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${ww.toFixed(1)}" height="${Math.max(1, y1 - y0).toFixed(1)}"/><text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${(y0 - 6).toFixed(1)}" text-anchor="middle">${s.tot ? '' : s.v >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(s.v)))}</text>`;
      W.wrap(t('ar.mb.' + s.k), 10).slice(0, 2).forEach((l, j) => { svg += `<text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 24 + j * 12}" text-anchor="middle">${esc(l)}</text>`; }); });
    svg += `<line class="ax" x1="6" x2="${w - 6}" y1="${Y(lo)}" y2="${Y(lo)}"/>${lo > 0 ? `<path class="brk" d="M2 ${Y(lo) - 10} l8 -4 M2 ${Y(lo) - 4} l8 -4"/>` : ''}</svg>`;
    const fx = F.num('gmBridge', { G0: B.GM0, V: B.vol, M: B.mix, Pl: B.list, Pd: B.disc, C: B.cost, N: B.nw, Lo: B.lost }, Fmt.eurK(B.GM1));
    const eff = steps.filter(s => !s.tot).sort((a, b) => a.v - b.v), worst = eff[0], best = eff[eff.length - 1];
    slot.innerHTML = W.card({ title: t('ar.mb.title'), per: t('ar.mb.per', { a: SO.label('ytd'), b: SO.label('pytd') }), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ar.mb.gm'), fx, F.num('growth', { x1: B.GM1, x0: B.GM0 }, `<span class="${cls(B.GM1 - B.GM0)}">${Fmt.delta(B.GM0 ? B.GM1 / B.GM0 - 1 : 0)}</span>`, { noBadge: true }))}${tile(t('ar.mb.m'), F.num('gmPct', { GM: B.GM1, R: B.R1 }, Fmt.pct(B.m1, 1)), `<span class="${cls(B.m1 - B.m0)}">${esc(Fmt.pp(B.m1 - B.m0, 1))}</span>`)}
        ${tile(t('ar.mb.disc'), `<span class="${cls(B.disc)}">${esc(sgn(B.disc, Fmt.eurK))}</span>`, esc(t('ar.mb.discSub')))}${tile(t('ar.mb.cost'), `<span class="${cls(B.cost)}">${esc(sgn(B.cost, Fmt.eurK))}</span>`, esc(t('ar.mb.costSub')))}</div>
        ${svg}<p class="insight">${App.md('ar.mb.ins', { w: `<b>${esc(t('ar.mb.' + worst.k))}</b>`, wv: `<b class="${cls(worst.v)}">${esc(sgn(worst.v, Fmt.eurK))}</b>`, b: `<b>${esc(t('ar.mb.' + best.k))}</b>`, bv: `<b class="${cls(best.v)}">${esc(sgn(best.v, Fmt.eurK))}</b>` })}</p><p class="cap">${esc(t('ar.mb.cap'))}</p>` });
  }));

  // ------------------------------------------------------------ the landing: cumulative year
  W.register('afLanding', mount(slot => {
    const Y = AD.months(), ms = []; for (let m = Y.a1; m <= Y.yEnd; m++) ms.push(m);
    const cum = arr => { let s = 0; return ms.map(m => (s += arr(m))); };
    const act = cum(m => m <= Y.b1 ? Y.act[m] : Y.fcm[m]), py = cum(m => Y.act[m - 12]), plan = Y.planOk ? cum(m => Y.plan[m]) : null;
    const w = W.width(slot, 300) - 40, h = 260, pl = 56, pb = 24, mx = Math.max(...act, ...py, ...(plan || [0])) * 1.06, X = i => pl + i / (ms.length - 1) * (w - pl - 110), YY = v => 8 + (1 - v / mx) * (h - pb - 8);
    const path = (vals, a, b) => vals.slice(a, b + 1).map((v, j) => (j ? 'L' : 'M') + X(a + j).toFixed(1) + ' ' + YY(v).toFixed(1)).join('');
    const k = ms.indexOf(Y.b1);
    let svg = `<svg class="ch afl" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('afc.ld.title'))}">`;
    [0, .5, 1].forEach(f => { const v = mx / 1.06 * f; svg += `<line class="gl" x1="${pl}" x2="${w - 110}" y1="${YY(v)}" y2="${YY(v)}"/><text class="ax-t" x="${pl - 6}" y="${YY(v) + 4}" text-anchor="end">${esc(Fmt.eurK(v))}</text>`; });
    svg += `<path class="lpy" d="${path(py, 0, ms.length - 1)}"/>${plan ? `<path class="lpl" d="${path(plan, 0, ms.length - 1)}"/>` : ''}<path class="lac" d="${path(act, 0, k)}"/><path class="lfc" d="${path(act, k, ms.length - 1)}"/>`;
    const end = ms.length - 1, good = !plan || act[end] >= plan[end];
    // end labels: the landing and the plan, pushed apart when they would overlap
    let ya = YY(act[end]) + 4, yp = plan ? YY(plan[end]) + 4 : null; if (plan && Math.abs(ya - yp) < 14) { if (ya <= yp) { ya -= (14 - (yp - ya)) / 2; yp = ya + 14; } else { yp -= (14 - (ya - yp)) / 2; ya = yp + 14; } }
    svg += `<circle class="lend ${good ? 'ok' : 'lo'}" cx="${X(end)}" cy="${YY(act[end])}" r="5"/><text class="ax-l" x="${X(end) + 8}" y="${ya}">${esc(Fmt.eurK(act[end]))}</text>${plan ? `<text class="ax-t" x="${X(end) + 8}" y="${yp}">${esc(t('afc.ld.planE'))} ${esc(Fmt.eurK(plan[end]))}</text>` : ''}`;
    ms.forEach((m, i) => { if (i % 2 === 0) svg += `<text class="ax-t" x="${X(i)}" y="${h - 6}" text-anchor="middle">${esc(mon(m))}</text>`; });
    svg += '</svg>';
    const bt = SO.backtest(), gap = plan ? act[end] - plan[end] : 0;
    // the cumulative gap to plan, month by month: the state at a glance
    let strip = '';
    if (plan) { const gs = act.map((v, i) => v - plan[i]), gm = Math.max(1, ...gs.map(Math.abs)), hh = 90, sw = (w - pl - 110) / ms.length;
      strip = `<div class="dm-sub">${esc(t('afc.ld.strip'))}</div><svg class="ch aflg" viewBox="0 0 ${w} ${hh + 18}" role="img" aria-label="${esc(t('afc.ld.strip'))}"><line class="ax" x1="${pl}" x2="${w - 110}" y1="${hh / 2}" y2="${hh / 2}"/>` +
        gs.map((g, i) => { const bh = Math.abs(g) / gm * (hh / 2 - 4), x = pl + i * sw + 3; return `<rect class="${g >= 0 ? 'p' : 'n'}${i > k ? ' fc' : ''}" x="${x.toFixed(1)}" y="${(g >= 0 ? hh / 2 - bh : hh / 2).toFixed(1)}" width="${(sw - 6).toFixed(1)}" height="${bh.toFixed(1)}"><title>${esc(mon(ms[i]) + ' · ' + sgn(g, Fmt.eurK))}</title></rect>`; }).join('') +
        ms.map((m, i) => i % 2 === 0 ? `<text class="ax-t" x="${(pl + i * sw + sw / 2).toFixed(1)}" y="${hh + 14}" text-anchor="middle">${esc(mon(m))}</text>` : '').join('') + '</svg>'; }
    slot.innerHTML = W.card({ title: t('afc.ld.title'), per: t('afc.ld.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('afc.ld.land'), `<span class="${good ? 'pos' : 'neg'}">${esc(Fmt.eurK(act[end]))}</span>`, esc(t('afc.ld.landSub')))}${plan ? tile(t('afc.ld.plan'), esc(Fmt.eurK(plan[end]))) + tile(t('afc.ld.gap'), `<span class="${cls(gap)}">${esc(sgn(gap, Fmt.eurK))}</span>`, esc(t(gap >= 0 ? 'afc.ld.above' : 'afc.ld.below'))) : ''}${tile(t('afc.ld.err'), F.num('mape', { E: bt.ae, A: bt.A }, '± ' + Fmt.pct(bt.wmape, 1)), esc(t('afc.ld.errSub')))}</div>
        ${svg}${strip}<div class="legend"><span><i class="lg-nw"></i>${esc(t('afc.ld.act'))}</span><span><i class="lg-fc"></i>${esc(t('afc.ld.fc'))}</span>${plan ? `<span><i class="lg-pl"></i>${esc(t('afc.ld.planL'))}</span>` : ''}<span><i class="lg-py"></i>${esc(t('afc.ld.py'))}</span></div>
        <p class="insight">${App.md(plan ? 'afc.ld.ins' : 'afc.ld.insNo', { l: `<b class="${good ? 'pos' : 'neg'}">${esc(Fmt.eurK(act[end]))}</b>`, g: `<b class="${cls(gap)}">${esc(sgn(gap, Fmt.eurK))}</b>`, e: `<b>± ${Fmt.pct(bt.wmape, 1)}</b>` })}</p>` });
  }));
})();
