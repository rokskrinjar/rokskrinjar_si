/* Sales Ops Manual · chapter 1 · What Sales Ops is. Structure only; all text is in i18n (ch01.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  App.chapters[1] = {
    n: 1, slug: '01-what-is-sales-ops', read: 9, module: 'home',
    uses: ['repCost', 'cTravel', 'cChan', 'delta', 'h', 'u', 'tau', 'roadFactor'],
    notes: ['ch01.note1', 'ch01.note2'],
    blocks: [
      { sec: 's1', num: '1.1', h: 'ch01.s1.h' },
      { p: 'ch01.s1.p1' }, { p: 'ch01.s1.p2' },
      { dg: 'twoHalves' },
      { p: 'ch01.s1.p3' },
      { sec: 's2', num: '1.2', h: 'ch01.s2.h' },
      { p: 'ch01.s2.p1' },
      { dg: 'raceTrack' },
      { p: 'ch01.s2.p2', say: true },
      { sec: 's3', num: '1.3', h: 'ch01.s3.h' },
      { formula: 'obj', rough: 'ch01.s3.rough', inputs: () => { const o = SO.objective(); return { GM: o.gm, C: o.csell, delta: State.a('delta'), T: 5 }; } },
      { p: 'ch01.s3.p1' },
      { wg: 'objective' },
      { p: 'ch01.s3.p2', say: true },
      { sec: 's4', num: '1.4', h: 'ch01.s4.h' },
      { p: 'ch01.s4.p1' },
      { wg: 'fourFactors' },
      { p: 'ch01.s4.p2' },
      { lens: true },
      { formulas: true, num: '5' },
      { studio: 'ch01.studio', module: 'home' }
    ],
    lens: {
      distribution: {
        eq: 'R = N \\cdot f \\cdot \\bar L \\cdot \\bar v', key: 'lens.ch01.distribution', dif: 'lens.ch01.distribution.dif',
        vars() {
          const [a, b] = SO.per('l12'); const t = D.total({ from: a, to: b });
          const field = D.sumMonths(D.cube.chanMonth, a, b, 36, 0) / t.net;
          const used = D.channels.filter((c, k) => D.sumMonths(D.cube.chanMonth, a, b, 36, k) > 0).length;
          const o = SO.objective();
          return { N: fx('activeN', { n: t.customers }), O: Fmt.int(t.orders), Ln: Fmt.int(t.lines), field: Fmt.pct(field, 0), chs: used, util: fx('util', { Hr: o.hReq, Ha: o.hAvail }) };
        }
      },
      saas: {
        eq: 'ARR = N \\cdot \\bar s \\cdot \\bar p', key: 'lens.ch01.saas', dif: 'lens.ch01.saas.dif',
        vars() {
          const id = SO.identity(); const f = id.factors;
          const A = D.activities; let touch = 0; for (let i = 0; i < A.n; i++) if (A.type[i] === 2 && A.month[i] >= 24) touch += A.n_[i];
          const o = SO.objective();
          return { N: fx('activeN', { n: f[0].v1 }), ARR: fx('arrId', { N: f[0].v1, s: f[1].v1, p: f[2].v1 }), touch: Fmt.int(touch), util: fx('util', { Hr: o.hReq, Ha: o.hAvail }) };
        }
      },
      projects: {
        eq: 'R = N_{won} \\cdot \\bar A + R_{svc}', key: 'lens.ch01.projects', dif: 'lens.ch01.projects.dif',
        vars() {
          const id = SO.identity({ per: 'l12', cmp: 'p12' }); const f = id.factors;
          let tot = 0; for (let m = 24; m < 36; m++) tot += D.cube.total[m];
          return { Nw: fx('dealsWon', { n: f[0].v1 }), A: fx('avgDeal', { V: f[0].v1 * f[1].v1, n: f[0].v1 }), units: Fmt.int(D.base.length), svc: fx('svcRev', { R: f[2].v1 }), share: Fmt.pct(f[2].v1 / tot, 0) };
        }
      }
    },
    formulas() {
      const o = SO.objective(), id = SO.identity(), f = id.factors;
      const list = [
        { id: 'obj', inputs: { GM: o.gm, C: o.csell, delta: State.a('delta'), T: 5 } },
        { id: 'profitSell', inputs: { GM: o.gm, C: o.csell } },
        { id: 'csell', inputs: { pay: o.payroll, trav: o.travel, chan: o.channel } },
        { id: 'gm', inputs: { R: o.net, COGS: o.net - o.gm } },
        { id: 'hReq', inputs: { V: o.visits, tau: State.a('tau'), theta: o.visits ? o.hReq / o.visits - State.a('tau') : 0 } },
        { id: 'hAvail', inputs: { n: o.fieldFte, h: State.a('h'), u: State.a('u') } },
        { id: 'util', inputs: { Hr: o.hReq, Ha: o.hAvail } }
      ];
      if (id.fid === 'revId') list.push({ id: 'revId', inputs: { N: f[0].v1, f: f[1].v1, L: f[2].v1, v: f[3].v1 } });
      if (id.fid === 'arrId') list.push({ id: 'arrId', inputs: { N: f[0].v1, s: f[1].v1, p: f[2].v1 } });
      if (id.fid === 'projId') list.push({ id: 'projId', inputs: { Nw: f[0].v1, A: f[1].v1, Rs: f[2].v1 } });
      return list;
    }
  };
})();
