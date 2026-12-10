/* Sales Ops Manual · chapter 20 · From reports to decisions (Part II). Structure only; all text is in i18n (ch20.*, b.*),
   the ladder, the definitions of revenue and the report portfolio in engine/build.js. */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const unused = () => { const R = SO.reports(); return fx('rptUnused', { x: R.unused, n: R.N }, Fmt.pct(R.unusedShare, 1)); };
  const spread = () => { const V = SO.revDefs(); return fx('defSpread', { hi: V.hi.v, lo: V.lo.v }, Fmt.pct(V.spread, 1)); };
  const lensVars = () => { const R = SO.reports(); return { u: unused(), s: spread(), n: `<b>${Fmt.int(R.N)}</b>`, k: `<b>${Fmt.int(R.after)}</b>`, l: `<b>${MAT.demo()[MAT.idx('analytics')]}</b>` }; };
  App.chapters[20] = {
    n: 20, slug: '20-reports-to-decisions', read: 9, module: 'data',
    get uses() { return ['rptN', 'rptManual', 'rptZipf', 'mapeMax', State.preset === 'saas' ? 'uRisk' : 'kappa', 'matDemo']; },
    notes: ['ch20.note1', 'ch20.note2'],
    blocks: [
      { sec: 's1', num: '20.1', h: 'ch20.s1.h' },
      { p: 'ch20.s1.p1' },
      { wg: 'ladder' },
      { p: 'ch20.s1.p2', say: true },
      { sec: 's2', num: '20.2', h: 'ch20.s2.h' },
      { p: 'ch20.s2.p1' },
      { formula: 'defSpread', rough: 'ch20.s2.rough', inputs: () => { const V = SO.revDefs(); return { hi: V.hi.v, lo: V.lo.v }; } },
      { wg: 'revDefs' },
      { p: 'ch20.s2.p2' },
      { ul: ['ch20.sem1', 'ch20.sem2', 'ch20.sem3', 'ch20.sem4'] },
      { sec: 's3', num: '20.3', h: 'ch20.s3.h' },
      { p: 'ch20.s3.p1' },
      { formula: 'rptUnused', rough: 'ch20.s3.rough', inputs: () => { const R = SO.reports(); return { x: R.unused, n: R.N }; } },
      { wg: 'rptPortfolio' },
      { p: 'ch20.s3.p2', needsData: true, vars: () => { const R = SO.reports(); return { u: unused(), n: `<b>${Fmt.int(R.N)}</b>`, k: `<b>${Fmt.int(R.after)}</b>` }; } },
      { ul: ['ch20.pf1', 'ch20.pf2', 'ch20.pf3', 'ch20.pf4'] },
      { sec: 's4', num: '20.4', h: 'ch20.s4.h' },
      { p: 'ch20.s4.p1' },
      { wg: 'decisionLog' },
      { p: 'ch20.s4.p2', say: true },
      { sec: 's5', num: '20.5', h: 'ch20.s5.h' },
      { p: 'ch20.s5.p1' },
      { ul: ['ch20.ss1', 'ch20.ss2', 'ch20.ss3', 'ch20.ss4', 'ch20.ss5'] },
      { lens: true },
      { formulas: true, num: '6' },
      { app: 'ch20.app', page: 'overview' },
      { studio: 'ch20.studio', module: 'data/catalog' }
    ],
    lens: {
      distribution: { key: 'lens.ch20.distribution', dif: 'lens.ch20.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch20.saas', dif: 'lens.ch20.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch20.projects', dif: 'lens.ch20.projects.dif', vars: lensVars }
    },
    formulas() {
      const R = SO.reports(), V = SO.revDefs(), Ld = SO.ladder(), bt = SO.backtest();
      return [{ id: 'defSpread', inputs: { hi: V.hi.v, lo: V.lo.v } }, { id: 'rptUnused', inputs: { x: R.unused, n: R.N } }, { id: 'manualHours', inputs: { n: R.nManual, h: R.hbar } },
        { id: 'growth', inputs: { x1: Ld.desc.x1, x0: Ld.desc.x0 } }, { id: 'mape', inputs: { E: bt.ae, A: bt.A } }];
    }
  };
})();
