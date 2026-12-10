/* Sales Ops Manual · Sales Ops App, pages Prices and discounts, Channels and Customer 360 (Year 1, step A5).
   apPrice (discount month by month against last year, leakage against the bar, promotions), apLeaks (customers whose
   discount is far above their peers), apPromo (share of revenue sold on promotion), chMix (channel mix month by month),
   chFlow (each customer's main channel last year → this year), chMulti (value of customers by number of channels),
   c3Card (one customer: search, value, change, risk, 36 months), c3Buy (what they buy against their segment),
   c3Deals (deals, visits, owner history). All read AD.* (engine/appdata.js). */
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
  const mon = m => new Intl.DateTimeFormat(I18N.locale(), { month: 'short', timeZone: 'UTC' }).format(Date.UTC(D.meta.months[m].y, D.meta.months[m].m, 1));
  const chName = k => t('chan.' + P() + '.' + D.channels[k]);
  const segName = i => t('seg.' + P() + '.' + D.segments[i]);
  const grpName = g => P() === 'saas' ? t('plan.' + D.products[g].name) : t('cat.' + P() + '.' + D.cats[g].key);
  const PAL = ['var(--accent)', 'color-mix(in srgb, var(--accent) 60%, var(--card))', 'color-mix(in srgb, var(--accent) 32%, var(--card))', 'var(--q4)', 'var(--q3)', 'var(--q2)', 'color-mix(in srgb, var(--ink) 70%, var(--card))'];

  // ============================================================ Prices and discounts
  W.register('apPrice', mount(slot => {
    const Pr = AD.prices(), w = W.width(slot, 300) - 40, h = 220, pl = 44, pb = 24, ds = Pr.disc.slice(24, 36), dp = Pr.disc.slice(12, 24);
    const all = ds.concat(dp).filter(x => x != null), lo = Math.min(...all) * .9, hi = Math.max(...all) * 1.08, bw = (w - pl - 6) / 12, Y = v => 8 + (1 - (v - lo) / ((hi - lo) || 1)) * (h - pb - 8);
    let svg = `<svg class="ch apd" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ap.pr.title'))}">`;
    [lo, (lo + hi) / 2, hi].forEach(v => { svg += `<line class="gl" x1="${pl}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax-t" x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end">${Fmt.pct(v, 1)}</text>`; });
    ds.forEach((v, i) => { if (v == null) return; const x = pl + i * bw + 4, ww = bw - 8, p0 = dp[i], worse = p0 != null && v > p0;
      svg += `<rect class="${worse ? 'n' : 'p'}" x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${ww.toFixed(1)}" height="${(h - pb - Y(v)).toFixed(1)}"><title>${esc(mon(24 + i) + ' · ' + Fmt.pct(v, 1) + (p0 != null ? ' · ' + t('ap.pr.lastY', { d: Fmt.pct(p0, 1) }) : ''))}</title></rect>`;
      if (p0 != null) svg += `<line class="py" x1="${x.toFixed(1)}" x2="${(x + ww).toFixed(1)}" y1="${Y(p0).toFixed(1)}" y2="${Y(p0).toFixed(1)}"/>`;
      svg += `<text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle">${esc(mon(24 + i))}</text>`; });
    svg += '</svg>';
    const lk = Pr.corrShare, ok = lk <= Pr.leakMax;
    slot.innerHTML = W.card({ title: t('ap.pr.title'), per: t('ap.pr.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('ap.pr.d'), F.num('leak', { pk: Pr.net1, pl: Pr.lst1 }, Fmt.pct(Pr.d1, 1)), `<span class="${Pr.d1 > Pr.d0 ? 'neg' : 'pos'}">${esc(Fmt.pp(Pr.d1 - Pr.d0, 1))}</span> ${esc(t('ao.yr.vsPy'))}`)}
        ${tile(t('ap.pr.leak'), F.num('pctShare', { x: Pr.corrLeak, n: SO.l12net() }, `<span class="${ok ? 'pos' : 'neg'}">${Fmt.pct(lk, 1)}</span>`), esc(t('mat.bar.lower', { b: Fmt.pct(Pr.leakMax, 1) })))}
        ${tile(t('ap.pr.cases'), `<span class="neg">${Fmt.int(Pr.leaks.length)}</span>`, esc(Fmt.eurK(Pr.leakV)))}${tile(t('ap.pr.promo'), F.num('pctShare', { x: Pr.pro1, n: Pr.net1 }, Fmt.pct(Pr.net1 ? Pr.pro1 / Pr.net1 : 0, 1)), esc(t('ap.pr.promoSub', { d: Fmt.pct(Pr.proD1, 0) })))}</div>
        ${svg}<div class="legend"><span><i class="lg-up"></i>${esc(t('ap.pr.less'))}</span><span><i class="lg-dn"></i>${esc(t('ap.pr.more'))}</span><span><i class="lg-py"></i>${esc(t('ao.yr.py'))}</span></div>
        <p class="insight">${App.md('ap.pr.ins', { d: `<b>${Fmt.pct(Pr.d1, 1)}</b>`, c: `<b class="${Pr.d1 > Pr.d0 ? 'neg' : 'pos'}">${esc(Fmt.pp(Pr.d1 - Pr.d0, 1))}</b>`, l: `<b class="${ok ? 'pos' : 'neg'}">${Fmt.pct(lk, 1)}</b>`, b: Fmt.pct(Pr.leakMax, 1) })}</p>` });
  }));

  W.register('apLeaks', {
    mount(slot) {
      const st = { lim: 15 };
      const draw = () => {
        const Pr = AD.prices(), xs = Pr.leaks;
        const body = xs.slice(0, st.lim).map(x => { const c = D.customers[x.cust], o = D.reps[SO.ownerOf(c)]; return `<tr><td>${App.profLink('cust', c.id, c.name)}<div class="cat-p">${esc(segName(c.segment))}</div></td><td class="r neg">${Fmt.pct(x.own, 1)}</td><td class="r">${Fmt.pct(x.peer, 1)}</td><td class="r neg">${esc(Fmt.eurK(x.money))}</td><td>${o ? esc(o.name) : '–'}</td></tr>`; }).join('');
        slot.innerHTML = W.card({ title: t('ap.lk.title'), per: t('ap.lk.per', { n: Fmt.int(xs.length), v: Fmt.eurK(Pr.leakV) }), chips: [filt(), W.chipLive()],
          body: xs.length ? `<div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('app.cu.name'))}</th><th class="r">${esc(t('ap.lk.own'))}</th><th class="r">${esc(t('ap.lk.peer'))}</th><th class="r">${esc(t('ap.lk.cost'))}</th><th>${esc(t('app.cu.owner'))}</th></tr></thead><tbody>${body}</tbody></table></div>
            ${xs.length > st.lim ? `<div class="acts"><button type="button" class="ib" data-more>${esc(t('app.more', { n: Math.min(15, xs.length - st.lim) }))}</button></div>` : ''}<p class="cap">${esc(t('ap.lk.cap'))}</p>` : W.na('ap.lk.none') });
        const more = slot.querySelector('[data-more]'); if (more) more.addEventListener('click', () => { st.lim += 15; W.redraw(slot, draw, '[data-more]'); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ============================================================ Channels
  W.register('chMix', mount(slot => {
    const C = AD.chan(), W0 = W.width(slot, 300), w = W0 - 40 - (W0 > 900 ? 254 : 0), h = 240, pl = 40, pb = 24, bw = (w - pl - 6) / 24;
    const order = Array.from({ length: C.nC }, (_, k) => k).sort((a, b) => C.share(b, 24, 35) - C.share(a, 24, 35)).filter(k => C.share(k, 12, 35) > 0);
    let svg = `<svg class="ch chm" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ch.mx.title'))}">`;
    for (let m = 12; m < 36; m++) { const tot = C.tot(m) || 1, x = pl + (m - 12) * bw + 1; let y = h - pb;
      order.forEach((k, j) => { const hh = C.by[k][m] / tot * (h - pb - 8); y -= hh; svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${hh.toFixed(1)}" style="fill:${PAL[j % PAL.length]}"><title>${esc(mon(m) + ' · ' + chName(k) + ' ' + Fmt.pct(C.by[k][m] / tot, 0))}</title></rect>`; });
      if ((m - 12) % 3 === 0) svg += `<text class="ax-t" x="${(x + bw / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle">${esc(mon(m))}</text>`; }
    [0, .5, 1].forEach(v => { svg += `<text class="ax-t" x="${pl - 6}" y="${(h - pb - v * (h - pb - 8) + 4).toFixed(1)}" text-anchor="end">${Fmt.pct(v, 0)}</text>`; });
    svg += `<line class="ax" x1="${pl + 12 * bw}" x2="${pl + 12 * bw}" y1="8" y2="${h - pb}" stroke-dasharray="3 3"/></svg>`;
    const rows = order.map((k, j) => { const s1 = C.share(k, 24, 35), s0 = C.share(k, 12, 23); return `<div class="row"><span><i class="sw" style="background:${PAL[j % PAL.length]}"></i>${esc(chName(k))}</span><span class="v">${Fmt.pct(s1, 0)}</span><span class="v ${cls(s1 - s0)}">${esc(Fmt.pp(s1 - s0, 1))}</span></div>`; }).join('');
    slot.innerHTML = W.card({ title: t('ch.mx.title'), per: t('ch.mx.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ch.mx.digi'), F.num('pctShare', { x: C.d1, n: 1 }, Fmt.pct(C.d1, 0)), `<span class="${cls(C.d1 - C.d0)}">${esc(Fmt.pp(C.d1 - C.d0, 1))}</span> ${esc(t('ao.yr.vsPy'))}`)}${tile(t('ch.mx.n'), Fmt.int(order.length))}</div>
        <div class="chmw">${svg}<div class="chl3">${rows}</div></div>
        <p class="insight">${App.md('ch.mx.ins', { d: `<b>${Fmt.pct(C.d1, 0)}</b>`, c: `<b class="${cls(C.d1 - C.d0)}">${esc(Fmt.pp(C.d1 - C.d0, 1))}</b>`, k: `<b>${esc(chName(order[0]))}</b>` })}</p><p class="cap">${esc(t('ch.mx.cap'))}</p>` });
  }));

  W.register('chFlow', mount(slot => {
    const C = AD.chan(), nC = C.nC, act = Array.from({ length: nC }, (_, k) => k).filter(k => sum(C.flow[k]) + sum(C.flow.map(r => r[k])) > 0);
    const name = k => k === nC ? t('ch.fl.none') : chName(k), from = act.concat([nC]), to = act.concat([nC]), mx = Math.max(1, ...from.flatMap(a => to.map(b => a === b ? 0 : C.flow[a][b])));
    const cell = (a, b) => { const n = C.flow[a][b]; const k = a === b ? 'eq' : b === nC ? 'dn' : a === nC ? 'nw' : C.digi.indexOf(b) >= 0 && C.digi.indexOf(a) < 0 ? 'up' : 'mv'; return `<td class="mg ${k}" style="--o:${a === b ? .35 : (n / mx).toFixed(3)}">${n ? Fmt.int(n) : ''}</td>`; };
    const moved = from.reduce((s, a) => s + to.reduce((x, b) => x + (a !== b && a !== nC && b !== nC ? C.flow[a][b] : 0), 0), 0);
    slot.innerHTML = W.card({ title: t('ch.fl.title'), per: t('ch.fl.per'), chips: [filt(), W.chipLive()],
      body: `<div class="tscroll"><table class="tbl migt"><thead><tr><th>${esc(t('ac.rfm.from'))} ↓ · ${esc(t('ac.rfm.to'))} →</th>${to.map(b => `<th class="c">${esc(name(b))}</th>`).join('')}</tr></thead><tbody>${from.map(a => `<tr><th>${esc(name(a))}</th>${to.map(b => cell(a, b)).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="legend"><span><i class="lg-up"></i>${esc(t('ch.fl.up'))}</span><span><i class="lg-dn"></i>${esc(t('ch.fl.dn'))}</span><span><i class="lg-nw"></i>${esc(t('ch.fl.nw'))}</span><span><i class="lg-fl"></i>${esc(t('ch.fl.eq'))}</span></div>
        <p class="insight">${App.md('ch.fl.ins', { n: `<b>${Fmt.int(moved)}</b>` })}</p>` });
  }));

  W.register('chMulti', mount(slot => {
    const C = AD.chan(), xs = C.multi.slice(1).map((x, i) => Object.assign({ k: i + 1, avg: x.n ? x.v / x.n : 0 }, x)).filter(x => x.n), mx = Math.max(1, ...xs.map(x => x.avg));
    const rows = xs.map(x => `<div class="row"><span>${esc(t('ch.mu.k' + x.k))} <span class="mut">· ${Fmt.int(x.n)}</span></span><span class="bar"><i style="width:${(x.avg / mx * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="v">${esc(Fmt.eurK(x.avg))}</span></div>`).join('');
    const one = xs.find(x => x.k === 1), many = xs.filter(x => x.k > 1), mAvg = many.length ? sum(many, x => x.v) / sum(many, x => x.n) : 0;
    slot.innerHTML = W.card({ title: t('ch.mu.title'), per: t('ch.mu.per'), chips: [filt(), W.chipLive()],
      body: `<div class="bars-h">${rows}</div><p class="insight">${App.md('ch.mu.ins', { a: `<b>${esc(Fmt.eurK(mAvg))}</b>`, b: `<b>${esc(Fmt.eurK(one ? one.avg : 0))}</b>` })}</p><p class="cap">${esc(t('ch.mu.cap'))}</p>` });
  }));

  // ============================================================ Customer 360
  const pick = () => { const v = State.LS.get('app360.' + P()); return v != null && D.customers[v] ? v : (AD.cust().slice().sort((a, b) => b.v - a.v)[0] || {}).id; };
  App.app360 = id => { State.LS.set('app360.' + P(), id); location.hash = '#c360'; App.render(); };
  W.register('c3Card', {
    mount(slot) {
      const st = { q: '' };
      const draw = () => {
        const id = pick(), X = AD.c360(id); if (!X) { slot.innerHTML = W.card({ title: '', body: W.na('app.f.emptyS') }); return; }
        const c = X.c, r = X.r || { v: 0, v0: 0, why: [], k: -1 }, saas = P() === 'saas', own = D.reps[SO.ownerOf(c)];
        const q = st.q.trim().toLowerCase(), hits = q.length >= 2 ? D.customers.filter(x => x.name.toLowerCase().indexOf(q) >= 0 || String(x.code).toLowerCase().indexOf(q) >= 0).slice(0, 8) : [];
        const w = W.width(slot, 300) - 40, h = 200, pl = 48, pb = 22, mx = Math.max(1, ...X.mon), bw = (w - pl - 4) / 36, Y = v => 8 + (1 - v / mx) * (h - pb - 8);
        let svg = `<svg class="ch c3m" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('c3.chart'))}">`;
        [0, .5, 1].forEach(f => { svg += `<line class="gl" x1="${pl}" x2="${w}" y1="${Y(mx * f)}" y2="${Y(mx * f)}"/><text class="ax-t" x="${pl - 6}" y="${Y(mx * f) + 4}" text-anchor="end">${esc(Fmt.eurK(mx * f))}</text>`; });
        X.mon.forEach((v, m) => { const x = pl + m * bw + 1, yr = m >= 24 ? 'n' : m >= 12 ? 'l' : 'o'; svg += `<rect class="c3 ${yr}${X.vis[m] ? ' vis' : ''}" x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${(h - pb - Y(v)).toFixed(1)}"><title>${esc(mon(m) + ' ' + D.meta.months[m].y + ' · ' + Fmt.eurK(v) + (X.vis[m] ? ' · ' + t('c3.visits', { n: X.vis[m] }) : ''))}</title></rect>`;
          if (X.vis[m]) svg += `<circle class="vd" cx="${(x + bw / 2 - 1).toFixed(1)}" cy="${h - pb + 6}" r="2.5"/>`;
          if (m % 6 === 0) svg += `<text class="ax-t" x="${(x + bw / 2).toFixed(1)}" y="${h - 2}" text-anchor="middle">${esc(mon(m))} ${String(D.meta.months[m].y).slice(2)}</text>`; });
        svg += '</svg>';
        const g = r.v0 > 0 ? r.v / r.v0 - 1 : null;
        slot.innerHTML = W.card({ title: c.name, per: `${c.code} · ${segName(c.segment)} · ${D.regions[c.region].name}${own ? ' · ' + own.name : ''}`, chips: [W.chipLive()],
          body: `<div class="c3s"><label class="sel"><span>${esc(t('c3.search'))}</span><input type="search" data-c3q value="${esc(st.q)}" placeholder="${esc(t('c3.ph'))}"></label>${hits.length ? `<div class="c3h">${hits.map(x => `<button type="button" class="chip btn" data-c3="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}</div>
            <div class="kts">${tile(t(saas ? 'ac.k.arr' : 'ac.k.rev'), esc(Fmt.eurK(r.v)), g == null ? esc(t('ac.pf.new')) : `<span class="${cls(g)}">${Fmt.delta(g)}</span> ${esc(t('ao.yr.vsPy'))}`)}${tile(t('c3.cls'), r.k >= 0 ? 'ABC'[r.k] : '–', r.gap ? esc(t('c3.gap', { g: Fmt.eurK(r.gap) })) : '')}
              ${tile(t('c3.risk'), r.why && r.why.length ? `<span class="neg">${Fmt.int(r.why.length)}</span>` : `<span class="pos">0</span>`, (r.why || []).map(k => esc(W.tp('ac.rk.' + k))).join(', ') || esc(t('c3.noRisk')))}${tile(t('c3.last'), c.daysSince != null ? Fmt.int(c.daysSince) + ' ' + esc(t('ui.unit.days')) : '–', c.cadence ? esc(t('c3.cad', { d: Fmt.int(c.cadence) })) : '')}</div>
            ${svg}<div class="legend"><span><i class="lg-nw"></i>${esc(t('c3.thisY'))}</span><span><i class="lg-c3l"></i>${esc(t('c3.lastY'))}</span><span><i class="lg-vd"></i>${esc(t('c3.visit'))}</span></div>
            ${r.why && r.why.length ? `<p class="insight">${App.md('c3.ins', { d: esc(W.tp('ac.rk.do.' + r.why[0])) })}</p>` : ''}` });
        const inp = slot.querySelector('[data-c3q]');
        inp.addEventListener('input', () => { st.q = inp.value; const pos = inp.selectionStart; draw(); const n2 = slot.querySelector('[data-c3q]'); n2.focus(); n2.setSelectionRange(pos, pos); });
        slot.querySelectorAll('[data-c3]').forEach(b => b.addEventListener('click', () => { st.q = ''; App.app360(+b.dataset.c3); }));
      };
      draw(); return { update: draw, destroy() { } };
    }
  });
  W.register('c3Buy', mount(slot => {
    const X = AD.c360(pick()); if (!X) return; const tot = sum(X.grp, g => g[1]) || 1;
    const rows = X.grp.map(([g, v]) => `<div class="row"><span>${esc(grpName(g))}</span><span class="bar"><i style="width:${(v / X.grp[0][1] * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="v">${esc(Fmt.eurK(v))}</span></div>`).join('');
    const chs = X.ch.map(x => `<span class="chip">${esc(chName(x.k))} · ${Fmt.pct(x.v / (sum(X.ch, y => y.v) || 1), 0)}</span>`).join(' ');
    slot.innerHTML = W.card({ title: t('c3.buy'), per: t('c3.buyPer'), chips: [W.chipLive()],
      body: `${rows ? `<div class="bars-h">${rows}</div>` : W.na('c3.noBuy')}${X.miss.length ? `<div class="dm-sub">${esc(t('c3.miss'))}</div><div class="c3h">${X.miss.map(g => `<span class="chip rk">${esc(grpName(g))}</span>`).join(' ')}</div>` : ''}
        <div class="dm-sub">${esc(t('c3.ch'))}</div><div class="c3h">${chs || '–'}</div>${X.miss.length ? `<p class="insight">${App.md('c3.missIns', { g: `<b>${esc(grpName(X.miss[0]))}</b>` })}</p>` : ''}` });
    void tot;
  }));
  W.register('c3Deals', mount(slot => {
    const X = AD.c360(pick()); if (!X) return;
    const dr = X.deals.slice(0, 8).map(o => `<tr><td>${App.profLink('opp', o.id, t('opp.' + o.type))}</td><td>${esc(o.status === 'open' ? t('stage.' + (o.stage || 'lead')) : t('c3.st.' + o.status))}</td><td class="r">${esc(Fmt.eurK(o.value))}</td><td>${o.lostReason ? esc(t('ad.lr.' + o.lostReason)) : ''}</td></tr>`).join('');
    const v12 = sum(X.vis.slice(24)), v0 = sum(X.vis.slice(12, 24));
    const hist = [X.c.rep0, X.c.rep].filter((v, i, a) => v != null && D.reps[v] && a.indexOf(v) === i).map(r => esc(D.reps[r].name)).join(' → ');
    slot.innerHTML = W.card({ title: t('c3.deals'), per: t('c3.dealsPer'), chips: [W.chipLive()],
      body: `<div class="kts">${tile(t('c3.v12'), Fmt.int(v12), `<span class="${cls(v12 - v0)}">${v12 - v0 >= 0 ? '+' : '−'}${Fmt.int(Math.abs(v12 - v0))}</span> ${esc(t('ao.yr.vsPy'))}`)}${tile(t('c3.openD'), Fmt.int(X.deals.filter(o => o.status === 'open').length))}${tile(t('c3.owners'), hist || '–')}</div>
        ${dr ? `<div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('ad.ls.deal'))}</th><th>${esc(t('ad.ls.stage'))}</th><th class="r">${esc(t('ad.ls.value'))}</th><th>${esc(t('c3.why'))}</th></tr></thead><tbody>${dr}</tbody></table></div>` : `<p class="cap">${esc(t('c3.noDeals'))}</p>`}` });
  }));
})();
