/* Sales Ops Manual · chapter 18 · Data pipelines (Part II). Structure only; all text is in i18n (ch18.*, dops.*),
   the simulated nightly runs in engine/dataops.js. */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const lt = (r, v) => fx('loadTime', { r, v }, Fmt.num(r / v, r / v < 10 ? 1 : 0) + ' min');
  const lensVars = () => { const R = SO.pipeRuns(); return { f: fx('freshness', { k: R.onTime, n: R.N }, Fmt.pct(R.fresh, 1)), x: `<b>${R.failed}</b>`, l: `<b>${R.late}</b>`, open: `<b>${Fmt.int(R.open)}</b>` }; };
  App.chapters[18] = {
    n: 18, slug: '18-data-pipelines', read: 10, module: 'data',
    uses: ['loadRate', 'runStart', 'slaHour', 'failRate', 'lateRate', 'freshMin'],
    notes: ['ch18.note1', 'ch18.note2'],
    blocks: [
      { sec: 's1', num: '18.1', h: 'ch18.s1.h' },
      { p: 'ch18.s1.p1' },
      { wg: 'pipeLayers' },
      { p: 'ch18.s1.p2' },
      { sec: 's2', num: '18.2', h: 'ch18.s2.h' },
      { p: 'ch18.s2.p1' },
      { formula: 'loadTime', rough: 'ch18.s2.rough', inputs: () => { const R = SO.pipeRuns(); return { r: R.fullRows, v: R.rate }; } },
      { p: 'ch18.s2.p2', needsData: true, vars: () => { const R = SO.pipeRuns(); return { fr: `<b>${Fmt.int(R.fullRows)}</b>`, ft: lt(R.fullRows, R.rate), ir: `<b>${Fmt.int(R.incRows)}</b>`, it: lt(R.incRows, R.rate) }; } },
      { sec: 's3', num: '18.3', h: 'ch18.s3.h' },
      { p: 'ch18.s3.p1', needsData: true, vars: () => ({ open: `<b>${Fmt.int(SO.pipeRuns().open)}</b>` }) },
      { p: 'ch18.s3.p2' },
      { sec: 's4', num: '18.4', h: 'ch18.s4.h' },
      { p: 'ch18.s4.p1' },
      { formula: 'freshness', rough: 'ch18.s4.rough', inputs: () => { const R = SO.pipeRuns(); return { k: R.onTime, n: R.N }; } },
      { wg: 'pipeRuns' },
      { p: 'ch18.s4.p2', say: true },
      { sec: 's5', num: '18.5', h: 'ch18.s5.h' },
      { p: 'ch18.s5.p1' },
      { wg: 'lineage' },
      { sec: 's6', num: '18.6', h: 'ch18.s6.h' },
      { p: 'ch18.s6.p1' },
      { ul: ['ch18.c1', 'ch18.c2', 'ch18.c3', 'ch18.c4', 'ch18.c5'] },
      { lens: true },
      { formulas: true, num: '7' },
      { studio: 'ch18.studio', module: 'data' }
    ],
    lens: {
      distribution: { key: 'lens.ch18.distribution', dif: 'lens.ch18.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch18.saas', dif: 'lens.ch18.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch18.projects', dif: 'lens.ch18.projects.dif', vars: lensVars }
    },
    formulas() {
      const R = SO.pipeRuns();
      return [{ id: 'loadTime', inputs: { r: R.fullRows, v: R.rate } }, { id: 'loadTime', inputs: { r: R.incRows, v: R.rate } }, { id: 'freshness', inputs: { k: R.onTime, n: R.N } }];
    }
  };
})();
