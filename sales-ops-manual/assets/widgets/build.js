/* Sales Ops Manual · widgets for chapters 15, 20, 21 and 22 of Part II.
   15: d90Plan (the first three months from the roadmap), rptInventory (reports and spreadsheets found), baseline (seven measured
       starting points), quickWins (this week's list by kind).
   20: ladder (four rungs with a live example each), revDefs (three revenues in the reports), rptPortfolio (views per report and what
       to do with it), decisionLog (a log of decisions filled from the meeting agendas).
   21: leverOrder (six levers with what each needs and moves), shadowTerr (a territory change run in the shadow), planBrief.
   22: modelCards (three models with one card), nba (next best action of one seller), modelMonitor (error month by month).
   Everything reads the engine in engine/build.js and the existing SO functions; texts are in i18n (b.*). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const pctD = v => Fmt.pct(v, Math.abs(v * 100 - Math.round(v * 100)) > 1e-9 ? 1 : 0);
  const barText = e => e.better === 'band' ? t('mat.bar.band', { lo: pctD(e.bar[0]), hi: pctD(e.bar[1]) }) : t('mat.bar.' + e.better, { b: pctD(e.bar) });
  const evVal = e => F.num(e.fid, e.inputs, e.unit === 'pct' ? Fmt.pct(e.v, 1) : Fmt.unit(e.v, e.unit));
  const status = ok => `<span class="${ok ? 'pos' : 'neg'}">${esc(t(ok ? 'path.gates.pass' : 'path.gates.fail'))}</span>`;
  const tile = (label, value, sub) => `<div class="kt"><span class="kl">${esc(label)}</span><span class="kv">${value}</span>${sub ? `<span class="kl">${sub}</span>` : ''}</div>`;
  const chLink = n => { const c = App.chapterInfo(n); return c && c.ready ? `<a class="chl" href="${App.chapterHref(n)}">${esc(t('path.steps.chLink', { n: c.label }))}</a>` : ''; };
  const mount = draw => ({ mount(slot) { const d = () => draw(slot); d(); return { update: d, destroy() { } }; } });

  // ============================================================ chapter 15
  // the first three months: phase 0 (diagnosis) in full and the start of phase 1, from the roadmap of the demo company
  W.register('d90Plan', mount(slot => {
    const R = SO.roadmap(MAT.demo(), 'mid'), p0 = R.phases[0], p1 = R.phases[1], T0 = Math.min(3, p0.T), w = W.width(slot, 300) - 40;
    const x = m => 4 + m / 3 * (w - 8), y0 = 22;
    const P1_FIRST = ['glossary', 'owners', 'sor', 'quickwins'];
    let svg = `<svg class="ch bx-90" viewBox="0 0 ${w} 64" role="img" aria-label="${esc(t('b.d90.title'))}">`;
    svg += `<rect class="bx-p0" x="${x(0)}" y="${y0}" width="${x(T0) - x(0)}" height="18" rx="3"/><rect class="bx-p1" x="${x(T0)}" y="${y0}" width="${Math.max(0, x(3) - x(T0))}" height="18" rx="3"/>`;
    svg += `<text class="bx-pl" x="${x(0) + 6}" y="${y0 + 13}">${esc(t('path.p0.name'))}</text>${T0 < 2.6 ? `<text class="bx-pl on" x="${x(T0) + 6}" y="${y0 + 13}">${esc(t('path.p1.name'))}</text>` : ''}`;
    [0, 1, 2, 3].forEach(m => { svg += `<line class="bx-tk" x1="${x(m)}" x2="${x(m)}" y1="${y0 - 6}" y2="${y0 + 24}"/><text class="bx-tl" x="${x(m)}" y="${y0 - 10}" text-anchor="${m === 0 ? 'start' : m === 3 ? 'end' : 'middle'}">${esc(m ? t('b.d90.month', { m }) : t('b.d90.start'))}</text>`; });
    svg += `<text class="bx-tl" x="${x(T0)}" y="${y0 + 38}" text-anchor="middle">${Fmt.num(T0, 1)} ${esc(t('ui.unit.months'))}</text></svg>`;
    const list = (steps, k) => `<div class="bx-col"><div class="dm-sub">${esc(t('b.d90.col.' + k))}</div><ol class="bx-ol">${steps.map(s => `<li>${esc(t('path.st.' + s.k))}</li>`).join('')}</ol></div>`;
    slot.innerHTML = W.card({ title: t('b.d90.title'), per: t('b.d90.per'), chips: [W.chipAs()],
      body: `${svg}<div class="bx-cols">${list(p0.steps, 'p0')}${list(p1.steps.filter(s => P1_FIRST.indexOf(s.k) >= 0), 'p1')}</div>
        <div class="dm-sub">${esc(t('b.d90.outH'))}</div><ul class="bx-ul">${['out1', 'out2', 'out3', 'out4', 'out5'].map(k => `<li>${App.md('b.d90.' + k)}</li>`).join('')}</ul>
        <p class="cap">${esc(t('b.d90.cap', { t: Fmt.num(T0, 1) }))}</p>` });
  }));

  // reports and spreadsheets found in the inventory
  W.register('rptInventory', mount(slot => {
    const R = SO.reports(), kinds = ['manual', 'auto', 'dash'], topics = [...new Set(R.rows.map(r => r.topic))];
    const hrs = F.num('manualHours', { n: R.nManual, h: R.hbar }, Fmt.num(R.hours, 0) + ' h');
    const cell = (tp, k) => { const n = R.rows.filter(r => r.topic === tp && r.kind === k).length; return `<td class="r">${n ? Fmt.int(n) : '<span class="mut">–</span>'}</td>`; };
    const body = topics.map(tp => `<tr><th scope="row">${esc(t('b.topic.' + tp))}</th>${kinds.map(k => cell(tp, k)).join('')}<td class="r">${Fmt.int(new Set(R.rows.filter(r => r.topic === tp).map(r => r.owner)).size)}</td></tr>`).join('');
    const tot = kinds.map(k => `<td class="r">${Fmt.int(R.rows.filter(r => r.kind === k).length)}</td>`).join('');
    slot.innerHTML = W.card({ title: t('b.inv.title'), per: t('b.inv.per'), chips: [W.chipSyn(), W.chipAs()],
      body: `<div class="kts">${tile(t('b.inv.n'), Fmt.int(R.N))}${tile(t('b.inv.manual'), Fmt.int(R.nManual), esc(Fmt.pct(R.nManual / R.N, 0)))}${tile(t('b.inv.hours'), hrs, esc(t('b.inv.perMonth')))}${tile(t('b.inv.defs'), Fmt.int(R.defsUsed.length), esc(t('b.inv.defsSub')))}</div>
        <div class="tscroll"><table class="tbl bx-inv"><thead><tr><th>${esc(t('b.inv.topic'))}</th>${kinds.map(k => `<th class="r">${esc(t('b.kind.' + k))}</th>`).join('')}<th class="r">${esc(t('b.inv.owners'))}</th></tr></thead><tbody>${body}</tbody><tfoot><tr><td>${esc(t('b.inv.total'))}</td>${tot}<td></td></tr></tfoot></table></div>
        <p class="insight">${App.md('b.inv.ins', { h: hrs, n: `<b>${Fmt.int(R.nManual)}</b>`, d: `<b>${Fmt.int(R.defsUsed.length)}</b>` })}</p>` });
  }));

  // seven measured starting points: the same evidence the maturity model and the gates use
  W.register('baseline', mount(slot => {
    const E = SO.evidence(), dim = k => MAT.DIMS[MAT.idx(k)];
    const rows = E.map(e => `<tr><td><span class="code">${esc(dim(e.dim).code)}</span> ${esc(t('mat.ev.' + e.k))}</td><td class="r">${evVal(e)}</td><td class="mut">${esc(barText(e))}</td><td>${status(e.pass)}</td></tr>`).join('');
    const ok = E.filter(e => e.pass).length;
    slot.innerHTML = W.card({ title: t('b.base.title'), per: t('preset.' + State.preset), chips: [W.chipLive(), W.chipAs()],
      body: `<div class="tscroll"><table class="tbl bx-base"><thead><tr><th>${esc(t('b.base.m'))}</th><th class="r">${esc(t('b.base.v'))}</th><th>${esc(t('b.base.bar'))}</th><th>${esc(t('b.base.st'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="insight">${App.md('b.base.ins', { k: `<b>${ok}</b>`, n: E.length })}</p>` });
  }));

  // this week's list, all of it, by kind
  W.register('quickWins', mount(slot => {
    const Q = SO.quickWins(), max = Math.max(1, ...Q.rows.map(r => r.money));
    const rows = Q.rows.map(r => `<div class="row"><span>${esc(t('todo.t.' + r.k))} <span class="mut">· ${Fmt.int(r.n)}</span></span><span class="bar"><i style="width:${(r.money / max * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="v">${esc(Fmt.eurK(r.money))}</span></div>`).join('');
    const S = F.num('stake', { n: Q.n, m: Q.n ? Q.money / Q.n : 0 }, Fmt.eurK(Q.money));
    slot.innerHTML = W.card({ title: t('b.qw.title'), per: t('b.qw.per'), chips: [W.chipLive(), State.preset !== 'saas' ? W.chipAs() : ''],
      body: Q.rows.length ? `<div class="bars-h">${rows}</div>
        <div class="tscroll"><table class="tbl bx-qw"><thead><tr><th>${esc(t('b.qw.kind'))}</th><th>${esc(t('b.qw.do'))}</th><th>${esc(t('b.qw.who'))}</th></tr></thead><tbody>${Q.rows.map(r => `<tr><td>${esc(t('todo.t.' + r.k))}</td><td>${esc(W.tp('todo.do.' + r.k))}</td><td>${esc(t('b.qw.who.' + r.k))}</td></tr>`).join('')}</tbody></table></div>
        <p class="insight">${App.md('b.qw.ins', { n: `<b>${Fmt.int(Q.n)}</b>`, s: S })}</p>` : W.na('todo.none') });
  }));

  // ============================================================ chapter 20
  W.register('ladder', mount(slot => {
    const Ld = SO.ladder(), lvl = MAT.demo()[MAT.idx('analytics')];
    const g = F.num('growth', { x1: Ld.desc.x1, x0: Ld.desc.x0 }, (Ld.desc.g >= 0 ? '+' : '') + Fmt.pct(Ld.desc.g, 1));
    const b = Ld.diag.bar, bt = SO.backtest();
    const bn = b ? t('br.' + Ld.diag.kind + '.' + b.k, { a: SO.label('pytd'), b: SO.label('ytd'), ma: '', mb: '' }) : '';
    const it = Ld.presc.item;
    const ex = {
      desc: App.md('b.lad.desc.ex', { r: `<b>${esc(Fmt.eurK(Ld.desc.x1))}</b>`, g }),
      diag: b ? App.md('b.lad.diag.ex', { d: `<b>${esc(bn)}</b>`, v: F.num(b.fid, b.inputs, (b.v >= 0 ? '+' : '') + Fmt.eurK(b.v)) }) : '',
      pred: App.md('b.lad.pred.ex', { f: `<b>${esc(Fmt.eurK(Ld.pred.sum))}</b>`, e: F.num('mape', { E: bt.ae, A: bt.A }, Fmt.pct(bt.wmape, 1)) }),
      presc: it ? App.md('b.lad.presc.ex', { k: `<b>${esc(t('todo.t.' + it.type))}</b>`, m: `<b>${esc(Fmt.eurK(it.money))}</b>`, n: Fmt.int(Ld.presc.n) }) : esc(t('todo.none'))
    };
    const R = ['desc', 'diag', 'pred', 'presc'];
    const rungs = R.map((k, i) => { const on = lvl >= i + 2; return `<li class="bx-rung${on ? ' on' : ''}" style="--i:${i}"><div class="bx-rn"><span class="lvn">${i + 2}</span><b>${esc(t('b.lad.' + k))}</b><span class="mut">${esc(t('b.lad.' + k + '.q'))}</span></div><p>${ex[k]}</p><p class="cap">${esc(t('b.lad.' + k + '.who'))}${on ? ' · <b>' + esc(t('b.lad.inPlace')) + '</b>' : ''}</p></li>`; }).reverse().join('');
    slot.innerHTML = W.card({ title: t('b.lad.title'), per: t('preset.' + State.preset), chips: [W.chipLive()],
      body: `<ol class="bx-lad">${rungs}</ol><p class="insight">${App.md('b.lad.ins', { l: `<b>${lvl}</b>` })}</p>` });
  }));

  // three definitions of revenue this year, and how many reports use each
  W.register('revDefs', mount(slot => {
    const V = SO.revDefs(), R = SO.reports(), max = Math.max(...V.defs.map(d => d.v));
    const rows = V.defs.map(d => `<div class="row"><span>${esc(t('b.def.' + d.k))}</span><span class="bar"><i style="width:${(d.v / max * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="v">${esc(Fmt.eurK(d.v))}</span></div>`).join('');
    const use = V.defs.map(d => `<tr><td>${esc(t('b.def.' + d.k))}</td><td>${esc(t('b.def.' + d.k + '.d'))}</td><td class="r">${Fmt.int(R.rows.filter(r => r.def === d.k).length)}</td></tr>`).join('');
    const sp = F.num('defSpread', { hi: V.hi.v, lo: V.lo.v }, Fmt.pct(V.spread, 1));
    slot.innerHTML = W.card({ title: t('b.def.title'), per: SO.label('ytd'), chips: [W.chipLive()],
      body: `<div class="bars-h">${rows}</div>
        <div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('b.def.h'))}</th><th>${esc(t('b.def.hd'))}</th><th class="r">${esc(t('b.def.hn'))}</th></tr></thead><tbody>${use}</tbody></table></div>
        <p class="insight">${App.md('b.def.ins', { s: sp, hi: esc(t('b.def.' + V.hi.k)), lo: esc(t('b.def.' + V.lo.k)) })}</p>` });
  }));

  // views per report in the last quarter, coloured by what to do with it
  W.register('rptPortfolio', mount(slot => {
    const R = SO.reports(), w = W.width(slot, 300) - 40, h = 150, n = R.rows.length, bw = (w - 40) / n, max = Math.max(1, R.rows[0].views);
    const ACTS = ['keep', 'merge', 'automate', 'retire'];
    let svg = `<svg class="ch bx-pf" viewBox="0 0 ${w} ${h + 22}" role="img" aria-label="${esc(t('b.pf.title'))}">`;
    const y = v => 6 + (1 - Math.sqrt(v / max)) * (h - 6);
    [max, Math.round(max / 4), Math.round(max / 25)].forEach(v => { svg += `<line class="gl" x1="38" x2="${w}" y1="${y(v)}" y2="${y(v)}"/><text class="bx-tl" x="34" y="${y(v) + 4}" text-anchor="end">${Fmt.int(v)}</text>`; });
    R.rows.forEach((r, i) => { const yy = r.views ? y(r.views) : h - 4; svg += `<rect class="bx-a ${r.act}" x="${40 + i * bw + .5}" y="${yy}" width="${Math.max(1, bw - 1)}" height="${Math.max(4, h - yy)}"><title>${esc(r.id + ' · ' + t('b.topic.' + r.topic) + ' · ' + t('b.kind.' + r.kind) + ' · ' + Fmt.int(r.views))}</title></rect>`; });
    svg += `<text class="bx-tl" x="40" y="${h + 16}">${esc(t('b.pf.most'))}</text><text class="bx-tl" x="${w}" y="${h + 16}" text-anchor="end">${esc(t('b.pf.least'))}</text></svg>`;
    const leg = ACTS.map(a => `<span><i class="bx-a ${a}"></i>${esc(t('b.pf.' + a))} ${Fmt.int(R.rows.filter(r => r.act === a).length)}</span>`).join('');
    const u = F.num('rptUnused', { x: R.unused, n: R.N }, Fmt.pct(R.unusedShare, 1));
    slot.innerHTML = W.card({ title: t('b.pf.title'), per: t('b.pf.per'), chips: [W.chipSyn(), W.chipAs()],
      body: `${svg}<div class="legend bx-leg">${leg}</div>
        <p class="insight">${App.md('b.pf.ins', { u, n: `<b>${Fmt.int(R.N)}</b>`, k: `<b>${Fmt.int(R.after)}</b>`, a: `<b>${Fmt.int(R.automate)}</b>` })}</p>
        <p class="cap">${esc(t('b.pf.cap'))}</p>` });
  }));

  // a decision log filled from the three meeting agendas
  W.register('decisionLog', mount(slot => {
    const ar = SO.atRisk(), at = SO.attainment(), Ld = SO.ladder(), b = Ld.diag.bar;
    const bn = b ? t('br.' + Ld.diag.kind + '.' + b.k, { a: SO.label('pytd'), b: SO.label('ytd'), ma: '', mb: '' }) : '';
    const rows = [
      { k: 'week', saw: App.md(ar.saas ? 'b.log.week.saw.saas' : 'b.log.week.saw', { n: `<b>${Fmt.int(ar.n)}</b>`, v: `<b>${esc(Fmt.eurK(ar.value))}</b>` }) },
      { k: 'month', saw: b ? App.md('b.log.month.saw', { d: esc(bn), v: F.num(b.fid, b.inputs, (b.v >= 0 ? '+' : '') + Fmt.eurK(b.v)) }) : '' },
      { k: 'quarter', saw: App.md('b.log.quarter.saw', { s: F.num('shareAtTarget', { k: at.k, n: at.n }, Fmt.pct(at.share, 0)) }) }
    ];
    const body = rows.map(r => `<tr><td><b>${esc(t('b.log.' + r.k))}</b></td><td>${r.saw}</td><td>${esc(W.tp('b.log.' + r.k + '.dec'))}</td><td>${esc(t('b.log.' + r.k + '.own'))}</td><td>${esc(t('b.log.' + r.k + '.rev'))}</td></tr>`).join('');
    slot.innerHTML = W.card({ title: t('b.log.title'), per: t('b.log.per'), chips: [W.chipLive()],
      body: `<div class="tscroll"><table class="tbl bx-log"><thead><tr><th>${esc(t('b.log.h.m'))}</th><th>${esc(t('b.log.h.saw'))}</th><th>${esc(t('b.log.h.dec'))}</th><th>${esc(t('b.log.h.own'))}</th><th>${esc(t('b.log.h.rev'))}</th></tr></thead><tbody>${body}</tbody></table></div>
        <p class="cap">${esc(t('b.log.cap'))}</p>` });
  }));

  // ============================================================ chapter 21
  W.register('leverOrder', mount(slot => {
    const LV = SO.levers();
    const meas = (e, show) => `<span class="mev"><span class="mev-l">${esc(t('mat.ev.' + (e.k === 'skill' ? 'skill' : e.k)))}</span> ${evVal(e)}${show ? ' ' + status(e.pass) : ''}</span>`;
    const body = LV.map(l => {
      const st = l.wait ? 'wait' : l.ready ? 'ready' : 'fix';
      return `<tr><td class="r">${l.i + 1}</td><td><b>${esc(t('b.lev.' + l.k))}</b><br>${chLink(l.ch)}</td><td>${l.need.map(e => meas(e, true)).join('<br>')}</td><td>${l.res ? meas(l.res, true) : '<span class="mut">–</span>'}</td><td><span class="bx-st ${st}">${esc(t('b.lev.st.' + st))}</span></td></tr>`;
    }).join('');
    const first = LV.find(l => !l.ready);
    slot.innerHTML = W.card({ title: t('b.lev.title'), per: t('preset.' + State.preset), chips: [W.chipLive(), W.chipAs()],
      body: `<div class="tscroll"><table class="tbl bx-lev"><thead><tr><th class="r">#</th><th>${esc(t('b.lev.h.l'))}</th><th>${esc(t('b.lev.h.need'))}</th><th>${esc(t('b.lev.h.res'))}</th><th>${esc(t('b.lev.h.st'))}</th></tr></thead><tbody>${body}</tbody></table></div>
        <p class="insight">${first ? App.md('b.lev.ins', { l: `<b>${esc(t('b.lev.' + first.k))}</b>` }) : App.md('b.lev.insAll')}</p>` });
  }));

  // a territory change run in the shadow: today's map against a rebalanced one
  W.register('shadowTerr', mount(slot => {
    const S = SO.shadowTerr(), c0 = F.num('cvOmega', { sd: S.e0.cvO * S.mu0, mu: S.mu0 }, Fmt.pct(S.e0.cvO, 1)), c1 = F.num('cvOmega', { sd: S.e1.cvO * S.mu1, mu: S.mu1 }, Fmt.pct(S.e1.cvO, 1));
    const d = F.num('disrupt', { k: S.e1.moved, n: S.e1.total }, Fmt.pct(S.e1.D, 1)), bar = State.a('cvTarget');
    slot.innerHTML = W.card({ title: t('b.sh.title'), per: t('b.sh.per', { n: S.nReps }), chips: [W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('b.sh.cv0'), c0, `<span class="${S.e0.cvO <= bar ? 'pos' : 'neg'}">${esc(t('mat.bar.lower', { b: pctD(bar) }))}</span>`)}${tile(t('b.sh.cv1'), c1, `<span class="${S.e1.cvO <= bar ? 'pos' : 'neg'}">${esc(t('mat.bar.lower', { b: pctD(bar) }))}</span>`)}${tile(t('b.sh.moved'), d, esc(t('b.sh.movedSub', { k: Fmt.int(S.e1.moved), n: Fmt.int(S.e1.total) })))}${tile(t('b.sh.steps'), Fmt.int(S.steps))}</div>
        <p class="insight">${App.md('b.sh.ins', { c0, c1, d })}</p><p class="cap">${esc(t('b.sh.cap'))}</p>` });
  }));

  // the first annual plan from data: the wizard lives in the Sales Ops App
  W.register('planBrief', mount(slot => {
    const S = SO.planSummary();
    const R = F.num('planRev', { R0: S.R0, g: S.g }, Fmt.eurK(S.R));
    slot.innerHTML = W.card({ title: t('b.pb.title', { y: S.year }), per: t('b.pb.per'), chips: [W.chipLive(), W.chipAs()],
      body: `<div class="kts">${tile(t('b.pb.rev'), R)}${tile(t('b.pb.gap'), Fmt.num(S.gapFte, 1) + ' FTE', esc(t('b.pb.gapSub')))}${tile(t('b.pb.cos'), F.num('cos', { base: S.payroll, pay: S.payYear, trav: S.travel, R: S.R }, Fmt.pct(S.cos, 1)))}${tile(t('b.pb.k100'), Fmt.int(S.k100) + ' / ' + Fmt.int(S.nAt))}</div>
        <p class="insight">${App.md('b.pb.ins')}</p><div class="acts"><a class="ib pri" href="${App.appHref('year')}">${esc(t('b.pb.open'))}</a></div>` });
  }));

  // ============================================================ chapter 22
  W.register('modelCards', mount(slot => {
    const M = SO.models();
    const card = m => `<div class="bx-mc"><div class="bx-mh"><b>${esc(t('b.mod.' + m.k))}</b><span class="mut">${esc(t('b.mod.' + m.k + '.q'))}</span></div>
      <dl class="bx-dl"><dt>${esc(t('b.mod.target'))}</dt><dd>${esc(W.tp('b.mod.' + m.k + '.y'))}</dd><dt>${esc(t('b.mod.data'))}</dt><dd>${esc(W.tp('b.mod.' + m.k + '.x'))}</dd>
      <dt>${esc(t('b.mod.' + m.k + '.m'))}</dt><dd>${F.num(m.fid, m.inputs, Fmt.unit(m.v, m.unit))}${m.ok == null ? '' : ' ' + status(m.ok)}</dd><dt>${esc(t('b.mod.feeds'))}</dt><dd>${esc(t('b.mod.' + m.k + '.f'))}</dd></dl></div>`;
    slot.innerHTML = W.card({ title: t('b.mod.title'), per: t('preset.' + State.preset), chips: [W.chipLive()],
      body: `<div class="bx-mcs">${M.map(card).join('')}</div><p class="cap">${esc(t('b.mod.cap', { a: Fmt.dec(State.a('aucMin'), 2), l: Fmt.x(State.a('liftMin')) }))}</p>` });
  }));

  W.register('nba', mount(slot => {
    const N = SO.nba(), r = N.rep != null ? D.reps[N.rep] : null;
    slot.innerHTML = W.card({ title: t('b.nba.title'), per: r ? t('b.nba.per', { n: r.name }) : '', chips: [W.chipLive(), State.preset !== 'saas' ? W.chipAs() : ''],
      body: N.items.length ? `<ol class="todo">${N.items.map(W.todoLi).join('')}</ol><p class="insight">${App.md('b.nba.ins', { m: `<b>${esc(Fmt.eurK(N.money))}</b>`, r: `<b>${Fmt.int(N.nReps)}</b>` })}</p>` : W.na('todo.none') });
  }));

  // the forecast's error month by month on months it did not see; red where it is above the bar
  W.register('modelMonitor', mount(slot => {
    const Mo = SO.monitor(), w = W.width(slot, 300) - 40, h = 140, n = Mo.rows.length, bw = (w - 34) / n;
    const max = Math.max(Mo.bar * 1.6, ...Mo.rows.map(r => r.e)), y = v => 8 + (1 - v / max) * (h - 8);
    let svg = `<svg class="ch bx-mo" viewBox="0 0 ${w} ${h + 22}" role="img" aria-label="${esc(t('b.mo.title'))}">`;
    Mo.rows.forEach((r, i) => { svg += `<rect class="bx-e ${r.over ? 'over' : ''}" x="${34 + i * bw + 3}" y="${y(r.e)}" width="${Math.max(2, bw - 6)}" height="${h - y(r.e)}"><title>${esc(Fmt.month(r.t) + ' · ' + Fmt.pct(r.e, 1))}</title></rect><text class="bx-tl" x="${34 + i * bw + bw / 2}" y="${h + 16}" text-anchor="middle">${esc(Fmt.month(r.t).slice(0, 3))}</text>`; });
    svg += `<line class="bx-bar" x1="30" x2="${w}" y1="${y(Mo.bar)}" y2="${y(Mo.bar)}"/><text class="bx-tl" x="28" y="${y(Mo.bar) + 4}" text-anchor="end">${esc(pctD(Mo.bar))}</text><line class="ax" x1="30" x2="${w}" y1="${h}" y2="${h}"/></svg>`;
    const wm = F.num('mape', { E: Mo.ae, A: Mo.A }, Fmt.pct(Mo.wm, 1));
    slot.innerHTML = W.card({ title: t('b.mo.title'), per: t('b.mo.per'), chips: [W.chipLive(), W.chipAs()],
      body: `${svg}<div class="legend"><span><i style="background:var(--accent)"></i>${esc(t('b.mo.ok'))}</span><span><i style="background:var(--neg)"></i>${esc(t('b.mo.over'))}</span><span><i style="height:2px;background:var(--ink3)"></i>${esc(t('b.mo.bar'))}</span></div>
        <p class="insight">${App.md(Mo.drift ? 'b.mo.insDrift' : 'b.mo.ins', { w: wm, k: `<b>${Mo.nOver}</b>`, n: n, r: `<b>${esc(Fmt.pct(Mo.recent, 1))}</b>`, b: `<b>${esc(Fmt.pct(Mo.before, 1))}</b>` })}</p>` });
  }));
  // ============================================================ appendix A · the maturity checklist and the roadmap on one page
  W.register('matCheck', mount(slot => {
    const src = MAT.source(), L = MAT.levels(src);
    const dots = l => `<span class="bx-dots" aria-label="${esc(t('mat.level', { n: l }))}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
    const body = MAT.DIMS.map((d, i) => { const l = L[i], nx = Math.min(5, l + 1); return `<tr><td><span class="code">${esc(d.code)}</span>${esc(t('mat.dim.' + d.k))}</td><td>${dots(l)}</td><td>${l >= 5 ? `<span class="mut">${esc(t('b.chk.top'))}</span>` : esc(t('mat.c.' + d.k + '.' + nx))}</td><td>${chLink(d.ch)}</td></tr>`; }).join('');
    const m = SO.maturity(L);
    slot.innerHTML = W.card({ title: t('b.chk.title'), per: t('mat.who.' + src), chips: [W.chipAs()],
      body: `<div class="tscroll"><table class="tbl bx-chk"><thead><tr><th>${esc(t('b.chk.dim'))}</th><th>${esc(t('b.chk.lv'))}</th><th>${esc(t('b.chk.next'))}</th><th></th></tr></thead><tbody>${body}</tbody></table></div>
        <p class="insight">${App.md('b.chk.ins', { s: F.num('matStage', { med: m.med, f: m.floorMin }, String(m.stage)), w: esc(t('mat.dim.' + m.weakest.k)) })}</p>` });
  }));
  W.register('pathOnePage', mount(slot => {
    const R = SO.roadmap(), G = MAT.GATES;
    const body = R.phases.map(p => `<tr><td class="r">${p.i}</td><td><b>${esc(t('path.' + p.k + '.name'))}</b><br><span class="mut">${esc(t('path.' + p.k + '.goal'))}</span></td><td class="r">${p.done ? `<span class="pos">${esc(t('path.gantt.reached'))}</span>` : esc(Fmt.num(p.T, 1))}</td><td class="r">${Fmt.int(p.steps.filter(x => x.need).length)}</td><td>${G.filter(g => g.ph === p.k).map(g => esc(t('path.gate.' + g.k))).join('<br>')}</td></tr>`).join('');
    const tot = F.num('roadTotal', Object.fromEntries(R.phases.map((p, i) => ['t' + i, p.T])), Fmt.num(R.total, 1) + ' ' + t('ui.unit.months'));
    slot.innerHTML = W.card({ title: t('b.one.title'), per: t('mat.who.' + MAT.source()) + ' · ' + t('path.size.' + R.size), chips: [W.chipAs()],
      body: `<div class="tscroll"><table class="tbl bx-one"><thead><tr><th class="r">#</th><th>${esc(t('b.one.ph'))}</th><th class="r">${esc(t('ui.unit.months'))}</th><th class="r">${esc(t('b.one.steps'))}</th><th>${esc(t('b.one.gate'))}</th></tr></thead><tbody>${body}</tbody></table></div>
        <p class="insight">${App.md('b.one.ins', { T: tot })}</p><div class="acts"><a class="ib" href="${App.studioHref('path/roadmap')}">${esc(t('b.one.open'))}</a></div>` });
  }));
})();
