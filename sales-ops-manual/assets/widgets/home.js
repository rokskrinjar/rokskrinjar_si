/* Sales Ops Manual · Studio Home widgets: "kpiStrip" (four headline numbers) and "todo" (what's next this week: the five
   items with the most money at stake, from at-risk customers, deals due, vacant territories and unusual discounts). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('kpiStrip', {
    mount(slot) {
      const P = State.preset, id = SO.identity(), [a1, b1] = D.meta.periods.ytd, [a0, b0] = D.meta.periods.pytd;
      let r1 = 0, r0 = 0, pl = 0, g1 = 0; for (let m = a1; m <= b1; m++) { r1 += D.cube.total[m]; pl += D.budget.total[m]; g1 += D.cube.totalGM[m]; } for (let m = a0; m <= b0; m++) r0 += D.cube.total[m];
      const o1 = SO.objective({ per: 'l12' }), o0 = SO.objective({ per: 'p12' });
      const bk = SO.bucket();
      const tile = (k, v, d, sub, good) => `<div class="fac kpi"><div class="k"><span>${esc(k)}</span></div><div class="v">${v}</div><div class="d ${W.goodCls(d, good == null ? 1 : good)}">${d == null ? '' : Fmt.delta(d)}</div><div class="cap">${sub}</div></div>`;
      const first = P === 'saas'
        ? tile(t('kpi.arr'), F.num('arrId', { N: id.factors[0].v1, s: id.factors[1].v1, p: id.factors[2].v1 }, Fmt.eurK(id.R1)), id.d, esc(t('kpi.vsMonth', { m: Fmt.month(id.m0) })))
        : tile(t('kpi.rev'), F.num('growth', { x1: r1, x0: r0 }, Fmt.eurK(r1)), r1 / r0 - 1, esc(t('kpi.vsPy', { per: SO.label('ytd') })));
      slot.innerHTML = `<div class="factors kpis">${first}
        ${tile(t('kpi.plan'), F.num('attain', { R: r1, Q: pl }), r1 / pl - 1, esc(t('kpi.planSub', { pl: Fmt.eurK(pl) })))}
        ${tile(t('kpi.cust'), F.num('bucket', { N0: bk.N0, Nw: bk.nw, Rt: bk.ret, Lo: bk.lost }), bk.N1 / bk.N0 - 1, esc(t('kpi.custSub', { nw: Fmt.int(bk.nw + bk.ret), lo: Fmt.int(bk.lost) })))}
        ${tile(t('kpi.profit'), F.num('profitSell', { GM: o1.gm, C: o1.csell }), o0.profit ? o1.profit / o0.profit - 1 : null, esc(t('kpi.profitSub', { gm: Fmt.pct(g1 / r1, 1) })))}</div>`;
      return { destroy() { } };
    }
  });

  // one item of the list (also used by the next-best-action card of chapter 22)
  W.todoLi = (x, i) => {
    let who = '', why = '';
    if (x.cust != null && D.customers[x.cust]) who = App.profLink('cust', x.cust, D.customers[x.cust].name);
    if (x.type === 'atRisk') why = App.md('todo.atRisk', { d: Fmt.int(x.days), c: Fmt.int(x.cad), k: F.num('share', { x: x.days, n: x.cad }, Fmt.num(x.over, 1) + '×') });
    if (x.type === 'renewal') why = App.md('todo.renewal', { m: x.due, u0: Fmt.pct(x.u0, 0), u1: Fmt.pct(x.u1, 0) });
    if (x.type === 'deal') { const o = D.opps[x.opp]; who = App.profLink('opp', x.opp, t('opp.' + o.type) + (o.cust != null ? ' · ' + D.customers[o.cust].name : '')); why = App.md(x.late ? 'todo.dealLate' : 'todo.deal', { v: Fmt.eurK(x.value), p: Fmt.pct(x.prob || .5, 0), st: o.stage ? t('stage.' + o.stage) : '' }); }
    if (x.type === 'vacant') { const r = D.reps[x.rep]; who = App.profLink('rep', r.id, r.name); why = App.md('todo.vacant', { m: Fmt.month(r.left), role: t('role.' + r.role) }); }
    if (x.type === 'leak') why = App.md('todo.leak', { own: Fmt.pct(x.own, 1), peer: Fmt.pct(x.peer, 1) });
    return `<li><span class="n">${i + 1}</span><div class="b"><div class="h"><span class="ty">${esc(t('todo.t.' + x.type))}</span>${who}</div><p>${why}</p><p class="do">${esc(W.tp('todo.do.' + x.type))}</p></div><div class="m"><b>${esc(Fmt.eurK(x.money))}</b><small>${esc(t('todo.atStake'))}</small></div></li>`;
  };
  W.register('todo', {
    mount(slot) {
      function draw() {
        const td = SO.todo(), P = State.preset;
        const rows = td.items.map(W.todoLi).join('');
        const counts = Object.keys(td.counts).map(k => `${esc(t('todo.t.' + k))} ${Fmt.int(td.counts[k])}`).join(' · ');
        slot.innerHTML = W.card({ title: t('todo.title'), per: t('todo.per'), chips: [W.chipLive(), P !== 'saas' ? W.chipAs() : ''],
          body: td.items.length ? `<ol class="todo">${rows}</ol><p class="cap">${esc(t('todo.cap', { counts }))}</p>` : W.na('todo.none') });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
