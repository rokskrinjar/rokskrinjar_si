/* Sales Ops Manual · Sales Ops App, pages Sellers and Field and coverage (Year 1, step A2). Each view starts with a chart of
   the state, then goes deeper. Sellers (one page to scroll): asLeague (attainment against plan), asVariance (why each book
   moved: lost, down, up, new), asExpected (attainment against the potential of the territory), asDiscount (discount against
   the company). Field and coverage (tabs): afMap (share of wallet on the map, vacant cells), afBalance (potential and
   workload per seller), afCapacity (hours needed against hours available), afVisits (visits by month, visit → order),
   afRamp (new sellers against their peers). All read AD.* (engine/appdata.js) through the App's filter. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const tile = (label, value, sub, cls) => `<div class="kt${cls ? ' ' + cls : ''}"><span class="kl">${esc(label)}</span><span class="kv">${value}</span>${sub ? `<span class="kd">${sub}</span>` : ''}</div>`;
  const filt = () => AD.isF() ? `<span class="chip">${esc(t('app.f.on'))}</span>` : '';
  const whole = () => `<span class="chip">${esc(t('app.f.whole'))}</span>`;
  const mount = draw => ({ mount(slot) { const d = () => draw(slot); d(); return { update: d, destroy() { } }; } });
  const empty = slot => { slot.innerHTML = W.card({ title: '', body: W.na('app.f.emptyS') }); };
  const sgn = (v, f) => (v >= 0 ? '+' : '−') + f(Math.abs(v));
  const pp = v => Fmt.pp ? Fmt.pp(v, 1) : (v >= 0 ? '+' : '−') + Fmt.num(Math.abs(v * 100), 1) + ' pt';

  // ============================================================ Sellers
  W.register('asLeague', mount(slot => {
    const Lg = AD.league(); if (!Lg.n) return empty(slot);
    const mx = Math.max(1.3, ...Lg.rows.map(x => x.A)), A0 = Lg.A0;
    const rows = Lg.rows.map(x => { const cls = x.A >= 1 ? 'ok' : x.A >= A0 ? 'mid' : 'lo';
      return `<div class="lgr"><span class="lgn">${App.profLink('rep', x.rep, x.r.name)}</span><span class="lgb"><i class="${cls}" style="width:${(Math.min(x.A, mx) / mx * 100).toFixed(1)}%"></i><b style="left:${(1 / mx * 100).toFixed(1)}%"></b><b class="a0" style="left:${(A0 / mx * 100).toFixed(1)}%"></b></span><span class="lgv ${x.A >= 1 ? 'pos' : x.A < A0 ? 'neg' : ''}">${F.num('attain', { R: x.act, Q: x.bud }, Fmt.pct(x.A, 0), { noBadge: true })}</span><span class="lgs">${esc(Fmt.eurK(x.act))} / ${esc(Fmt.eurK(x.bud))}</span></div>`; }).join('');
    slot.innerHTML = W.card({ title: t('as.lg.title'), per: t('as.lg.per', { per: SO.label('ytd') }), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('as.lg.team'), F.num('attain', { R: Lg.act, Q: Lg.bud }, `<span class="${Lg.A >= 1 ? 'pos' : 'neg'}">${Fmt.pct(Lg.A, 0)}</span>`), esc(Fmt.eurK(Lg.act) + ' / ' + Fmt.eurK(Lg.bud)))}${tile(t('as.lg.at'), F.num('shareAtTarget', { k: Lg.k, n: Lg.n }, `${Lg.k} / ${Lg.n}`), '')}
        ${tile(t('as.lg.short'), `<span class="neg">${esc(Fmt.eurK(Lg.short))}</span>`, esc(t('as.lg.shortSub')))}${tile(t('as.lg.vac'), `<span class="${Lg.vac ? 'neg' : 'pos'}">${Fmt.int(Lg.vac)}</span>`, esc(t('as.lg.vacSub')))}</div>
        <div class="lg">${rows}</div><div class="legend"><span><i class="lg-up"></i>${esc(t('as.lg.ok'))}</span><span><i class="lg-fl"></i>${esc(t('as.lg.mid', { a: Fmt.pct(A0, 0) }))}</span><span><i class="lg-dn"></i>${esc(t('as.lg.lo', { a: Fmt.pct(A0, 0) }))}</span></div>
        <p class="insight">${App.md('as.lg.ins', { k: `<b>${Lg.k}</b>`, n: Lg.n, lo: `<b class="neg">${Lg.rows.filter(x => x.A < A0).length}</b>`, a: Fmt.pct(A0, 0) })}</p>` });
  }));

  W.register('asVariance', mount(slot => {
    const V = AD.sellerVar(); if (!V.rows.length) return empty(slot);
    const mx = Math.max(1, ...V.rows.map(o => Math.max(-(o.lost + o.down), o.up + o.nw)));
    const pc = v => (Math.abs(v) / mx * 50).toFixed(2);
    const rows = V.rows.map(o => `<div class="vr"><span class="lgn">${App.profLink('rep', o.r.id, o.r.name)}</span><span class="vbar"><i class="lost" style="right:calc(50% + ${pc(o.down)}%);width:${pc(o.lost)}%"></i><i class="down" style="right:50%;width:${pc(o.down)}%"></i><i class="up" style="left:50%;width:${pc(o.up)}%"></i><i class="nw" style="left:calc(50% + ${pc(o.up)}%);width:${pc(o.nw)}%"></i></span><span class="lgv ${o.d >= 0 ? 'pos' : 'neg'}">${esc(sgn(o.d, Fmt.eurK))}</span></div>`).join('');
    const worst = V.rows[0];
    slot.innerHTML = W.card({ title: t('as.vr.title'), per: t('as.vr.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('as.vr.lost'), `<span class="neg">${esc(sgn(V.lost, Fmt.eurK))}</span>`)}${tile(t('as.vr.down'), `<span class="neg">${esc(sgn(V.down, Fmt.eurK))}</span>`)}${tile(t('as.vr.up'), `<span class="pos">${esc(sgn(V.up, Fmt.eurK))}</span>`)}${tile(t('as.vr.nw'), `<span class="pos">${esc(sgn(V.nw, Fmt.eurK))}</span>`)}</div>
        <div class="lg">${rows}</div><div class="legend"><span><i class="lg-lost"></i>${esc(t('as.vr.lost'))}</span><span><i class="lg-dn"></i>${esc(t('as.vr.down'))}</span><span><i class="lg-up"></i>${esc(t('as.vr.up'))}</span><span><i class="lg-nw2"></i>${esc(t('as.vr.nw'))}</span></div>
        <p class="insight">${App.md('as.vr.ins', { r: `<b>${esc(worst.r.name)}</b>`, d: `<b class="${worst.d >= 0 ? 'pos' : 'neg'}">${esc(sgn(worst.d, Fmt.eurK))}</b>`, l: `<b class="neg">${esc(Fmt.eurK(-worst.lost))}</b>`, n: worst.nLost })}</p>` });
  }));

  W.register('asExpected', mount(slot => {
    const ids = new Set(AD.reps().map(r => r.id)), mb = SO.aboveExpected(), at = new Map(SO.attainment().rows.map(x => [x.rep, x]));
    const rows = mb.rows.filter(x => ids.has(x.rep) && at.get(x.rep) && at.get(x.rep).Om != null).map(x => Object.assign({ Om: at.get(x.rep).Om, r: D.reps[x.rep] }, x)); if (rows.length < 3) return empty(slot);
    const w = Math.min(520, W.width(slot, 260) - 40), h = 260, pl = 40, pb = 28, mo = sum(rows, x => x.Om) / rows.length;
    const xs = rows.map(x => x.Om / mo), ys = rows.map(x => x.A), x0 = Math.min(...xs) * .9, x1 = Math.max(...xs) * 1.05, y0 = Math.min(.4, ...ys), y1 = Math.max(1.3, ...ys);
    const X = v => pl + (v - x0) / (x1 - x0) * (w - pl - 8), Y = v => 8 + (1 - (v - y0) / (y1 - y0)) * (h - pb - 8);
    let svg = `<svg class="ch aex" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('as.ex.title'))}"><line class="gl" x1="${pl}" x2="${w}" y1="${Y(1)}" y2="${Y(1)}"/><text class="ax-t" x="${pl - 4}" y="${Y(1) + 4}" text-anchor="end">100 %</text>`;
    rows.forEach(x => { svg += `<line class="exl" x1="${X(x.Om / mo)}" x2="${X(x.Om / mo)}" y1="${Y(x.exp)}" y2="${Y(x.A)}"/><circle class="pt ${x.eps >= 0 ? 'up' : 'dn'}" cx="${X(x.Om / mo)}" cy="${Y(x.A)}" r="5" data-prof="rep:${x.rep}"><title>${esc(x.r.name + ' · ' + Fmt.pct(x.A, 0) + ' · ' + t('as.ex.exp', { e: Fmt.pct(x.exp, 0) }))}</title></circle>`; });
    svg += `<text class="ax-t" x="${w - 4}" y="${h - 6}" text-anchor="end">${esc(t('as.ex.x'))} →</text><text class="ax-t" x="4" y="12">↑ ${esc(t('as.ex.y'))}</text></svg>`;
    const top = rows.slice().sort((a, b) => b.eps - a.eps)[0], bot = rows.slice().sort((a, b) => a.eps - b.eps)[0];
    slot.innerHTML = W.card({ title: t('as.ex.title'), per: t('as.ex.per'), chips: [filt(), W.chipLive()],
      body: `${svg}<div class="legend"><span><i class="lg-up"></i>${esc(t('as.ex.above'))}</span><span><i class="lg-dn"></i>${esc(t('as.ex.below'))}</span><span>${esc(t('as.ex.line'))}</span></div>
        <p class="insight">${App.md('as.ex.ins', { t: `<b>${esc(top.r.name)}</b>`, tv: F.num('aboveExp', { A: top.A, E: top.exp }, pp(top.eps)), b: `<b>${esc(bot.r.name)}</b>`, bv: F.num('aboveExp', { A: bot.A, E: bot.exp }, pp(bot.eps)) })}</p>` });
  }));

  W.register('asDiscount', mount(slot => {
    const Dc = AD.discounts(); if (!Dc.rows.length) return empty(slot);
    const mx = Math.max(.005, ...Dc.rows.map(x => Math.abs(x.x)));
    // above the average first (the ones to talk to), then the five with the least discount
    const shown = Dc.rows.filter(x => x.x > .0005).concat(Dc.rows.slice(-5));
    const rows = shown.map(x => `<div class="dvr nb"><span class="dl">${App.profLink('rep', x.r.id, x.r.name)}</span><span class="dbar"><i class="${x.x > 0 ? 'n' : 'p'}" style="${x.x >= 0 ? 'left:50%' : 'right:50%'};width:${(Math.abs(x.x) / mx * 50).toFixed(1)}%"></i></span><span class="dv ${x.x > 0 ? 'neg' : 'pos'}">${esc(pp(x.x))}</span></div>`).join('');
    const over = Dc.rows.filter(x => x.x > 0), cost = sum(over, x => x.cost);
    slot.innerHTML = W.card({ title: t('as.dc.title'), per: t('as.dc.per', { a: Fmt.pct(Dc.avg, 1) }), chips: [filt(), W.chipLive()],
      body: `<div class="dvb">${rows}</div><p class="insight">${App.md('as.dc.ins', { n: `<b>${over.length}</b>`, c: `<b class="neg">${esc(Fmt.eurK(cost))}</b>` })}</p><p class="cap">${esc(t('as.dc.cap'))}</p>` });
  }));

  // ============================================================ Field and coverage
  W.register('afMap', mount(slot => {
    const Cm = AD.cells(), G = D.geo, r = G.hexR, vb = G.viewBox || '0 0 300 260';
    const hex = (x, y) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 30); return (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1); }).join(' ');
    const col = c => c.sow == null ? 'var(--sunk)' : `color-mix(in srgb, ${c.sow < .45 ? 'var(--neg)' : 'var(--pos)'} ${Math.round(Math.min(1, Math.abs(c.sow - .45) / .4) * 75 + 10)}%, var(--card))`;
    let svg = `<svg class="ch afm" viewBox="${vb}" role="img" aria-label="${esc(t('af.mp.title'))}">`;
    Cm.cells.forEach(c => { svg += `<polygon class="hx${c.inSlice ? '' : ' off'}${c.vacant ? ' vac' : ''}" points="${hex(c.g.x, c.g.y)}" style="fill:${col(c)}" data-reg="${c.g.reg}"><title>${esc(D.regions[c.g.reg].name + ' · ' + t('af.mp.tip', { n: Fmt.int(c.n), v: Fmt.eurK(c.V), w: Fmt.eurK(c.W), s: c.sow == null ? '–' : Fmt.pct(c.sow, 0) }) + (c.rep ? ' · ' + c.rep.name : ''))}</title></polygon>`; });
    svg += '</svg>';
    slot.innerHTML = W.card({ title: t('af.mp.title'), per: t('af.mp.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('af.mp.sow'), F.num('pctShare', { x: Cm.V, n: Cm.W }, Fmt.pct(Cm.W ? Cm.V / Cm.W : 0, 0)), esc(t('af.mp.sowSub')))}${tile(t('af.mp.gap'), F.num('gap', { W: Cm.W, R: Cm.V }, Fmt.eurK(Math.max(0, Cm.W - Cm.V))), esc(t('af.mp.gapSub')))}
        ${tile(t('af.mp.white'), `<span class="neg">${Fmt.int(Cm.white)}</span>`, esc(t('af.mp.whiteSub')))}${tile(t('af.mp.vac'), `<span class="${Cm.cells.filter(c => c.inSlice && c.vacant).length ? 'neg' : 'pos'}">${Fmt.int(Cm.cells.filter(c => c.inSlice && c.vacant).length)}</span>`, esc(t('af.mp.vacSub')))}</div>
        <div class="afmw">${svg}</div><div class="legend"><span><i class="lg-dn"></i>${esc(t('af.mp.lo'))}</span><span><i class="lg-up"></i>${esc(t('af.mp.hi'))}</span><span><i class="lg-vac"></i>${esc(t('af.mp.vacL'))}</span><span>${esc(t('af.mp.click'))}</span></div>
        <p class="insight">${App.md('af.mp.ins', { s: `<b>${Fmt.pct(Cm.W ? Cm.V / Cm.W : 0, 0)}</b>`, w: `<b>${Fmt.int(Cm.white)}</b>` })}</p>` });
    slot.querySelectorAll('.hx').forEach(h => h.addEventListener('click', () => { const k = +h.dataset.reg; App.appSetF({ region: AD.f().region === k ? -1 : k }); }));
  }));

  W.register('afBalance', mount(slot => {
    const B = AD.balance(); if (!B.rows.length) return empty(slot);
    const mx = Math.max(.1, ...B.rows.map(x => Math.max(Math.abs(x.o), Math.abs(x.h))));
    const bar = v => `<span class="dbar"><i class="${Math.abs(v) <= B.bar ? 'g' : v > 0 ? 'p' : 'n'}" style="${v >= 0 ? 'left:50%' : 'right:50%'};width:${(Math.abs(v) / mx * 50).toFixed(1)}%"></i></span>`;
    const rows = B.rows.map(x => `<div class="blr"><span class="dl">${App.profLink('rep', x.r.id, x.r.name)}</span>${bar(x.o)}<span class="dv">${Fmt.delta(x.o)}</span>${bar(x.h)}<span class="dv">${Fmt.delta(x.h)}</span></div>`).join('');
    const ok = v => v <= B.bar;
    slot.innerHTML = W.card({ title: t('af.bl.title'), per: t('af.bl.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('af.bl.cvO'), F.num('cvOmega', { sd: B.sdO, mu: B.mO }, `<span class="${ok(B.cvO) ? 'pos' : 'neg'}">${Fmt.pct(B.cvO, 1)}</span>`), esc(t('mat.bar.lower', { b: Fmt.pct(B.bar, 0) })))}${tile(t('af.bl.cvH'), `<span class="${ok(B.cvH) ? 'pos' : 'neg'}">${Fmt.pct(B.cvH, 1)}</span>`, esc(t('mat.bar.lower', { b: Fmt.pct(B.bar, 0) })))}</div>
        <div class="blh"><span></span><span>${esc(t('af.bl.o'))}</span><span></span><span>${esc(t('af.bl.h'))}</span><span></span></div><div class="dvb">${rows}</div>
        <div class="legend"><span><i class="lg-ok2"></i>${esc(t('af.bl.in', { b: Fmt.pct(B.bar, 0) }))}</span><span><i class="lg-up"></i>${esc(t('af.bl.over'))}</span><span><i class="lg-dn"></i>${esc(t('af.bl.under'))}</span></div>
        <p class="insight">${App.md('af.bl.ins', { o: `<b class="${ok(B.cvO) ? 'pos' : 'neg'}">${Fmt.pct(B.cvO, 1)}</b>`, b: Fmt.pct(B.bar, 0) })}</p><p class="cap">${esc(t('af.bl.cap'))}</p>` });
  }));

  W.register('afCapacity', mount(slot => {
    const C = SO.capacity(), gap = C.need - C.neff, mx = Math.max(C.need, C.head, C.neff) * 1.1;
    const bar = (k, v, cls) => `<div class="row"><span>${esc(t('af.cp.' + k))}</span><span class="bar"><i style="width:${(v / mx * 100).toFixed(1)}%;background:var(${cls})"></i></span><span class="v">${Fmt.num(v, 1)} FTE</span></div>`;
    const Hm = Math.max(...C.by.map(b => b.H), 1);
    const cls = C.by.map(b => `<div class="row"><span>${esc(t('ac.abc.cls', { k: 'ABC'[b.k] }))} <span class="mut">· ${Fmt.int(b.n)}</span></span><span class="bar"><i style="width:${(b.H / Hm * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="v">${Fmt.int(b.H)} h</span></div>`).join('');
    slot.innerHTML = W.card({ title: t('af.cp.title'), per: t('af.cp.per'), chips: [whole(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('af.cp.need'), F.num('nreps', { Hr: C.Hreq, h: State.a('h'), u: State.a('u') }, Fmt.num(C.need, 1) + ' FTE'))}${tile(t('af.cp.have'), Fmt.num(C.neff, 1) + ' FTE', esc(t('af.cp.haveSub', { n: C.head })))}${tile(t('af.cp.gap'), `<span class="${gap > .5 ? 'neg' : gap < -.5 ? 'pos' : ''}">${gap >= 0 ? '+' : '−'}${Fmt.num(Math.abs(gap), 1)} FTE</span>`, esc(t(gap > .5 ? 'af.cp.short' : gap < -.5 ? 'af.cp.spare' : 'af.cp.even')))}</div>
        <div class="bars-h">${bar('need', C.need, '--neg')}${bar('have', C.neff, '--accent')}${bar('head', C.head, '--q3')}</div>
        <div class="dm-sub">${esc(t('af.cp.byCls'))}</div><div class="bars-h">${cls}</div>
        <p class="insight">${App.md('af.cp.ins', { n: `<b>${Fmt.num(C.need, 1)}</b>`, e: `<b>${Fmt.num(C.neff, 1)}</b>`, w: C.newOnes })}</p>` });
  }));

  W.register('afVisits', mount(slot => {
    const V = AD.visits(); if (!V.rows.length) return empty(slot);
    const mx = Math.max(1, ...V.rows.flatMap(x => x.g)), mo = i => new Intl.DateTimeFormat(I18N.locale(), { month: 'short', timeZone: 'UTC' }).format(Date.UTC(D.meta.months[24 + i].y, D.meta.months[24 + i].m, 1));
    const body = V.rows.slice(0, 30).map(x => `<tr><th>${App.profLink('rep', x.r.id, x.r.name)}</th>${x.g.map(v => `<td class="hm" style="--o:${(v / mx).toFixed(3)}">${v ? Fmt.int(v) : ''}</td>`).join('')}<td class="r">${Fmt.int(x.t)}</td></tr>`).join('');
    const rh = V.byK.filter(b => b.n).map(b => { const now = b.now / b.n, opt = b.opt / b.n, m2 = Math.max(now, opt, .1) * 1.15; return `<div class="row"><span>${esc(t('ac.abc.cls', { k: 'ABC'[b.k] }))}</span><span class="bar"><i style="width:${(now / m2 * 100).toFixed(1)}%;background:var(${now < opt * .8 ? '--neg' : now > opt * 1.25 ? '--q4' : '--pos'})"></i><b class="opt" style="left:${(opt / m2 * 100).toFixed(1)}%"></b></span><span class="v">${Fmt.num(now, 1)} / ${Fmt.num(opt, 1)}</span></div>`; }).join('');
    slot.innerHTML = W.card({ title: t('af.vs.title'), per: t('af.vs.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('af.vs.n'), Fmt.int(V.visits), esc(t('af.vs.nSub')))}${tile(t('af.vs.conv'), F.num('pctShare', { x: V.conv, n: V.visits }, Fmt.pct(V.rate, 0)), esc(t('af.vs.convSub')))}</div>
        <div class="dm-sub">${esc(t('af.vs.rh'))}</div><div class="bars-h">${rh}</div><div class="legend"><span><i class="lg-up"></i>${esc(t('af.vs.okL'))}</span><span><i class="lg-dn"></i>${esc(t('af.vs.loL'))}</span><span><i class="lg-fl"></i>${esc(t('af.vs.hiL'))}</span><span>${esc(t('af.vs.optL'))}</span></div>
        <div class="dm-sub">${esc(t('af.vs.cal'))}</div><div class="tscroll"><table class="tbl hmt vst"><thead><tr><th>${esc(t('app.se.name'))}</th>${Array.from({ length: 12 }, (_, i) => `<th class="c">${esc(mo(i))}</th>`).join('')}<th class="r">${esc(t('af.vs.sum'))}</th></tr></thead><tbody>${body}</tbody></table></div>
        <p class="insight">${App.md('af.vs.ins', { c: `<b>${Fmt.pct(V.rate, 0)}</b>` })}</p>` });
  }));

  W.register('afRamp', mount(slot => {
    const R = SO.ramp(); if (!R.curves || !R.curves.length) return empty(slot);
    const w = W.width(slot, 300) - 40, h = 240, pl = 40, pb = 28, pts = c => c.curve || c.pts || [], tm = Math.max(12, ...R.curves.map(c => { const p = pts(c); return p.length ? p[p.length - 1][0] : 0; }));
    const X = v => pl + v / tm * (w - pl - 10), Y = v => 8 + (1 - Math.min(1.4, v) / 1.4) * (h - pb - 8);
    let svg = `<svg class="ch arp" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('af.rp.title'))}">`;
    [0, .5, 1].forEach(v => { svg += `<line class="gl" x1="${pl}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax-t" x="${pl - 4}" y="${Y(v) + 4}" text-anchor="end">${Fmt.pct(v, 0)}</text>`; });
    R.curves.forEach(c => { const p = pts(c); if (!Array.isArray(p) || !p.length) return; svg += `<path class="rpl" d="${p.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('')}"/>`; });
    const tau = State.a('rampTau'); svg += `<path class="rpm" d="${Array.from({ length: tm + 1 }, (_, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(1 - Math.exp(-i / tau)).toFixed(1)).join('')}"/>`;
    svg += `<text class="ax-t" x="${w - 4}" y="${h - 6}" text-anchor="end">${esc(t('af.rp.x'))} →</text></svg>`;
    slot.innerHTML = W.card({ title: t('af.rp.title'), per: t('af.rp.per'), chips: [whole(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('af.rp.n'), Fmt.int(R.hires))}${tile(t('af.rp.med'), R.med != null ? Fmt.num(R.med, 1) + ' ' + t('ui.unit.months') : '–', esc(t('af.rp.medSub')))}${tile(t('af.rp.tau'), Fmt.num(tau, 1) + ' ' + t('ui.unit.months'), esc(t('af.rp.tauSub')))}</div>
        ${svg}<div class="legend"><span><i class="lg-fl"></i>${esc(t('af.rp.each'))}</span><span><i class="lg-nw"></i>${esc(t('af.rp.model'))}</span></div>
        <p class="insight">${App.md('af.rp.ins', { m: `<b>${R.med != null ? Fmt.num(R.med, 1) : '–'}</b>` })}</p>` });
  }));
})();
