/* Sales Ops Manual · widgets of the Sales Ops App: appKpis (six headline numbers with sparklines), appTrend (this year
   against last year and the plan), appCustomers (searchable customer list), appSellers (sellers against target) and appMe
   (one seller's day: whom to call, which deals, which customers). Every derived number opens its formula. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const P = () => State.preset;
  const sumR = (arr, a, b) => { let s = 0; for (let m = a; m <= b; m++) s += arr[m]; return s; };
  // a small line for a tile; the last point is marked
  const spark = (vals, cls) => {
    const w = 120, h = 30, mx = Math.max(...vals), mn = Math.min(...vals), sx = i => i / (vals.length - 1) * (w - 4) + 2, sy = v => h - 3 - (v - mn) / ((mx - mn) || 1) * (h - 6);
    const d = vals.map((v, i) => (i ? 'L' : 'M') + sx(i).toFixed(1) + ' ' + sy(v).toFixed(1)).join('');
    return `<svg class="tsp ${cls || ''}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/><circle cx="${sx(vals.length - 1)}" cy="${sy(vals[vals.length - 1])}" r="2.6"/></svg>`;
  };

  // ------------------------------------------------------------ six headline numbers
  W.register('appKpis', {
    mount(slot) {
      const draw = () => {
        const [a1, b1] = D.meta.periods.ytd, [a0, b0] = D.meta.periods.pytd, C = D.cube;
        const r1 = sumR(C.total, a1, b1), r0 = sumR(C.total, a0, b0), pl = sumR(D.budget.total, a1, b1), g1 = sumR(C.totalGM, a1, b1), g0 = sumR(C.totalGM, a0, b0);
        const bk = SO.bucket(), at = SO.attainment(), fc = SO.forecast(), id = SO.identity();
        const monthly = Array.from(C.total.slice(24, 36)), gmM = Array.from({ length: 12 }, (_, i) => C.total[24 + i] ? C.totalGM[24 + i] / C.total[24 + i] : 0);
        const tile = (k, v, d, sub, sp, good) => `<div class="tile"><div class="tk">${esc(t(k))}</div><div class="tv">${v}</div><div class="tf"><span class="td ${W.goodCls(d, good == null ? 1 : good)}">${d == null ? '' : typeof d === 'string' ? d : Fmt.delta(d)}</span><span class="ts">${sub}</span></div>${sp || ''}</div>`;
        const first = P() === 'saas'
          ? tile('app.k.arr', F.num('arrId', { N: id.factors[0].v1, s: id.factors[1].v1, p: id.factors[2].v1 }, Fmt.eurK(id.R1)), id.d, esc(t('kpi.vsMonth', { m: Fmt.month(id.m0) })), spark(monthly))
          : tile('app.k.rev', F.num('growth', { x1: r1, x0: r0 }, Fmt.eurK(r1)), r1 / r0 - 1, esc(t('app.k.vsPy')), spark(monthly));
        slot.innerHTML = `<div class="tiles">${first}
          ${tile('app.k.plan', F.num('attain', { R: r1, Q: pl }), r1 / pl - 1, esc(t('app.k.planSub', { pl: Fmt.eurK(pl) })), spark(monthly.map((v, i) => D.budget.total[24 + i] ? v / D.budget.total[24 + i] : 0)))}
          ${tile('app.k.gm', F.num('gmPct', { GM: g1, R: r1 }), r0 && r1 ? Fmt.pp(g1 / r1 - g0 / r0) : null, esc(t('app.k.vsPy')), spark(gmM), g1 / r1 >= g0 / r0 ? 1 : 1)}
          ${tile('app.k.cust', F.num('bucket', { N0: bk.N0, Nw: bk.nw, Rt: bk.ret, Lo: bk.lost }), bk.N1 / bk.N0 - 1, esc(t('app.k.custSub', { nw: Fmt.int(bk.nw + bk.ret), lo: Fmt.int(bk.lost) })))}
          ${tile('app.k.att', F.num('shareAtTarget', { k: at.k, n: at.n }), null, esc(t('app.k.attSub', { k: at.k, n: at.n })))}
          ${tile('app.k.fc', F.num('growth', { x1: fc.sumFc, x0: fc.last12 }, Fmt.eurK(fc.sumFc)), fc.last12 ? fc.sumFc / fc.last12 - 1 : null, esc(t('app.k.fcSub')))}</div>`;
        // the gross-margin change is in points; colour it by sign
        const gmD = slot.querySelectorAll('.tile')[2].querySelector('.td'); gmD.className = 'td ' + (g1 / r1 >= g0 / r0 ? 'pos' : 'neg');
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ this year against last year and the plan
  W.register('appTrend', {
    mount(slot) {
      const draw = () => {
        const [a1, b1] = D.meta.periods.ytd, C = D.cube, labels = [], ac = [], py = [], pl = [];
        for (let m = 24; m <= 35; m++) { labels.push(Fmt.mon(m)); ac.push(m <= b1 ? C.total[m] : null); py.push(C.total[m - 12]); pl.push(D.budget.total[m]); }
        const r1 = sumR(C.total, a1, b1), p1 = sumR(D.budget.total, a1, b1);
        slot.innerHTML = W.card({ title: t(P() === 'saas' ? 'app.tr.titleS' : 'app.tr.title'), per: SO.label('ytd'), chips: [W.chipLive()],
          body: `<div class="atr"></div><p class="insight">${App.md('app.tr.ins', { a: F.num('attain', { R: r1, Q: p1 }), d: `<span class="${r1 >= p1 ? 'pos' : 'neg'}">${Fmt.deltaEur(r1 - p1)}</span>` })}</p>` });
        K.line(slot.querySelector('.atr'), { labels, h: 250, fmt: v => K.money(v), series: [
          { name: t('app.tr.ac'), data: ac, color: K.css('--accent') },
          { name: t('app.tr.py'), data: py, color: K.css('--q3') },
          { name: t('app.tr.pl'), data: pl, color: K.css('--ink2'), dash: true }] });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ customers
  W.register('appCustomers', {
    mount(slot) {
      const st = Object.assign({ q: '', seg: -1, abc: -1, risk: false, sort: 'v', desc: true, lim: 40 }, State.LS.get('appCust') || {});
      const save = () => State.LS.set('appCust', { seg: st.seg, abc: st.abc, risk: st.risk, sort: st.sort, desc: st.desc });
      const draw = () => {
        const v = SO.custValue(), cls = SO.abc().cls, risk = new Set(SO.atRisk().rows.map(r => r.id)), saas = P() === 'saas';
        const all = D.customers.filter(c => v[c.id] > 0 || c.status !== 'lost').map(c => ({ c, v: v[c.id], d: c.revPrev12 > 0 ? c.rev12 / c.revPrev12 - 1 : null, abc: cls[c.id] != null ? cls[c.id] : -1, risk: risk.has(c.id), owner: D.reps[SO.ownerOf(c)], days: saas ? null : c.daysSince, u: saas && c.usage ? c.usage[c.usage.length - 1] : null }));
        const q = st.q.toLowerCase();
        let rows = all.filter(x => (!q || x.c.name.toLowerCase().indexOf(q) >= 0 || String(x.c.code).toLowerCase().indexOf(q) >= 0) && (st.seg < 0 || x.c.segment === st.seg) && (st.abc < 0 || x.abc === st.abc) && (!st.risk || x.risk));
        const key = { n: x => x.c.name, v: x => x.v, d: x => x.d == null ? -9 : x.d, x: x => saas ? (x.u == null ? -1 : x.u) : (x.days == null ? -1 : x.days) }[st.sort];
        rows.sort((a, b) => { const A = key(a), B = key(b); return (typeof A === 'string' ? A.localeCompare(B) : A - B) * (st.desc ? -1 : 1); });
        const tot = rows.reduce((s, x) => s + x.v, 0), n = rows.length;
        const th = (k, l, r) => `<th class="${r ? 'r ' : ''}srt${st.sort === k ? ' on' : ''}"><button type="button" data-srt="${k}">${esc(l)}${st.sort === k ? (st.desc ? ' ↓' : ' ↑') : ''}</button></th>`;
        const body = rows.slice(0, st.lim).map(x => `<tr${x.risk ? ' class="rk"' : ''}><td>${App.profLink('cust', x.c.id, x.c.name)}<div class="cat-p">${esc(x.c.code)} · ${esc(t('seg.' + P() + '.' + D.segments[x.c.segment]))}</div></td>
          <td class="c">${x.abc >= 0 ? `<span class="abc abc-${x.abc}">${'ABC'[x.abc]}</span>` : '–'}</td><td>${x.owner ? esc(x.owner.name) : '–'}</td><td class="r">${Fmt.eurK(x.v)}</td>
          <td class="r">${x.d == null ? '–' : F.num('growth', { x1: x.c.rev12, x0: x.c.revPrev12 }, `<span class="${x.d >= 0 ? 'pos' : 'neg'}">${Fmt.delta(x.d)}</span>`, { noBadge: true })}</td>
          <td class="r">${saas ? (x.u == null ? '–' : Fmt.pct(x.u, 0)) : (x.days == null ? '–' : Fmt.int(x.days))}</td><td>${x.risk ? `<span class="chip rk">${esc(t('app.cu.risk'))}</span>` : ''}</td></tr>`).join('');
        const segOpts = D.segments.map((s, i) => `<option value="${i}"${st.seg === i ? ' selected' : ''}>${esc(t('seg.' + P() + '.' + s))}</option>`).join('');
        slot.innerHTML = W.card({ title: t('app.cu.title'), per: t('app.cu.per', { n: Fmt.int(n), v: Fmt.eurK(tot) }), chips: [W.chipLive()],
          body: `<div class="afl"><label class="sel">${esc(t('reg.search'))} <input type="search" data-cq value="${esc(st.q)}"></label>
              <label class="sel">${esc(t('app.cu.seg'))} <select data-cseg><option value="-1">${esc(t('app.all'))}</option>${segOpts}</select></label>
              <label class="sel">ABC <select data-cabc><option value="-1">${esc(t('app.all'))}</option>${[0, 1, 2].map(i => `<option value="${i}"${st.abc === i ? ' selected' : ''}>${'ABC'[i]}</option>`).join('')}</select></label>
              <button type="button" class="chip btn" data-crisk aria-pressed="${st.risk}">${esc(t('app.cu.onlyRisk'))}</button></div>
            <div class="tscroll"><table class="tbl acu"><thead><tr>${th('n', t('app.cu.name'))}<th class="c">ABC</th><th>${esc(t('app.cu.owner'))}</th>${th('v', t(saas ? 'app.cu.arr' : 'app.cu.rev'), 1)}${th('d', t('app.cu.d'), 1)}${th('x', t(saas ? 'app.cu.usage' : 'app.cu.days'), 1)}<th></th></tr></thead><tbody>${body}</tbody></table></div>
            ${n > st.lim ? `<div class="acts"><button type="button" class="ib" data-cmore>${esc(t('app.more', { n: Math.min(40, n - st.lim) }))}</button></div>` : ''}<p class="cap">${esc(t(saas ? 'app.cu.capS' : 'app.cu.cap'))}</p>` });
        const inp = slot.querySelector('[data-cq]');
        inp.addEventListener('input', () => { st.q = inp.value; st.lim = 40; const pos = inp.selectionStart; draw(); const n2 = slot.querySelector('[data-cq]'); n2.focus(); n2.setSelectionRange(pos, pos); });
        slot.querySelector('[data-cseg]').addEventListener('change', e => { st.seg = +e.target.value; st.lim = 40; save(); W.redraw(slot, draw, '[data-cseg]'); });
        slot.querySelector('[data-cabc]').addEventListener('change', e => { st.abc = +e.target.value; st.lim = 40; save(); W.redraw(slot, draw, '[data-cabc]'); });
        slot.querySelector('[data-crisk]').addEventListener('click', () => { st.risk = !st.risk; st.lim = 40; save(); W.redraw(slot, draw, '[data-crisk]'); });
        slot.querySelectorAll('[data-srt]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.srt; if (st.sort === k) st.desc = !st.desc; else { st.sort = k; st.desc = k !== 'n'; } save(); W.redraw(slot, draw, `[data-srt="${k}"]`); }));
        const more = slot.querySelector('[data-cmore]'); if (more) more.addEventListener('click', () => { st.lim += 40; W.redraw(slot, draw, '[data-cmore]'); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ sellers against target
  W.register('appSellers', {
    mount(slot) {
      const st = { sort: 'A', desc: true };
      const draw = () => {
        const at = SO.attainment(), act = SO.repAct(), M = 36, val = SO.custValue();
        const own = new Map(); D.customers.forEach(c => { if (c.status === 'lost') return; const o = SO.ownerOf(c); own.set(o, (own.get(o) || 0) + 1); });
        const rows = at.rows.map(x => { const r = D.reps[x.rep]; let a3 = 0; for (let m = 33; m <= 35; m++) a3 += act[x.rep * M + m]; return Object.assign({ r, cust: own.get(x.rep) || 0, a3 }, x); });
        const key = { n: x => x.r.name, A: x => x.A, act: x => x.act, m: x => x.m, cust: x => x.cust, a3: x => x.a3 }[st.sort];
        rows.sort((a, b) => { const A = key(a), B = key(b); return (typeof A === 'string' ? A.localeCompare(B) : A - B) * (st.desc ? -1 : 1); });
        const mx = Math.max(1.4, ...rows.map(x => x.A));
        const th = (k, l, r) => `<th class="${r ? 'r ' : ''}srt${st.sort === k ? ' on' : ''}"><button type="button" data-srt="${k}">${esc(l)}${st.sort === k ? (st.desc ? ' ↓' : ' ↑') : ''}</button></th>`;
        const body = rows.map(x => `<tr><td>${App.profLink('rep', x.r.id, x.r.name)}<div class="cat-p">${esc(t('role.' + x.r.role))}${D.regions[x.r.region] ? ' · ' + esc(D.regions[x.r.region].name) : ''}</div></td>
          <td class="r">${Fmt.eurK(x.act)}</td><td class="r">${Fmt.eurK(x.bud)}</td>
          <td><span class="abar"><i class="${x.A >= 1 ? 'ok' : 'lo'}" style="width:${Math.min(100, x.A / mx * 100).toFixed(1)}%"></i><b style="left:${(1 / mx * 100).toFixed(1)}%"></b></span> ${F.num('attain', { R: x.act, Q: x.bud }, Fmt.pct(x.A, 0), { noBadge: true })}</td>
          <td class="r">${F.num('gmPct', { GM: x.gm, R: x.act }, Fmt.pct(x.m, 1), { noBadge: true })}</td><td class="r">${Fmt.int(x.cust)}</td><td class="r">${Fmt.int(x.a3)}</td></tr>`).join('');
        slot.innerHTML = W.card({ title: t('app.se.title'), per: t('app.se.per', { per: SO.label('ytd') }), chips: [W.chipLive()],
          body: `<p class="insight">${App.md('app.se.ins', { s: F.num('shareAtTarget', { k: at.k, n: at.n }), k: at.k, n: at.n })}</p>
            <div class="tscroll"><table class="tbl ase"><thead><tr>${th('n', t('app.se.name'))}${th('act', t('app.se.act'), 1)}<th class="r">${esc(t('app.se.bud'))}</th>${th('A', t('app.se.att'))}${th('m', t('app.se.gm'), 1)}${th('cust', t('app.se.cust'), 1)}${th('a3', t('app.se.a3'), 1)}</tr></thead><tbody>${body}</tbody></table></div>
            <p class="cap">${esc(t('app.se.cap'))}</p>` });
        slot.querySelectorAll('[data-srt]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.srt; if (st.sort === k) st.desc = !st.desc; else { st.sort = k; st.desc = k !== 'n'; } W.redraw(slot, draw, `[data-srt="${k}"]`); }));
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ one seller's day
  W.register('appMe', {
    mount(slot) {
      const draw = () => {
        const at = SO.attainment(), ids = at.rows.map(x => x.rep);
        let me = State.LS.get('appMe.' + P()); if (ids.indexOf(me) < 0) me = at.rows.slice().sort((a, b) => b.act - a.act)[0].rep;
        const x = at.rows.find(y => y.rep === me), r = D.reps[me], val = SO.custValue();
        const mine = D.customers.filter(c => c.status !== 'lost' && SO.ownerOf(c) === me);
        const risk = SO.atRisk().rows.filter(y => SO.ownerOf(D.customers[y.id]) === me).slice(0, 8);
        const deals = D.opps.filter(o => o.status === 'open' && o.rep === me).sort((a, b) => b.value - a.value).slice(0, 6);
        const top = mine.slice().sort((a, b) => val[b.id] - val[a.id]).slice(0, 6);
        const opts = at.rows.slice().sort((a, b) => D.reps[a.rep].name.localeCompare(D.reps[b.rep].name)).map(y => `<option value="${y.rep}"${y.rep === me ? ' selected' : ''}>${esc(D.reps[y.rep].name)}</option>`).join('');
        const saas = P() === 'saas';
        const riskRows = risk.length ? risk.map(y => `<li>${App.profLink('cust', y.id, D.customers[y.id].name)}<span class="mut">${saas ? esc(t('app.me.usage', { u: Fmt.pct(y.u, 0), u0: Fmt.pct(y.u0, 0) })) : esc(t('app.me.quiet', { s: Fmt.int(y.s), g: Fmt.int(y.g) }))}</span><b>${Fmt.eurK(y.value)}</b></li>`).join('') : `<li class="mut">${esc(t('app.me.noRisk'))}</li>`;
        const dealRows = deals.length ? deals.map(o => `<li>${App.profLink('opp', o.id, t('opp.' + o.type) + (o.cust != null ? ' · ' + D.customers[o.cust].name : ''))}<span class="mut">${o.stage ? esc(t('stage.' + o.stage)) + ' · ' : ''}${esc(Fmt.month(Math.min(36, o.expClose)))}</span><b>${Fmt.eurK(o.value)}</b></li>`).join('') : `<li class="mut">${esc(t('app.me.noDeals'))}</li>`;
        const topRows = top.map(c => `<li>${App.profLink('cust', c.id, c.name)}<span class="mut">${c.revPrev12 > 0 ? `<span class="${c.rev12 >= c.revPrev12 ? 'pos' : 'neg'}">${Fmt.delta(c.rev12 / c.revPrev12 - 1)}</span>` : ''}</span><b>${Fmt.eurK(val[c.id])}</b></li>`).join('');
        slot.innerHTML = W.card({ title: t('app.me.title'), per: t('role.' + r.role), chips: [`<label class="sel">${esc(t('app.me.who'))} <select data-me>${opts}</select></label>`],
          body: `<div class="tiles t4">
              <div class="tile"><div class="tk">${esc(t('app.me.att'))}</div><div class="tv">${F.num('attain', { R: x.act, Q: x.bud })}</div><div class="tf"><span class="ts">${esc(t('app.me.attSub', { a: Fmt.eurK(x.act), b: Fmt.eurK(x.bud) }))}</span></div></div>
              <div class="tile"><div class="tk">${esc(t('app.me.cust'))}</div><div class="tv">${Fmt.int(mine.length)}</div><div class="tf"><span class="ts">${esc(t('app.me.custSub'))}</span></div></div>
              <div class="tile"><div class="tk">${esc(t('app.me.risk'))}</div><div class="tv">${Fmt.int(SO.atRisk().rows.filter(y => SO.ownerOf(D.customers[y.id]) === me).length)}</div><div class="tf"><span class="ts">${esc(t(saas ? 'app.me.riskSubS' : 'app.me.riskSub'))}</span></div></div>
              <div class="tile"><div class="tk">${esc(t('app.me.deals'))}</div><div class="tv">${Fmt.int(D.opps.filter(o => o.status === 'open' && o.rep === me).length)}</div><div class="tf"><span class="ts">${esc(t('app.me.dealsSub'))}</span></div></div></div>
            <div class="mecols"><div><h4>${esc(t('app.me.h.risk'))}</h4><ol class="mel">${riskRows}</ol></div><div><h4>${esc(t('app.me.h.deals'))}</h4><ol class="mel">${dealRows}</ol></div><div><h4>${esc(t('app.me.h.top'))}</h4><ol class="mel">${topRows}</ol></div></div>
            <p class="cap">${esc(t('app.me.cap'))}</p>` });
        slot.querySelector('[data-me]').addEventListener('change', e => { State.LS.set('appMe.' + P(), +e.target.value); W.redraw(slot, draw, '[data-me]'); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });
})();
