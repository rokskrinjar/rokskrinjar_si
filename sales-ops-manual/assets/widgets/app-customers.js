/* Sales Ops Manual · Sales Ops App, page Customers (Year 1). Every view starts with a chart of the state (good or bad at a
   glance), then goes deeper; the list is the last tab. All views read AD.* (engine/appdata.js) through the App's filter.
   acPortfolio (every customer as a point: value × change), acMoves (where the change came from, click to filter),
   acAbc (concentration), acRfm (RFM grid and moves between segments; SaaS: usage health), acRisk (at-risk customers by
   reason with a work list), acFlow (revenue from new, lost and kept customers, causes of loss), acCohorts (survival by
   start quarter), acSpace (who buys which group against the segment, gap to potential), acRenew (SaaS renewals). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const P = () => State.preset, saas = () => P() === 'saas';
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const segName = i => t('seg.' + P() + '.' + D.segments[i]);
  const grpName = g => P() === 'saas' ? t('plan.' + D.products[g].name) : t('cat.' + P() + '.' + D.cats[g].key);
  const tile = (label, value, sub, cls) => `<div class="kt${cls ? ' ' + cls : ''}"><span class="kl">${esc(label)}</span><span class="kv">${value}</span>${sub ? `<span class="kd">${sub}</span>` : ''}</div>`;
  const dlt = (x1, x0, good) => { if (!x0) return ''; const d = x1 / x0 - 1; return F.num('growth', { x1, x0 }, `<span class="${(d >= 0) === (good !== -1) ? 'pos' : 'neg'}">${Fmt.delta(d)}</span>`, { noBadge: true }); };
  const share = (x, n, d) => F.num('pctShare', { x, n }, Fmt.pct(n ? x / n : 0, d == null ? 0 : d));
  const filt = () => AD.isF() ? `<span class="chip">${esc(t('app.f.on'))}</span>` : '';
  const mount = draw => ({ mount(slot) { const d = () => draw(slot); d(); return { update: d, destroy() { } }; } });
  const empty = slot => { slot.innerHTML = W.card({ title: '', body: W.na('app.f.empty') }); };

  // ------------------------------------------------------------ portfolio: every customer as a point
  W.register('acPortfolio', mount(slot => {
    const R = AD.cust(), S = AD.custSum(), drop = State.a('dropMin');
    // A and B customers carry the value; C customers and new ones (no year before) are counted under the chart
    const act = R.filter(r => r.active), pts = act.filter(r => r.k >= 0 && r.k <= 1 && r.g != null); if (!pts.length) return empty(slot);
    const nC = act.filter(r => r.k === 2).length, nNew = act.filter(r => r.g == null).length;
    const w = W.width(slot, 300) - 40, h = w < 520 ? 320 : 400, pl = 44, pb = 28, pt = 26, pr = 10;
    const lv = pts.map(r => Math.log10(Math.max(1, r.v))), x0 = Math.floor(Math.min(...lv)), x1 = Math.ceil(Math.max(...lv));
    const X = v => pl + (Math.log10(Math.max(1, v)) - x0) / ((x1 - x0) || 1) * (w - pl - pr), Y = g => pt + (1 - (Math.max(-1, Math.min(1, g)) + 1) / 2) * (h - pt - pb);
    const gmax = Math.max(1, ...pts.map(r => r.gap));
    let svg = `<svg class="ch acp" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ac.pf.aria'))}">`;
    // bands: decline beyond the bar (red), growth (green)
    svg += `<rect class="bd-neg" x="${pl}" y="${Y(-drop)}" width="${w - pl - pr}" height="${Y(-1) - Y(-drop)}"/><rect class="bd-pos" x="${pl}" y="${Y(1)}" width="${w - pl - pr}" height="${Y(0) - Y(1)}"/>`;
    [-1, -.5, 0, .5, 1].forEach(g => { svg += `<line class="gl" x1="${pl}" x2="${w - pr}" y1="${Y(g)}" y2="${Y(g)}"/><text class="ax-t" x="${pl - 6}" y="${Y(g) + 4}" text-anchor="end">${g > 0 ? '+' : g < 0 ? '−' : ''}${Math.abs(g * 100)} %</text>`; });
    for (let e = x0; e <= x1; e++) svg += `<line class="gl" x1="${X(10 ** e)}" x2="${X(10 ** e)}" y1="${pt}" y2="${h - pb}"/><text class="ax-t" x="${X(10 ** e)}" y="${h - 8}" text-anchor="${e === x1 ? 'end' : e === x0 ? 'start' : 'middle'}">${esc(Fmt.eurK(10 ** e))}</text>`;
    pts.sort((a, b) => b.gap - a.gap).forEach(r => {
      const g = r.g == null ? 1 : r.g, cls = r.g == null ? 'nw' : g >= .05 ? 'up' : g <= -drop ? 'dn' : 'fl', rad = 2 + 5 * Math.sqrt(r.gap / gmax);
      svg += `<circle class="pt ${cls}${r.risk ? ' rk' : ''}" cx="${X(r.v).toFixed(1)}" cy="${Y(g).toFixed(1)}" r="${rad.toFixed(1)}" data-prof="cust:${r.id}"><title>${esc(r.c.name + ' · ' + Fmt.eurK(r.v) + ' · ' + (r.g == null ? t('ac.pf.new') : Fmt.delta(r.g)))}</title></circle>`;
    });
    svg += `<text class="ax-l" x="${w - pr}" y="${h - pb - 6}" text-anchor="end">${esc(t(saas() ? 'ac.pf.xS' : 'ac.pf.x'))} →</text><text class="ax-l" x="${pl - 40}" y="12">↑ ${esc(t('ac.pf.y'))}</text></svg>`;
    const seg = AD.custMoves().seg[0];
    const kpis = `<div class="kts">${tile(t('ac.k.n'), Fmt.int(S.n1), dlt(S.n1, S.n0))}${tile(t(saas() ? 'ac.k.arr' : 'ac.k.rev'), Fmt.eurK(S.V1), dlt(S.V1, S.V0))}
      ${tile(t('ac.k.down'), `<span class="neg">${Fmt.int(S.nDown)}</span>`, `<span class="neg">−${esc(Fmt.eurK(S.vDown))}</span>`)}${tile(t('ac.k.risk'), `<span class="neg">${Fmt.int(S.nRisk)}</span>`, `${esc(Fmt.eurK(S.vRisk))} ${esc(t('ac.k.atStake'))}`)}</div>`;
    slot.innerHTML = W.card({ title: t('ac.pf.title'), per: t(saas() ? 'ac.pf.perS' : 'ac.pf.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `${kpis}${svg}<div class="legend"><span><i class="lg-up"></i>${esc(t('ac.pf.up'))}</span><span><i class="lg-fl"></i>${esc(t('ac.pf.fl'))}</span><span><i class="lg-dn"></i>${esc(t('ac.pf.dn', { d: Fmt.pct(drop, 0) }))}</span><span><i class="lg-rk"></i>${esc(t('ac.pf.rk'))}</span><span>${esc(t('ac.pf.size'))}</span></div>
        <p class="cap">${esc(t('ac.pf.cap', { c: Fmt.int(nC), n: Fmt.int(nNew) }))}</p>
        <p class="insight">${App.md('ac.pf.ins', { a: `<b>${Fmt.int(S.aDown)}</b>`, d: Fmt.pct(drop, 0), v: `<b class="neg">−${esc(Fmt.eurK(S.vDown))}</b>`, s: seg ? `<b>${esc(segName(seg.k))}</b>` : '–', sd: seg ? `<b class="${seg.d >= 0 ? 'pos' : 'neg'}">${seg.d >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(seg.d)))}</b>` : '' })}</p>` });
  }));

  // ------------------------------------------------------------ where the change came from (click to filter)
  W.register('acMoves', mount(slot => {
    const M = AD.custMoves(), f = AD.f();
    const list = (rows, key, name) => { const mx = Math.max(1, ...rows.map(r => Math.abs(r.d)));
      return `<div class="dvb">${rows.map(r => `<button type="button" class="dvr${f[key] === r.k ? ' on' : ''}" data-mv="${key}:${r.k}" title="${esc(t('ac.mv.click'))}"><span class="dl">${esc(name(r.k))}</span><span class="dbar"><i class="${r.d >= 0 ? 'p' : 'n'}" style="${r.d >= 0 ? 'left:50%' : 'right:50%'};width:${(Math.abs(r.d) / mx * 50).toFixed(1)}%"></i></span><span class="dv ${r.d >= 0 ? 'pos' : 'neg'}">${r.d >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(r.d)))}</span></button>`).join('')}</div>`; };
    const worst = M.seg[0], best = M.seg[M.seg.length - 1];
    slot.innerHTML = W.card({ title: t('ac.mv.title'), per: t('ac.mv.per'), chips: [filt(), W.chipLive()],
      body: `<div class="dvcols"><div><div class="dm-sub">${esc(t('app.f.seg'))}</div>${list(M.seg, 'seg', segName)}</div><div><div class="dm-sub">${esc(t('app.f.region'))}</div>${list(M.region, 'region', k => D.regions[k].name)}</div></div>
        <p class="insight">${App.md('ac.mv.ins', { w: `<b>${esc(segName(worst.k))}</b>`, wd: `<b class="${worst.d >= 0 ? 'pos' : 'neg'}">${worst.d >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(worst.d)))}</b>`, b: `<b>${esc(segName(best.k))}</b>`, bd: `<b class="${best.d >= 0 ? 'pos' : 'neg'}">${best.d >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(best.d)))}</b>` })}</p>
        <p class="cap">${esc(t('ac.mv.cap'))}</p>` });
    slot.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.mv.split(':'); App.appSetF({ [k]: AD.f()[k] === +v ? -1 : +v }); }));
  }));

  // ------------------------------------------------------------ concentration: ABC and the Lorenz curve
  W.register('acAbc', mount(slot => {
    const A = AD.abc(); if (!A.N) return empty(slot);
    const bar = (key, tot) => `<div class="stk">${A.by.map(b => `<i class="c${b.k}" style="width:${(tot ? b[key] / tot * 100 : 0).toFixed(2)}%" title="${'ABC'[b.k]} · ${Fmt.pct(tot ? b[key] / tot : 0, 0)}">${tot && b[key] / tot > .07 ? `${'ABC'[b.k]} ${Fmt.pct(b[key] / tot, 0)}` : ''}</i>`).join('')}</div>`;
    const w = Math.min(320, W.width(slot, 260) - 40), h = w, sx = x => 30 + x * (w - 40), sy = y => h - 26 - y * (h - 40);
    let lz = `<svg class="ch lzc" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ac.abc.lz'))}"><line class="gl" x1="${sx(0)}" y1="${sy(0)}" x2="${sx(1)}" y2="${sy(1)}"/>`;
    lz += `<path class="lz" d="${A.pts.map((p, i) => (i ? 'L' : 'M') + sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1)).join('')}"/><line class="ax" x1="${sx(.2)}" x2="${sx(.2)}" y1="${sy(0)}" y2="${sy(A.top20)}" stroke-dasharray="3 3"/><circle class="lzp" cx="${sx(.2)}" cy="${sy(A.top20)}" r="4"/>`;
    lz += `<text class="ax-t" x="${sx(.2) + 6}" y="${sy(A.top20) + 4}">${esc(Fmt.pct(A.top20, 0))}</text><text class="ax-t" x="${sx(1)}" y="${h - 8}" text-anchor="end">${esc(t('ac.abc.xl'))}</text><text class="ax-t" x="${sx(0)}" y="${sy(1) - 4}">${esc(t('ac.abc.yl'))}</text></svg>`;
    slot.innerHTML = W.card({ title: t('ac.abc.title'), per: t('ac.abc.per'), chips: [filt(), W.chipLive()],
      body: `<div class="abcg"><div><div class="dm-sub">${esc(t('ac.abc.cust'))}</div>${bar('n', A.N)}<div class="dm-sub">${esc(t(saas() ? 'ac.abc.arr' : 'ac.abc.rev'))}</div>${bar('v', A.V)}
        <div class="kts">${A.by.map(b => tile(t('ac.abc.cls', { k: 'ABC'[b.k] }), Fmt.int(b.n), esc(Fmt.eurK(b.v)))).join('')}</div></div><div>${lz}</div></div>
        <p class="insight">${App.md('ac.abc.ins', { n: `<b>${Fmt.int(A.n20)}</b>`, s: share(A.top20 * A.V, A.V), a: `<b>${Fmt.int(A.by[0].n)}</b>` })}</p>` });
  }));

  // ------------------------------------------------------------ RFM grid and moves between segments (SaaS: usage health)
  const RANK = { champ: 4, core: 3, newc: 2, slip: 1, sleep: 0, lost: -1 };
  W.register('acRfm', mount(slot => {
    if (saas()) return usageHealth(slot);
    const F_ = AD.rfm(); if (!F_.applicable || !F_.n) return empty(slot);
    const mxm = Math.max(...F_.grid.flat().map(c => c.m), 1);
    const grid = `<div class="rfmg"><div class="rfm-yl">${esc(t('ac.rfm.r'))}</div><table class="rfmt"><tbody>${F_.grid.map((row, i) => `<tr><th>${i === 0 ? esc(t('ac.rfm.recent')) : i === 4 ? esc(t('ac.rfm.old')) : ''}</th>${row.map(c => `<td style="--o:${(c.m / mxm).toFixed(3)}" title="${Fmt.int(c.n)} · ${esc(Fmt.eurK(c.m))}"><b>${Fmt.int(c.n)}</b></td>`).join('')}</tr>`).join('')}<tr><th></th>${[1, 2, 3, 4, 5].map(q => `<td class="fq">${q === 1 ? esc(t('ac.rfm.fLo')) : q === 5 ? esc(t('ac.rfm.fHi')) : ''}</td>`).join('')}</tr></tbody></table></div>`;
    const segs = F_.SEG.map(k => { const s = F_.segs[k] || { n: 0, m: 0 }; return `<div class="rfs ${k}"><b>${esc(t('ac.seg.' + k))}</b><span>${Fmt.int(s.n)} · ${esc(Fmt.eurK(s.m))}</span><small>${esc(t('ac.seg.' + k + '.d'))}</small></div>`; }).join('');
    const from = F_.SEG.concat(['none']), to = F_.SEG.concat(['lost']), mx = Math.max(1, ...from.flatMap(a => to.map(b => F_.mig[a][b])));
    const cell = (a, b) => { const n = F_.mig[a][b], dir = a === 'none' ? 'nw' : RANK[b] > RANK[a] ? 'up' : RANK[b] < RANK[a] ? 'dn' : 'eq'; return `<td class="mg ${dir}" style="--o:${(n / mx).toFixed(3)}">${n ? Fmt.int(n) : ''}</td>`; };
    const mig = `<div class="tscroll"><table class="tbl migt"><thead><tr><th>${esc(t('ac.rfm.from'))} ↓ · ${esc(t('ac.rfm.to'))} →</th>${to.map(b => `<th class="c">${esc(t('ac.seg.' + b))}</th>`).join('')}</tr></thead><tbody>${from.map(a => `<tr><th>${esc(t('ac.seg.' + a))}</th>${to.map(b => cell(a, b)).join('')}</tr>`).join('')}</tbody></table></div>`;
    let up = 0, dn = 0; from.forEach(a => to.forEach(b => { if (a === 'none') return; if (RANK[b] > RANK[a]) up += F_.mig[a][b]; else if (RANK[b] < RANK[a]) dn += F_.mig[a][b]; }));
    slot.innerHTML = W.card({ title: t('ac.rfm.title'), per: t('ac.rfm.per'), chips: [filt(), W.chipLive()],
      body: `<div class="rfmw">${grid}<div class="rfss">${segs}</div></div><div class="dm-sub">${esc(t('ac.rfm.migH'))}</div>${mig}
        <div class="legend"><span><i class="lg-up"></i>${esc(t('ac.rfm.up'))}</span><span><i class="lg-dn"></i>${esc(t('ac.rfm.dn'))}</span><span><i class="lg-nw"></i>${esc(t('ac.rfm.nw'))}</span></div>
        <p class="insight">${App.md('ac.rfm.ins', { u: `<b class="pos">${Fmt.int(up)}</b>`, d: `<b class="neg">${Fmt.int(dn)}</b>`, s: `<b>${Fmt.int((F_.segs.slip || { n: 0 }).n)}</b>` })}</p>` });
  }));
  function usageHealth(slot) {
    const th = State.a('uRisk'), band = u => u == null ? -1 : u < th ? 0 : u < (1 + th) / 2 ? 1 : 2, M3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], V = [0, 0, 0];
    AD.cust().filter(r => r.active && r.c.usage).forEach(r => { const u = r.c.usage, a = band((u[30] + u[31] + u[32]) / 3), b = band((u[33] + u[34] + u[35]) / 3); if (a < 0 || b < 0) return; M3[a][b]++; V[b] += r.v; });
    const n = sum(M3.flat()), mx = Math.max(1, ...M3.flat());
    const cell = (a, b) => `<td class="mg ${b > a ? 'up' : b < a ? 'dn' : 'eq'}" style="--o:${(M3[a][b] / mx).toFixed(3)}">${M3[a][b] ? Fmt.int(M3[a][b]) : ''}</td>`;
    const B = [0, 1, 2], name = k => t('ac.uh.' + k);
    slot.innerHTML = W.card({ title: t('ac.uh.title'), per: t('ac.uh.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${B.map(b => tile(name(b), Fmt.int(sum(M3.map(r => r[b]))), esc(Fmt.eurK(V[b])), b === 0 ? 'bad' : b === 2 ? 'good' : '')).join('')}</div>
        <div class="tscroll"><table class="tbl migt"><thead><tr><th>${esc(t('ac.uh.from'))} ↓ · ${esc(t('ac.uh.to'))} →</th>${B.map(b => `<th class="c">${esc(name(b))}</th>`).join('')}</tr></thead><tbody>${B.map(a => `<tr><th>${esc(name(a))}</th>${B.map(b => cell(a, b)).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="insight">${App.md('ac.uh.ins', { n: `<b class="neg">${Fmt.int(M3[1][0] + M3[2][0] + M3[2][1])}</b>`, all: Fmt.int(n) })}</p>` });
  }

  // ------------------------------------------------------------ at risk: value at stake by reason, then the work list
  const WHY = ['silent', 'declining', 'noVisit', 'vacant', 'price'];
  W.register('acRisk', {
    mount(slot) {
      const st = { why: null, lim: 20 };
      const draw = () => {
        const R = AD.cust().filter(r => r.active), rk = R.filter(r => r.risk), V = sum(R, r => r.v), Vr = sum(rk, r => r.v);
        const by = WHY.map(k => { const xs = rk.filter(r => r.why.indexOf(k) >= 0); return { k, n: xs.length, v: sum(xs, r => r.v) }; }).filter(x => x.n);
        const mx = Math.max(1, ...by.map(x => x.v));
        const bars = `<div class="bars-h rkb">${by.map(x => `<button type="button" class="row${st.why === x.k ? ' on' : ''}" data-why="${x.k}"><span>${esc(W.tp('ac.rk.' + x.k))} <span class="mut">· ${Fmt.int(x.n)}</span></span><span class="bar"><i style="width:${(x.v / mx * 100).toFixed(1)}%;background:var(--neg)"></i></span><span class="v">${esc(Fmt.eurK(x.v))}</span></button>`).join('')}</div>`;
        const list = rk.filter(r => !st.why || r.why.indexOf(st.why) >= 0).sort((a, b) => b.v - a.v);
        const rows = list.slice(0, st.lim).map(r => `<tr><td>${App.profLink('cust', r.id, r.c.name)}<div class="cat-p">${esc(segName(r.c.segment))}${r.k >= 0 ? ' · ' + 'ABC'[r.k] : ''}</div></td><td>${r.why.map(k => `<span class="chip rk">${esc(W.tp('ac.rk.' + k))}</span>`).join(' ')}</td>
          <td class="r">${esc(Fmt.eurK(r.v))}</td><td class="r">${r.g == null ? '–' : `<span class="${r.g >= 0 ? 'pos' : 'neg'}">${Fmt.delta(r.g)}</span>`}</td><td>${r.owner ? esc(r.owner.name) : '–'}</td><td>${esc(W.tp('ac.rk.do.' + r.why[0]))}</td></tr>`).join('');
        slot.innerHTML = W.card({ title: t('ac.rk.title'), per: t('ac.rk.per'), chips: [filt(), W.chipLive(), W.chipAs()],
          body: rk.length ? `<div class="kts">${tile(t('ac.rk.n'), `<span class="neg">${Fmt.int(rk.length)}</span>`, esc(t('ac.rk.ofN', { n: Fmt.int(R.length) })))}${tile(t('ac.rk.v'), `<span class="neg">${esc(Fmt.eurK(Vr))}</span>`, share(Vr, V, 1) + ' ' + esc(t('ac.rk.ofV')))}</div>
            ${bars}<p class="insight">${App.md('ac.rk.ins', { k: `<b>${esc(W.tp('ac.rk.' + by.slice().sort((a, b) => b.v - a.v)[0].k))}</b>`, v: `<b class="neg">${esc(Fmt.eurK(Vr))}</b>` })}</p>
            <div class="dm-sub">${esc(st.why ? t('ac.rk.listOf', { k: W.tp('ac.rk.' + st.why) }) : t('ac.rk.list'))}</div>
            <div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('app.cu.name'))}</th><th>${esc(t('ac.rk.why'))}</th><th class="r">${esc(t(saas() ? 'app.cu.arr' : 'app.cu.rev'))}</th><th class="r">${esc(t('app.cu.d'))}</th><th>${esc(t('app.cu.owner'))}</th><th>${esc(t('ac.rk.do'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
            ${list.length > st.lim ? `<div class="acts"><button type="button" class="ib" data-more>${esc(t('app.more', { n: Math.min(20, list.length - st.lim) }))}</button></div>` : ''}<p class="cap">${esc(t('ac.rk.cap', { d: Fmt.pct(State.a('dropMin'), 0) }))}</p>` : W.na('ac.rk.none') });
        slot.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => { st.why = st.why === b.dataset.why ? null : b.dataset.why; st.lim = 20; W.redraw(slot, draw, `[data-why="${b.dataset.why}"]`); }));
        const more = slot.querySelector('[data-more]'); if (more) more.addEventListener('click', () => { st.lim += 20; W.redraw(slot, draw, '[data-more]'); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ new, lost and kept customers; causes of loss
  W.register('acFlow', mount(slot => {
    const Fl = AD.flow(); if (!Fl.V0 && !Fl.Vnew) return empty(slot);
    const steps = [{ k: 'start', v: Fl.V0, tot: true }, { k: 'lost', v: -Fl.Vlost }, { k: 'stay', v: Fl.Vstay }, { k: 'back', v: Fl.Vback }, { k: 'new', v: Fl.Vnew }];
    const end = Fl.V0 - Fl.Vlost + Fl.Vstay + Fl.Vback + Fl.Vnew; steps.push({ k: 'end', v: end, tot: true });
    // levels after each step; the axis starts above zero (marked with a break) so the changes are readable
    const lv = []; let c0 = 0; steps.forEach(s => { if (s.tot) c0 = s.v; else c0 += s.v; lv.push(c0); });
    const hiL = Math.max(...lv, Fl.V0), loL = Math.min(...lv, Fl.V0 - Fl.Vlost), lo = Math.max(0, loL - (hiL - loL) * 1.4);
    const w = W.width(slot, 300) - 40, h = 230, n = steps.length, bw = (w - 20) / n, Y = v => h - 34 - (v - lo) / ((hiL - lo) || 1) * (h - 60);
    let svg = `<svg class="ch wfl" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ac.fl.title'))}">`, cum = 0;
    steps.forEach((s, i) => { const x = 10 + i * bw + 6, ww = bw - 12; let y0, y1, cls;
      if (s.tot) { y0 = Y(s.v); y1 = Y(lo); cls = 'tot'; cum = s.v; } else { const a = cum, b = cum + s.v; y0 = Y(Math.max(a, b)); y1 = Y(Math.min(a, b)); cls = s.v >= 0 ? 'p' : 'n'; cum = b; }
      svg += `<rect class="wf ${cls}" x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${ww.toFixed(1)}" height="${Math.max(1, y1 - y0).toFixed(1)}"/><text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${(y0 - 6).toFixed(1)}" text-anchor="middle">${s.tot ? '' : s.v >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(s.v)))}</text>`;
      W.wrap(t('ac.fl.' + s.k), 12).slice(0, 2).forEach((l, j) => { svg += `<text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 18 + j * 12}" text-anchor="middle">${esc(l)}</text>`; }); });
    svg += `<line class="ax" x1="6" x2="${w - 6}" y1="${Y(lo)}" y2="${Y(lo)}"/>${lo > 0 ? `<path class="brk" d="M2 ${Y(lo) - 10} l8 -4 M2 ${Y(lo) - 4} l8 -4"/>` : ''}</svg>`;
    const cs = Object.keys(Fl.causes).map(k => Object.assign({ k }, Fl.causes[k])).sort((a, b) => b.v - a.v), cmx = Math.max(1, ...cs.map(x => x.v));
    const causes = `<div class="bars-h">${cs.map(x => `<div class="row"><span>${esc(t('cause.' + x.k))} <span class="mut">· ${Fmt.int(x.n)}</span></span><span class="bar"><i style="width:${(x.v / cmx * 100).toFixed(1)}%;background:var(--neg)"></i></span><span class="v">${esc(Fmt.eurK(x.v))}</span></div>`).join('')}</div>`;
    slot.innerHTML = W.card({ title: t('ac.fl.title'), per: t(saas() ? 'ac.fl.perS' : 'ac.fl.per'), chips: [filt(), W.chipLive()],
      body: `<div class="kts">${tile(t('ac.fl.nNew'), `<span class="pos">+${Fmt.int(Fl.nw.length)}</span>`, `<span class="pos">+${esc(Fmt.eurK(Fl.Vnew))}</span>`)}${tile(t('ac.fl.nBack'), `<span class="pos">+${Fmt.int(Fl.back.length)}</span>`, `<span class="pos">+${esc(Fmt.eurK(Fl.Vback))}</span>`)}${tile(t('ac.fl.nLost'), `<span class="neg">−${Fmt.int(Fl.lost.length)}</span>`, `<span class="neg">−${esc(Fmt.eurK(Fl.Vlost))}</span>`)}${tile(t('ac.fl.nStay'), Fmt.int(Fl.stay.length), `<span class="${Fl.Vstay >= 0 ? 'pos' : 'neg'}">${Fl.Vstay >= 0 ? '+' : '−'}${esc(Fmt.eurK(Math.abs(Fl.Vstay)))}</span>`)}</div>
        ${svg}${cs.length ? `<div class="dm-sub">${esc(t('ac.fl.causes'))}</div>${causes}` : ''}
        <p class="insight">${App.md('ac.fl.ins', { l: `<b class="neg">${esc(Fmt.eurK(Fl.Vlost))}</b>`, n: `<b class="pos">${esc(Fmt.eurK(Fl.Vnew + Fl.Vback))}</b>`, c: cs[0] ? `<b>${esc(t('cause.' + cs[0].k))}</b>` : '–' })}</p>` });
  }));

  // ------------------------------------------------------------ survival by start quarter, against the average at the same age
  W.register('acCohorts', mount(slot => {
    const C = AD.flow().cohorts; if (!C.length) return empty(slot);
    const cols = Math.max(...C.map(c => c.row.length)), avg = Array.from({ length: cols }, (_, j) => { const xs = C.filter(c => c.row[j] != null); return xs.length ? sum(xs, c => c.row[j] * c.n) / sum(xs, c => c.n) : 0; });
    const qName = q => { const m = D.meta.months[q * 3]; return Fmt.month(q * 3).replace(/\s.*$/, '') + ' ' + m.y; };
    const body = C.map(c => `<tr><th>${esc(qName(c.q))} <span class="mut">· ${Fmt.int(c.n)}</span></th>${Array.from({ length: cols }, (_, j) => { const v = c.row[j]; if (v == null) return '<td></td>'; const d = v - avg[j]; return `<td class="ch-c ${d >= .02 ? 'up' : d <= -.02 ? 'dn' : 'eq'}" style="--o:${Math.min(1, Math.abs(d) * 6).toFixed(2)}" title="${esc(Fmt.pct(v, 0) + ' · ' + t('ac.co.avg', { a: Fmt.pct(avg[j], 0) }))}">${Fmt.pct(v, 0)}</td>`; }).join('')}</tr>`).join('');
    const worst = C.filter(c => c.row.length > 4).map(c => ({ c, d: c.row[4] - avg[4] })).sort((a, b) => a.d - b.d)[0];
    slot.innerHTML = W.card({ title: t('ac.co.title'), per: t('ac.co.per'), chips: [filt(), W.chipLive()],
      body: `<div class="tscroll"><table class="tbl coh"><thead><tr><th>${esc(t('ac.co.q'))}</th>${Array.from({ length: cols }, (_, j) => `<th class="c">${j * 3}</th>`).join('')}</tr></thead><tbody>${body}</tbody><tfoot><tr><td>${esc(t('ac.co.avgRow'))}</td>${avg.map(a => `<td class="c">${Fmt.pct(a, 0)}</td>`).join('')}</tr></tfoot></table></div>
        <div class="legend"><span><i class="lg-up"></i>${esc(t('ac.co.up'))}</span><span><i class="lg-dn"></i>${esc(t('ac.co.dn'))}</span><span>${esc(t('ac.co.cols'))}</span></div>
        ${worst ? `<p class="insight">${App.md('ac.co.ins', { q: `<b>${esc(qName(worst.c.q))}</b>`, v: `<b class="neg">${Fmt.pct(worst.c.row[4], 0)}</b>`, a: Fmt.pct(avg[4], 0) })}</p>` : ''}` });
  }));

  // ------------------------------------------------------------ white space: penetration by segment and group, gap to potential
  W.register('acSpace', mount(slot => {
    const S = AD.space(); if (!S.V) return empty(slot);
    const segs = D.segments.map((s, i) => i).filter(i => S.nSeg[i] > 0);
    const head = `<tr><th>${esc(t('app.f.seg'))}</th>${Array.from({ length: S.G }, (_, g) => `<th class="c gh">${esc(grpName(g))}</th>`).join('')}</tr>`;
    const body = segs.map(i => `<tr><th>${esc(segName(i))} <span class="mut">· ${Fmt.int(S.nSeg[i])}</span></th>${S.share[i].map((v, g) => `<td class="hm" style="--o:${v.toFixed(3)}" title="${esc(grpName(g) + ' · ' + Fmt.pct(v, 0))}">${Math.round(v * 100)}</td>`).join('')}</tr>`).join('');
    const mx = Math.max(1, ...S.gapSeg.map(x => x.gap));
    const gaps = `<div class="bars-h">${S.gapSeg.map(x => `<button type="button" class="row" data-sseg="${x.k}"><span>${esc(segName(x.k))}</span><span class="bar"><i style="width:${(x.gap / mx * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="v">${esc(Fmt.eurK(x.gap))}</span></button>`).join('')}</div>`;
    const top = S.top.slice(0, 15).map(x => `<tr><td>${App.profLink('cust', x.r.id, x.r.c.name)}<div class="cat-p">${esc(segName(x.r.c.segment))}</div></td><td class="r">${esc(Fmt.eurK(x.r.v))}</td><td class="r">${esc(Fmt.eurK(x.r.gap))}</td><td>${x.miss.slice(0, 4).map(g => `<span class="chip">${esc(grpName(g))}</span>`).join(' ')}</td></tr>`).join('');
    slot.innerHTML = W.card({ title: t('ac.sp.title'), per: t('ac.sp.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('ac.sp.gap'), F.num('gap', { W: S.W, R: S.V }, Fmt.eurK(S.gap)), esc(t('ac.sp.gapSub')))}${tile(t('ac.sp.sow'), share(S.V, S.W), esc(t('ac.sp.sowSub')))}${tile(t('ac.sp.miss'), Fmt.int(S.nMiss), esc(t('ac.sp.missSub', { b: Fmt.pct(State.a('spaceMin'), 0) })))}</div>
        <div class="dm-sub">${esc(t('ac.sp.hm'))}</div><div class="tscroll"><table class="tbl hmt"><thead>${head}</thead><tbody>${body}</tbody></table></div>
        <div class="dm-sub">${esc(t('ac.sp.bySeg'))}</div>${gaps}
        <div class="dm-sub">${esc(t('ac.sp.top'))}</div><div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('app.cu.name'))}</th><th class="r">${esc(t(saas() ? 'app.cu.arr' : 'app.cu.rev'))}</th><th class="r">${esc(t('ac.sp.gapC'))}</th><th>${esc(t('ac.sp.missC'))}</th></tr></thead><tbody>${top}</tbody></table></div>
        <p class="insight">${App.md('ac.sp.ins', { g: `<b>${esc(Fmt.eurK(S.gap))}</b>`, s: S.gapSeg[0] ? `<b>${esc(segName(S.gapSeg[0].k))}</b>` : '–' })}</p>` });
    slot.querySelectorAll('[data-sseg]').forEach(b => b.addEventListener('click', () => App.appSetF({ seg: +b.dataset.sseg })));
  }));

  // ------------------------------------------------------------ SaaS: renewals of the next twelve months by health
  W.register('acRenew', mount(slot => {
    const Rn = AD.renewals(); if (!Rn || !Rn.all) return empty(slot);
    const w = W.width(slot, 300) - 40, h = 220, bw = (w - 50) / 12, mx = Math.max(1, ...Rn.months.map(m => m.ok + m.mid + m.low)), Y = v => (h - 40) * v / mx;
    const cal = SO.calendar(), mon = m => new Intl.DateTimeFormat(I18N.locale(), { month: 'short', timeZone: 'UTC' }).format(Date.UTC(cal[m].y, cal[m].m, 1)), monY = m => new Intl.DateTimeFormat(I18N.locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(cal[m].y, cal[m].m, 1));
    let svg = `<svg class="ch rnw" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('ac.rn.title'))}">`;
    Rn.months.forEach((m, i) => { const x = 44 + i * bw + 3, ww = bw - 6; let y = h - 24; [['low', 'n'], ['mid', 'm'], ['ok', 'p']].forEach(([k, c]) => { const hh = Y(m[k]); y -= hh; svg += `<rect class="rn ${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${ww.toFixed(1)}" height="${hh.toFixed(1)}"><title>${esc(monY(m.m) + ' · ' + t('ac.rn.' + k) + ' ' + Fmt.eurK(m[k]))}</title></rect>`; });
      svg += `<text class="ax-t" x="${(x + ww / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle">${esc(mon(m.m))}</text>`; });
    svg += `<line class="ax" x1="40" x2="${w}" y1="${h - 24}" y2="${h - 24}"/></svg>`;
    slot.innerHTML = W.card({ title: t('ac.rn.title'), per: t('ac.rn.per'), chips: [filt(), W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('ac.rn.all'), esc(Fmt.eurK(Rn.all)))}${tile(t('ac.rn.low'), `<span class="neg">${esc(Fmt.eurK(Rn.low))}</span>`, share(Rn.low, Rn.all) )}</div>${svg}
        <div class="legend"><span><i class="lg-up"></i>${esc(t('ac.rn.ok'))}</span><span><i class="lg-fl"></i>${esc(t('ac.rn.mid'))}</span><span><i class="lg-dn"></i>${esc(t('ac.rn.low'))}</span></div>
        <p class="insight">${App.md('ac.rn.ins', { v: `<b class="neg">${esc(Fmt.eurK(Rn.low))}</b>`, a: esc(Fmt.eurK(Rn.all)) })}</p>` });
  }));
})();
