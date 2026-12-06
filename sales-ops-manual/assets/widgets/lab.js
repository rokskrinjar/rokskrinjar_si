/* Sales Ops Manual · chapter 12 and Studio Lab: ideaCards (twelve borrowed models with a live metric and a workbench),
   expSchema (how to test an idea), experiment (difference in differences on natural experiments in the data). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const fv = (v, unit) => unit === 'pp' ? Fmt.pp(v, 0) : unit === 'int' ? Fmt.int(v) : unit === 'pct' ? Fmt.pct(v, 0) : unit === 'eurK' ? Fmt.eurK(v) : unit === 'eur' ? Fmt.eur(v) : unit === 'x' ? Fmt.x(v, 2) : Fmt.num(v, 2);
  const chName = k => t('chan.' + State.preset + '.' + k);
  function grpName(g) {
    const P = State.preset;
    if (P === 'distribution') return t('sub.' + D.subs[g].key);
    if (P === 'saas') return t('plan.' + D.products[g].name);
    return t('cat.projects.' + D.cats[g].key);
  }
  App.grpName = grpName;

  // ---------------------------------------------------------------- small charts used by the workbench
  function kmChart(km, wd) {
    const Wd = Math.min(640, wd), Hh = 200, l = 40, r = 90, top = 12, b = 28, X = m => l + m / 30 * (Wd - l - r), Y = s => top + (1 - s) * (Hh - top - b);
    const path = S => S.map((s, m) => `${m ? 'L' : 'M'}${X(m).toFixed(1)} ${Y(s).toFixed(1)}`).join('');
    let s = `<svg viewBox="0 0 ${Wd} ${Hh}" class="ch" role="img" aria-label="${esc(t('lab.kmAria'))}">`;
    [0, .25, .5, .75, 1].forEach(v => { s += `<line x1="${l}" x2="${Wd - r}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end" class="sm">${Fmt.pct(v, 0)}</text>`; });
    [0, 6, 12, 18, 24, 30].forEach(m => { s += `<text x="${X(m)}" y="${Hh - 8}" text-anchor="middle" class="sm">${m}</text>`; });
    s += `<path d="${path(km.other)}" class="ln py"/><path d="${path(km.good)}" class="ln ac"/>`;
    s += `<text x="${X(30) + 6}" y="${Y(km.good[30]) + 4}" class="lbl">${esc(t('lab.kmGood'))}</text><text x="${X(30) + 6}" y="${Y(km.other[30]) + (Math.abs(km.good[30] - km.other[30]) < .06 ? 16 : 4)}" class="lbl sm">${esc(t('lab.kmOther'))}</text>`;
    return s + '</svg>';
  }
  function bars2(items) { // [{l, v, cls}] for shares 0..1
    const mx = Math.max(...items.map(x => x.v), 1e-9);
    return `<div class="hbar">${items.map(x => `<div class="hbr"><span class="hbl">${esc(x.l)}</span><span class="hbb"><i class="${x.cls || ''}" style="width:${(x.v / mx * 100).toFixed(1)}%"></i></span><span class="hbv">${x.txt || Fmt.pct(x.v, 0)}</span></div>`).join('')}</div>`;
  }

  // ---------------------------------------------------------------- the workbench of one idea
  function bench(x, wd) {
    const e = x.extra || {}, P = State.preset;
    if (x.k === 'reco') return `${bars2([{ l: t('lab.reco.pBA', { a: grpName(e.A), b: grpName(e.B) }), v: x.inputs.pBA, cls: 'ac' }, { l: t('lab.reco.pB', { b: grpName(e.B) }), v: x.inputs.pB }])}
      <p>${App.md('lab.reco.ins', { a: `<b>${esc(grpName(e.A))}</b>`, b: `<b>${esc(grpName(e.B))}</b>`, l: F.num('lift', x.inputs, Fmt.x(x.v, 2)), m: `<b>${Fmt.int(e.missing)}</b>` })}</p>`;
    if (x.k === 'yield') { const tt = e.tiers.slice(0, 8); return `${bars2(tt.map((r, i) => ({ l: chName(r.k), v: r.v, cls: i ? '' : 'ac', txt: F.num('tierGM', { G: r.g, O: r.o }, Fmt.eur(r.v), { noBadge: true }) })))}<p>${App.md(W.tpk('lab.yield.ins'), { a: `<b>${esc(chName(tt[0].k))}</b>`, b: `<b>${esc(chName(tt[tt.length - 1].k))}</b>`, r: `<b>${Fmt.x(tt[tt.length - 1].v ? tt[0].v / tt[tt.length - 1].v : 0, 1)}</b>` })}</p>`; }
    if (x.k === 'razor') return `<p>${App.md(W.tpk('lab.razor.ins'), { n: `<b>${Fmt.int(e.base)}</b>`, gm: Fmt.eur(x.inputs.GM), v: F.num('clvBase', x.inputs, Fmt.eur(x.v)), tot: `<b>${Fmt.eurK(x.v * e.base)}</b>` })}</p>`;
    if (x.k === 'outcome') return `<p>${App.md(W.tpk('lab.outcome.ins'), { mu: F.num('cvRep', x.inputs, Fmt.eur(x.v, 2)), cv: `<b>${Fmt.pct(e.cv, 0)}</b>`, n: Fmt.int(x.inputs.n) })}</p>`;
    if (x.k === 'subs') return `${bars2([{ l: t('lab.subs.r0'), v: x.inputs.R0, txt: Fmt.eurK(x.inputs.R0) }, { l: t('lab.subs.r1'), v: x.inputs.R1, cls: 'ac', txt: Fmt.eurK(x.inputs.R1) }])}<p>${App.md(W.tpk('lab.subs.ins'), { n: F.num('nrrGen', x.inputs, Fmt.pct(x.v, 0)) })}</p>`;
    if (x.k === 'churnPred') return `<p>${App.md(W.tpk('lab.churnPred.ins'), { n: `<b>${Fmt.int(e.atRisk)}</b>`, s: `<b>${Fmt.int(e.saved)}</b>`, r: F.num('saveRate', x.inputs, Fmt.pct(x.v, 0)), v: `<b>${Fmt.eurK(e.value)}</b>` })}</p><p class="sm">${esc(t('lab.churnPred.note'))}</p>`;
    if (x.k === 'survival') return `${kmChart(e, wd)}<p>${App.md(W.tpk('lab.survival.ins'), { g: `<b>${Fmt.pct(e.good[12], 0)}</b>`, o: `<b>${Fmt.pct(e.other[12], 0)}</b>`, ng: Fmt.int(e.nGood), no: Fmt.int(e.nOther), h: F.num('hazard', { d: e.d12, r: e.r12 }, Fmt.pct(e.hazard, 1)) })}${Math.min(e.nGood, e.nOther) < 20 ? ' ' + App.md('lab.survival.few') : ''}</p>`;
    if (x.k === 'route') return P === 'saas' ? `<p>${App.md('lab.route.ins.saas')}</p>` : `${bars2([{ l: t('lab.route.cust'), v: e.u, cls: 'ac' }, { l: t('lab.route.drive'), v: e.drive }, { l: t('lab.route.other'), v: Math.max(0, 1 - e.u - e.drive) }])}<p>${App.md('lab.route.ins', { u: F.num('uShare', x.inputs, Fmt.pct(e.u, 0)), d: `<b>${Fmt.pct(e.drive, 0)}</b>`, a: Fmt.pct(State.a('u'), 0) })}</p>`;
    if (x.k === 'context') { const r = e.rows || [], top = r.slice(0, 3), bot = r.slice(-3).reverse(), row = z => `<tr><td>${App.profLink('rep', z.rep, D.reps[z.rep].name)}</td><td class="r">${Fmt.pct(z.A, 0)}</td><td class="r">${Fmt.pct(z.exp, 0)}</td><td class="r ${W.deltaCls(z.eps)}">${F.num('aboveExp', { A: z.A, E: z.exp }, Fmt.pp(z.eps, 0), { noBadge: true })}</td></tr>`;
      return `<div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('lab.ctx.rep'))}</th><th class="r">${esc(t('lab.ctx.A'))}</th><th class="r">${esc(t('lab.ctx.E'))}</th><th class="r">${esc(t('lab.ctx.eps'))}</th></tr></thead><tbody>${top.map(row).join('')}<tr class="gap"><td colspan="4">…</td></tr>${bot.map(row).join('')}</tbody></table></div><p>${App.md('lab.context.ins', { r2: `<b>${Fmt.pct(e.r2, 0)}</b>` })}</p>`; }
    if (x.k === 'platform') return `<p>${App.md(W.tpk('lab.platform.ins'), { s: F.num('share', x.inputs, Fmt.pct(x.v, 0)) })}</p>`;
    if (x.k === 'credit') return `${bars2([{ l: t('lab.credit.model'), v: x.v, cls: 'ac', txt: Fmt.num(x.v, 2) }, { l: t('lab.credit.coin'), v: .5, txt: Fmt.num(.5, 2) }])}<p>${App.md(W.tpk('lab.credit.ins'), { a: F.num('auc', x.inputs, Fmt.num(x.v, 2)), n: Fmt.int(e.n), p: Fmt.int(e.pos) })}</p>`;
    if (x.k === 'tiers') { const M = e.M, nm = i => W.tp('lab.tier.' + i);
      return `<div class="tscroll"><table class="tbl mig"><thead><tr><th>${esc(t('lab.tier.fromTo'))}</th>${[0, 1, 2].map(i => `<th class="r">${esc(nm(i))}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2].map(a => `<tr><th scope="row">${esc(nm(a))}</th>${[0, 1, 2].map(b => `<td class="r ${b > a ? 'pos' : b < a ? 'neg' : ''}">${Fmt.int(M[a][b])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p>${App.md(W.tpk('lab.tiers.ins'), { u: F.num('tierMigration', x.inputs, Fmt.pct(x.v, 0)), f: `<b class="${W.deltaCls(e.fUp)}">${Fmt.delta(e.fUp)}</b>`, s: `<b class="${W.deltaCls(e.fStay)}">${Fmt.delta(e.fStay)}</b>` })}</p>`; }
    return '';
  }

  // ---------------------------------------------------------------- twelve cards
  W.register('ideaCards', {
    mount(slot, opts) {
      const st = { open: opts.mode === 'full' ? 'reco' : null };
      function draw() {
        const ideas = SO.ideas(), wd = W.width(slot);
        const card = x => `<button type="button" class="ic${st.open === x.k ? ' on' : ''}" data-k="${x.k}" aria-expanded="${st.open === x.k}">
            <span class="from">${esc(t('lab.i.' + x.k + '.from'))}</span><span class="idea">${esc(t('lab.i.' + x.k + '.idea'))}</span>
            <span class="us">${esc(W.tp('lab.i.' + x.k + '.us'))}</span>
            <span class="me"><small>${esc(W.tp('lab.i.' + x.k + '.me'))}</small><b>${fv(x.v, x.unit)}</b></span></button>`;
        const cur = ideas.find(x => x.k === st.open);
        slot.innerHTML = W.card({ title: t('lab.cardsTitle'), per: t('lab.cardsPer', { p: t('preset.' + State.preset) }), chips: [W.chipLive()],
          body: `<div class="icg">${ideas.map(card).join('')}</div>
            ${cur ? `<div class="bench" aria-live="polite"><div class="bh"><b>${esc(t('lab.i.' + cur.k + '.idea'))}</b><span class="sp"></span><button type="button" class="chip" data-f="${cur.fid}" data-in="${esc(JSON.stringify(cur.inputs))}">F · ${esc(cur.fid)}</button></div>${bench(cur, wd)}<p class="sm">${esc(t('lab.testIt'))}</p></div>` : `<p class="cap">${esc(t('lab.cardsCap'))}</p>`}` });
        slot.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { st.open = st.open === b.dataset.k && opts.mode !== 'full' ? null : b.dataset.k; W.redraw(slot, draw, `[data-k="${b.dataset.k}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- how to test any idea
  W.register('expSchema', {
    mount(slot) {
      const st = [['1', 'hyp'], ['2a', 'test'], ['2b', 'ctrl'], ['3', 'season'], ['4', 'effect']];
      const box = ([n, k], cls) => `<div class="xs-b ${cls || ''}"><span class="no">${n}</span><b>${esc(t('lab.xs.' + k))}</b><small>${esc(W.tp('lab.xs.' + k + '.d'))}</small></div>`;
      slot.innerHTML = `<figure class="dg"><div class="xs" role="img" aria-label="${esc(t('lab.xsAria'))}">
          ${box(st[0])}<span class="xa" aria-hidden="true">→</span>
          <div class="xs-g">${box(st[1], 'tg')}${box(st[2], 'cg')}</div><span class="xa" aria-hidden="true">→</span>
          ${box(st[3])}<span class="xa" aria-hidden="true">→</span>${box(st[4], 'eff')}
        </div><figcaption>${App.md('lab.xsCap')}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- the experiment designer
  W.register('experiment', {
    mount(slot, opts) {
      const ex = SO.naturalExperiments(), st = { k: ex[0] && ex[0].k, pre: 6, post: null, metric: null }, cache = new Map();
      function run() {
        const e = ex.find(x => x.k === st.k), post = st.post || e.defPost || 6, metric = st.metric || e.metric || 'revenue', key = [st.k, st.pre, post, metric, State.preset].join('|');
        if (!cache.has(key)) cache.set(key, SO.experiment(st.k, { pre: st.pre, post, metric }));
        return { e, post, metric, r: cache.get(key) };
      }
      function chart(r, truth, wd) {
        const Wd = wd, Hh = 92, l = 16, rr = 16, lo = Math.min(-.05, r.lo, truth != null ? truth : 0) - .06, hi = Math.max(.05, r.hi, truth != null ? truth : 0) + .06, X = v => l + (v - lo) / (hi - lo) * (Wd - l - rr), y = 40;
        let s = `<svg viewBox="0 0 ${Wd} ${Hh}" class="ch xci" role="img" aria-label="${esc(t('lab.ciAria', { e: Fmt.delta(r.effect), lo: Fmt.delta(r.lo), hi: Fmt.delta(r.hi) }))}">`;
        s += `<line x1="${X(0)}" x2="${X(0)}" y1="10" y2="${Hh - 22}" class="zero"/><text x="${X(0)}" y="${Hh - 6}" text-anchor="middle" class="sm">0</text>`;
        s += `<rect x="${X(r.lo).toFixed(1)}" y="${y - 7}" width="${Math.max(2, X(r.hi) - X(r.lo)).toFixed(1)}" height="14" rx="3" class="ci ${r.lo > 0 ? 'pos' : r.hi < 0 ? 'neg' : 'mid'}"/>`;
        s += `<circle cx="${X(r.effect).toFixed(1)}" cy="${y}" r="6" class="pt"/><text x="${X(r.effect).toFixed(1)}" y="${y - 13}" text-anchor="middle" class="lbl">${esc(Fmt.delta(r.effect))}</text>`;
        s += `<text x="${(X(r.lo) - 6).toFixed(1)}" y="${y + 4}" text-anchor="end" class="sm">${esc(Fmt.delta(r.lo))}</text><text x="${(X(r.hi) + 6).toFixed(1)}" y="${y + 4}" text-anchor="start" class="sm">${esc(Fmt.delta(r.hi))}</text>`;
        if (truth != null) s += `<path d="M${X(truth).toFixed(1)} ${y + 9} l-5 8 h10z" class="truth"/><text x="${X(truth).toFixed(1)}" y="${y + 42}" text-anchor="middle" class="sm tr">${esc(t('lab.truth', { v: Fmt.delta(truth) }))}</text>`;
        return s + '</svg>';
      }
      function draw() {
        const { e, post, metric, r } = run(), wd = W.width(slot), id = slot.dataset.i;
        const pick = `<div class="seg wrap" role="group" aria-label="${esc(t('lab.exPick'))}">${ex.map(x => `<button type="button" data-ex="${x.k}" aria-pressed="${x.k === st.k}">${esc(W.tp('lab.ex.' + x.k))}</button>`).join('')}</div>`;
        const mets = e.kind != null || State.preset === 'saas' ? [] : ['revenue', 'orders'];
        const ctrls = `<div class="ctrl"><label for="xp-a-${id}">${esc(t('lab.pre'))}</label><input id="xp-a-${id}" type="range" min="3" max="12" step="1" value="${st.pre}" data-pre><output>${st.pre}</output></div>
          <div class="ctrl"><label for="xp-b-${id}">${esc(t('lab.post'))}</label><input id="xp-b-${id}" type="range" min="2" max="12" step="1" value="${post}" data-post><output>${post}</output></div>
          ${mets.length ? `<div class="seg xm" role="group" aria-label="${esc(t('lab.metric'))}">${mets.map(m => `<button type="button" data-m="${m}" aria-pressed="${m === metric}">${esc(t('lab.m.' + m))}</button>`).join('')}</div>` : ''}`;
        let res;
        if (!r.applicable) res = W.na(t(r.why || 'na.didNoData'));
        else {
          const sig = r.lo > 0 || r.hi < 0, hit = e.truth != null ? (r.lo <= e.truth && e.truth <= r.hi) : null;
          res = `${chart(r, e.truth, wd)}
            <div class="kpis3"><div><small>${esc(t('lab.effect'))}</small><b class="${sig ? W.deltaCls(r.effect) : ''}">${F.num('tau', { e: r.effect, n: r.n }, Fmt.delta(r.effect))}</b></div><div><small>${esc(t('lab.ci'))}</small><b>${Fmt.delta(r.lo)} … ${Fmt.delta(r.hi)}</b></div><div><small>${esc(t('lab.nT'))}</small><b>${Fmt.int(r.n)}</b><small> / ${Fmt.int(r.nTreated)}</small></div></div>
            <p class="insight">${App.md(sig ? 'lab.res.sig' : 'lab.res.ns', { e: `<b>${Fmt.delta(r.effect)}</b>`, m: t('lab.m.' + r.metric).toLowerCase() })} ${e.truth != null ? App.md(hit ? 'lab.res.hit' : 'lab.res.miss', { v: `<b>${Fmt.delta(e.truth)}</b>` }) : App.md('lab.res.noTruth')}</p>`;
        }
        slot.innerHTML = W.card({ title: t('lab.exTitle'), per: t('lab.exPer'), chips: [W.chipLive()],
          body: `${pick}<p class="sm">${App.md(W.tpk('lab.ex.' + e.k + '.d'), { m: e.t0 != null ? Fmt.month(e.t0) : '', r: e.rep != null ? esc(D.reps[e.rep].name) : '' })}</p>${ctrls}${res}
            ${opts.mode === 'full' ? `<p class="cap">${esc(t('lab.exHow'))}</p>` : ''}` });
        slot.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => { st.k = b.dataset.ex; st.post = null; st.metric = null; W.redraw(slot, draw, `[data-ex="${st.k}"]`); }));
        slot.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { st.metric = b.dataset.m; W.redraw(slot, draw, `[data-m="${st.metric}"]`); }));
        const a = slot.querySelector('[data-pre]'), b = slot.querySelector('[data-post]');
        a.addEventListener('change', () => { st.pre = +a.value; W.redraw(slot, draw, '[data-pre]'); }); a.addEventListener('input', () => { a.nextElementSibling.textContent = a.value; });
        b.addEventListener('change', () => { st.post = +b.value; W.redraw(slot, draw, '[data-post]'); }); b.addEventListener('input', () => { b.nextElementSibling.textContent = b.value; });
      }
      draw();
      return { update() { cache.clear(); draw(); }, destroy() { } };
    }
  });
})();
