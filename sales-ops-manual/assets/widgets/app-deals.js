/* Sales Ops Manual · Sales Ops App, page Pipeline and deals (Year 1, step A4), for every industry. Tabs: adFunnel (stages,
   coverage of the next quarter, overdue deals, win rate), adAging (age × value of open deals, overdue in red), adWinLoss
   (win rate by quarter and segment, why deals are lost, discount on won against lost), adSpeed (cycle time and velocity),
   adList (open deals). All read AD.deals() (engine/appdata.js) through the App's filter. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const P = () => State.preset;
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const tile = (label, value, sub, cls) => `<div class="kt${cls ? ' ' + cls : ''}"><span class="kl">${esc(label)}</span><span class="kv">${value}</span>${sub ? `<span class="kd">${sub}</span>` : ''}</div>`;
  const filt = () => AD.isF() ? `<span class="chip">${esc(t('app.f.on'))}</span>` : '';
  const mount = draw => ({ mount(slot) { const d = () => draw(slot); d(); return { update: d, destroy() { } }; } });
  const empty = slot => { slot.innerHTML = W.card({ title: '', body: W.na('ad.none') }); };
  const segName = i => t('seg.' + P() + '.' + D.segments[i]);
  const oppName = o => t('opp.' + o.type) + (o.cust != null ? ' · ' + D.customers[o.cust].name : '');
  const monY = m => new Intl.DateTimeFormat(I18N.locale(), { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(SO.calendar()[Math.min(47, m)].y, SO.calendar()[Math.min(47, m)].m, 1));
  const winF = (W_, L_, txt) => F.num('winRate', { W: W_, Lo: L_ }, txt);

  // ------------------------------------------------------------ the funnel: stages, coverage, overdue, win rate
  W.register('adFunnel', mount(slot => {
    const Dl = AD.deals(); if (!Dl.open.length && !Dl.closed.length) return empty(slot);
    const mx = Math.max(1, ...Dl.st.map(s => s.v));
    const rows = Dl.st.map(s => `<div class="fnr"><span class="fnl">${esc(t('stage.' + s.k))} <span class="mut">· ${Fmt.int(s.n)}</span></span><span class="fnb"><i class="v" style="width:${(s.v / mx * 100).toFixed(1)}%"></i><i class="w" style="width:${(s.wv / mx * 100).toFixed(1)}%"></i></span><span class="fnv">${esc(Fmt.eurK(s.v))}<small>${esc(Fmt.eurK(s.wv))}</small></span></div>`).join('');
    const cov = F.num('pipeCov', { P: Dl.pv, G: Dl.G, w: Dl.w }, `<span class="${Dl.cov >= 1 ? 'pos' : 'neg'}">${Fmt.pct(Dl.cov, 0)}</span>`);
    const od = Dl.overdue;
    slot.innerHTML = W.card({ title: t('ad.fn.title'), per: t('ad.fn.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ad.fn.open'), esc(Fmt.eurK(Dl.pvAll)), esc(t('ad.fn.openSub', { n: Fmt.int(Dl.open.length), w: Fmt.eurK(Dl.wvAll) })))}${tile(t('ad.fn.cov'), cov, esc(t('ad.fn.covSub')))}
        ${tile(t('ad.fn.od'), `<span class="${od.length ? 'neg' : 'pos'}">${Fmt.int(od.length)}</span>`, esc(Fmt.eurK(sum(od, o => o.value))))}${tile(t('ad.fn.win'), winF(Dl.won.length, Dl.lost.length, Fmt.pct(Dl.w, 0)), esc(t('ad.fn.winSub', { n: Fmt.int(Dl.closed.length) })))}</div>
        <div class="fn">${rows}</div><div class="legend"><span><i class="lg-nw"></i>${esc(t('ad.fn.v'))}</span><span><i class="lg-wv"></i>${esc(t('ad.fn.wv'))}</span></div>
        <p class="insight">${App.md(Dl.cov >= 1 ? 'ad.fn.insOk' : 'ad.fn.insLo', { c: `<b class="${Dl.cov >= 1 ? 'pos' : 'neg'}">${Fmt.pct(Dl.cov, 0)}</b>`, n: `<b>${Fmt.int(od.length)}</b>`, v: `<b class="neg">${esc(Fmt.eurK(sum(od, o => o.value)))}</b>` })}</p>` });
  }));

  // ------------------------------------------------------------ ageing: age × value, overdue in red
  W.register('adAging', mount(slot => {
    const Dl = AD.deals(); if (!Dl.open.length) return empty(slot);
    const w = W.width(slot, 300) - 40, h = 280, pl = 54, pb = 28, ages = Dl.open.map(Dl.age), vs = Dl.open.map(o => o.value);
    const ax = Math.max(60, ...ages) * 1.05, v0 = Math.log10(Math.max(1, Math.min(...vs))) - .1, v1 = Math.log10(Math.max(...vs)) + .1;
    const X = a => pl + a / ax * (w - pl - 10), Y = v => 8 + (1 - (Math.log10(Math.max(1, v)) - v0) / ((v1 - v0) || 1)) * (h - pb - 8);
    let svg = `<svg class="ch adg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ad.ag.title'))}">`;
    for (let e = Math.ceil(v0); e <= Math.floor(v1); e++) svg += `<line class="gl" x1="${pl}" x2="${w}" y1="${Y(10 ** e)}" y2="${Y(10 ** e)}"/><text class="ax-t" x="${pl - 6}" y="${Y(10 ** e) + 4}" text-anchor="end">${esc(Fmt.eurK(10 ** e))}</text>`;
    const cyc = Dl.cycMed; if (cyc) svg += `<line class="cy" x1="${X(cyc)}" x2="${X(cyc)}" y1="8" y2="${h - pb}"/><text class="ax-t" x="${X(cyc) + 4}" y="18">${esc(t('ad.ag.cyc', { d: Fmt.int(cyc) }))}</text>`;
    Dl.open.forEach(o => { const od = o.expClose < 36; svg += `<circle class="pt ${od ? 'dn' : 'nw'}" cx="${X(Dl.age(o)).toFixed(1)}" cy="${Y(o.value).toFixed(1)}" r="${(3 + 5 * (o.prob || .2)).toFixed(1)}" data-prof="opp:${o.id}"><title>${esc(oppName(o) + ' · ' + Fmt.eurK(o.value) + ' · ' + t('stage.' + (o.stage || 'lead')))}</title></circle>`; });
    for (let d = 0; d <= ax; d += ax > 400 ? 180 : 90) svg += `<text class="ax-t" x="${X(d)}" y="${h - 8}" text-anchor="middle">${Fmt.int(d)}</text>`;
    svg += `<text class="ax-l" x="${w - 4}" y="${h - pb - 6}" text-anchor="end">${esc(t('ad.ag.x'))} →</text></svg>`;
    const old = Dl.open.filter(o => Dl.age(o) > (cyc || 90) * 1.5);
    slot.innerHTML = W.card({ title: t('ad.ag.title'), per: t('ad.ag.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ad.ag.od'), `<span class="neg">${Fmt.int(Dl.overdue.length)}</span>`, esc(Fmt.eurK(sum(Dl.overdue, o => o.value))))}${tile(t('ad.ag.old'), `<span class="${old.length ? 'neg' : 'pos'}">${Fmt.int(old.length)}</span>`, esc(t('ad.ag.oldSub')))}</div>${svg}
        <div class="legend"><span><i class="lg-dn"></i>${esc(t('ad.ag.odL'))}</span><span><i class="lg-nw"></i>${esc(t('ad.ag.okL'))}</span><span>${esc(t('ad.ag.size'))}</span></div>
        <p class="insight">${App.md('ad.ag.ins', { n: `<b>${Fmt.int(old.length)}</b>`, d: Fmt.int(cyc) })}</p>` });
  }));

  // ------------------------------------------------------------ won and lost
  W.register('adWinLoss', mount(slot => {
    const Dl = AD.deals(); if (!Dl.closed.length) return empty(slot);
    const avg = Dl.w, qn = q => { const m = 24 + q * 3; return monY(m) + '–' + monY(m + 2).split(' ')[0]; };
    const qb = Dl.qs.map(x => x.w == null ? '' : `<div class="row"><span>${esc(qn(x.q))} <span class="mut">· ${Fmt.int(x.n)}</span></span><span class="bar"><i style="width:${(x.w * 100).toFixed(1)}%;background:var(${x.w >= avg ? '--pos' : '--neg'})"></i><b class="opt" style="left:${(avg * 100).toFixed(1)}%"></b></span><span class="v">${Fmt.pct(x.w, 0)}</span></div>`).join('');
    const sb = Dl.bySeg.map(x => `<div class="row clk" role="button" tabindex="0" data-wseg="${x.k}"><span>${esc(segName(x.k))} <span class="mut">· ${Fmt.int(x.n)}</span></span><span class="bar"><i style="width:${(x.w * 100).toFixed(1)}%;background:var(${x.w >= avg ? '--pos' : '--neg'})"></i><b class="opt" style="left:${(avg * 100).toFixed(1)}%"></b></span><span class="v">${winF(x.won, x.lost, Fmt.pct(x.w, 0))}</span></div>`).join('');
    const rm = Math.max(1, ...Dl.reasons.map(x => x.v)), totL = sum(Dl.reasons, x => x.v);
    const rb = Dl.reasons.map(x => `<div class="row"><span>${esc(t('ad.lr.' + x.k))} <span class="mut">· ${Fmt.int(x.n)}</span></span><span class="bar"><i style="width:${(x.v / rm * 100).toFixed(1)}%;background:var(--neg)"></i></span><span class="v">${esc(Fmt.eurK(x.v))}</span></div>`).join('');
    const top = Dl.reasons[0];
    slot.innerHTML = W.card({ title: t('ad.wl.title'), per: t('ad.wl.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ad.wl.w'), winF(Dl.won.length, Dl.lost.length, Fmt.pct(avg, 0)), esc(t('ad.wl.wSub', { w: Fmt.int(Dl.won.length), l: Fmt.int(Dl.lost.length) })))}${tile(t('ad.wl.lostV'), `<span class="neg">${esc(Fmt.eurK(totL))}</span>`)}
        ${Dl.discWon != null ? tile(t('ad.wl.dW'), Fmt.pct(Dl.discWon, 1)) + tile(t('ad.wl.dL'), Fmt.pct(Dl.discLost, 1)) : ''}</div>
        <div class="wlg"><div><div class="dm-sub">${esc(t('ad.wl.byQ'))}</div><div class="bars-h">${qb}</div><div class="dm-sub">${esc(t('ad.wl.bySeg'))}</div><div class="bars-h">${sb}</div></div>
        <div><div class="dm-sub">${esc(t('ad.wl.why'))}</div><div class="bars-h">${rb}</div></div></div>
        <div class="legend"><span><i class="lg-up"></i>${esc(t('ad.wl.above'))}</span><span><i class="lg-dn"></i>${esc(t('ad.wl.below'))}</span><span>${esc(t('ad.wl.line'))}</span></div>
        <p class="insight">${App.md('ad.wl.ins', { r: top ? `<b>${esc(t('ad.lr.' + top.k))}</b>` : '–', v: top ? `<b class="neg">${esc(Fmt.eurK(top.v))}</b>` : '', dw: Dl.discWon != null ? `<b>${Fmt.pct(Dl.discWon, 1)}</b>` : '–', dl: Dl.discLost != null ? `<b>${Fmt.pct(Dl.discLost, 1)}</b>` : '–' })}</p><p class="cap">${esc(t('ad.wl.cap'))}</p>` });
    slot.querySelectorAll('[data-wseg]').forEach(b => b.addEventListener('click', e => { if (e.target.closest('[data-f]')) return; App.appSetF({ seg: AD.f().seg === +b.dataset.wseg ? -1 : +b.dataset.wseg }); }));
  }));

  // ------------------------------------------------------------ speed: cycle time and velocity
  W.register('adSpeed', mount(slot => {
    const Dl = AD.deals(); if (!Dl.cyc.length) return empty(slot);
    const bins = [30, 60, 90, 120, 180, 270, 365, Infinity], cnt = bins.map(() => 0); Dl.cyc.forEach(d => { const i = bins.findIndex(b => d <= b); cnt[i]++; });
    const mx = Math.max(1, ...cnt), lab = i => i === 0 ? '≤ 30' : bins[i] === Infinity ? '> 365' : (bins[i - 1] + 1) + '–' + bins[i];
    const hb = cnt.map((n, i) => `<div class="row"><span>${esc(lab(i))} ${esc(t('ui.unit.days'))}</span><span class="bar"><i style="width:${(n / mx * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="v">${Fmt.int(n)}</span></div>`).join('');
    const vel = F.num('velocity', { N: Dl.open.length, w: Dl.w, A: Dl.Aw, T: Dl.cycMed }, Fmt.eurK(Dl.vel * 30.4));
    slot.innerHTML = W.card({ title: t('ad.sp.title'), per: t('ad.sp.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ad.sp.cyc'), F.num('cycleTime', { med: Dl.cycMed / 30.4, n: Dl.cyc.length }, Fmt.int(Dl.cycMed) + ' ' + t('ui.unit.days')), esc(t('ad.sp.cycSub', { n: Fmt.int(Dl.cyc.length) })))}${tile(t('ad.sp.vel'), vel, esc(t('ad.sp.velSub')))}${tile(t('ad.sp.size'), esc(Fmt.eurK(Dl.Aw)), esc(t('ad.sp.sizeSub')))}</div>
        <div class="dm-sub">${esc(t('ad.sp.hist'))}</div><div class="bars-h">${hb}</div>
        <p class="insight">${App.md('ad.sp.ins', { d: `<b>${Fmt.int(Dl.cycMed)}</b>`, v: `<b>${esc(Fmt.eurK(Dl.vel * 30.4))}</b>` })}</p><p class="cap">${esc(t('ad.sp.cap'))}</p>` });
  }));

  // ------------------------------------------------------------ the list of open deals
  W.register('adList', {
    mount(slot) {
      const st = { lim: 30 };
      const draw = () => {
        const Dl = AD.deals(), rows = Dl.open.slice().sort((a, b) => b.value - a.value);
        const body = rows.slice(0, st.lim).map(o => { const od = o.expClose < 36, r = D.reps[o.rep];
          return `<tr${od ? ' class="rk"' : ''}><td>${App.profLink('opp', o.id, oppName(o))}</td><td>${esc(t('stage.' + (o.stage || 'lead')))}</td><td class="r">${esc(Fmt.eurK(o.value))}</td><td class="r">${o.prob != null ? Fmt.pct(o.prob, 0) : '–'}</td><td>${esc(monY(o.expClose))}${od ? ` <span class="chip rk">${esc(t('ad.ls.od'))}</span>` : ''}</td><td>${r ? esc(r.name) : '–'}</td><td class="r">${Fmt.int(Dl.age(o))}</td></tr>`; }).join('');
        slot.innerHTML = W.card({ title: t('ad.ls.title'), per: t('ad.ls.per', { n: Fmt.int(rows.length), v: Fmt.eurK(Dl.pvAll) }), chips: [filt(), W.chipLive()],
          body: rows.length ? `<div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('ad.ls.deal'))}</th><th>${esc(t('ad.ls.stage'))}</th><th class="r">${esc(t('ad.ls.value'))}</th><th class="r">${esc(t('ad.ls.prob'))}</th><th>${esc(t('ad.ls.close'))}</th><th>${esc(t('app.cu.owner'))}</th><th class="r">${esc(t('ad.ls.age'))}</th></tr></thead><tbody>${body}</tbody></table></div>
            ${rows.length > st.lim ? `<div class="acts"><button type="button" class="ib" data-more>${esc(t('app.more', { n: Math.min(30, rows.length - st.lim) }))}</button></div>` : ''}` : W.na('ad.none') });
        const more = slot.querySelector('[data-more]'); if (more) more.addEventListener('click', () => { st.lim += 30; W.redraw(slot, draw, '[data-more]'); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });
})();
