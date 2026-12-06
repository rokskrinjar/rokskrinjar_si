/* Sales Ops Manual · chapter 7 · Targets and incentives. Structure only; all text is in i18n (ch07.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  App.chapters[7] = {
    n: 7, slug: '07-targets-incentives', read: 12, module: 'targets',
    uses: ['alpha', 'buffer', 'rampTau', 'A0', 'pi0', 'lambda', 'Ac', 'varPay', 'repCost'],
    notes: ['ch07.note1', 'ch07.note2'],
    blocks: [
      { sec: 's1', num: '7.1', h: 'ch07.s1.h' },
      { p: 'ch07.s1.p1' },
      { formula: 'quota', rough: 'ch07.s1.rough', inputs: () => { const q = SO.quota(), x = q.rows[0]; return { alpha: q.alpha, hs: x.hs, ps: x.ps, rho: x.rho, k: q.pool * q.buffer / q.rows.reduce((a, y) => a + y.w, 0) }; } },
      { dg: 'cake' },
      { p: 'ch07.s1.p2', say: true },
      { wg: 'quota' },
      { sec: 's2', num: '7.2', h: 'ch07.s2.h' },
      { p: 'ch07.s2.p1' },
      { wg: 'attainment' },
      { p: 'ch07.s2.p2' },
      { sec: 's3', num: '7.3', h: 'ch07.s3.h' },
      { p: 'ch07.s3.p1' },
      { formula: 'payout', rough: 'ch07.s3.rough', inputs: () => ({ A: 1.1, A0: State.a('A0'), pi0: State.a('pi0'), lambda: State.a('lambda'), Ac: State.a('Ac') }) },
      { wg: 'payout' },
      { p: 'ch07.s3.p2', byPreset: true },
      { lens: true },
      { formulas: true, num: '4' },
      { studio: 'ch07.studio', module: 'targets' }
    ],
    lens: {
      distribution: { key: 'lens.ch07.distribution', dif: 'lens.ch07.distribution.dif',
        vars() { const at = SO.attainment(), p = SO.payouts(); return { s: fx('shareAtTarget', { k: at.k, n: at.n }), cos: fx('cos', { base: p.base, pay: p.pay, trav: p.travel, R: p.net }), m: `<b>${Fmt.pct(at.mAvg, 1)}</b>` }; } },
      saas: { key: 'lens.ch07.saas', dif: 'lens.ch07.saas.dif',
        vars() { const at = SO.attainment(), br = SO.bridge(); return { s: fx('shareAtTarget', { k: at.k, n: at.n }), nrr: fx('nrr', br.bars[2].inputs), nw: `<b>${Fmt.eurK(br.bars[1].v)}</b>` }; } },
      projects: { key: 'lens.ch07.projects', dif: 'lens.ch07.projects.dif',
        vars() { const at = SO.attainment(), id = SO.identity(); return { s: fx('shareAtTarget', { k: at.k, n: at.n }), nw: fx('dealsWon', { n: id.factors[0].v1 }), a: fx('avgDeal', id.factors[1].inputs1) }; } }
    },
    formulas() {
      const q = SO.quota(), x = q.rows[0], at = SO.attainment(), p = SO.payouts(), r = at.rows.slice().sort((a, b) => b.gm - a.gm)[0];
      const cRep = State.a('repCost') + (p.rows.find(y => y.rep === r.rep) || { pay: 0 }).pay;
      return [
        { id: 'quota', inputs: { alpha: q.alpha, hs: x.hs, ps: x.ps, rho: x.rho, k: q.pool * q.buffer / q.rows.reduce((a, y) => a + y.w, 0) } },
        { id: 'quotaSum', inputs: { Qt: q.pool, b: q.buffer } },
        { id: 'planRev', inputs: { R0: SO.objective({ per: 'l12' }).net, g: SO.planGrowth() } },
        { id: 'attain', inputs: { R: r.act, Q: r.bud } },
        { id: 'shareAtTarget', inputs: { k: at.k, n: at.n } },
        { id: 'corrAttPot', inputs: { c: at.corr, n: at.nCorr } },
        { id: 'payout', inputs: { A: r.A, A0: State.a('A0'), pi0: State.a('pi0'), lambda: State.a('lambda'), Ac: State.a('Ac') } },
        { id: 'cos', inputs: { base: p.base, pay: p.pay, trav: p.travel, R: p.net } },
        { id: 'roiRep', inputs: { GM: r.gm, C: cRep * (p.frac || 1) } },
        { id: 'ramp', inputs: { t: 6, tau: State.a('rampTau') } }
      ];
    }
  };
})();
