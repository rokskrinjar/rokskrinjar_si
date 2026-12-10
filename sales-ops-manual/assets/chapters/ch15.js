/* Sales Ops Manual · chapter 15 · The first 90 days (Part II). Structure only; all text is in i18n (ch15.*, b.*),
   the inventory, baseline and quick wins in engine/build.js. */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const hrs = () => { const R = SO.reports(); return fx('manualHours', { n: R.nManual, h: R.hbar }, Fmt.num(R.hours, 0) + ' h'); };
  const stake = () => { const Q = SO.quickWins(); return fx('stake', { n: Q.n, m: Q.n ? Q.money / Q.n : 0 }, Fmt.eurK(Q.money)); };
  const lensVars = () => { const R = SO.reports(), E = SO.evidence(), Q = SO.quickWins(), top = Q.rows[0]; return { h: hrs(), s: stake(), k: `<b>${E.filter(e => e.pass).length}</b>`, n: E.length, top: top ? I18N.t('todo.t.' + top.k) : '–', m: `<b>${Fmt.int(R.nManual)}</b>` }; };
  App.chapters[15] = {
    n: 15, slug: '15-first-90-days', read: 9, module: 'path',
    get uses() { return ['phaseMonths', 'rptN', 'rptManual', 'rptHours', State.preset === 'saas' ? 'uRisk' : 'kappa', 'cvTarget', 'attLo', 'attHi', 'mapeMax', 'leakMax', 'dqMin', 'freshMin']; },
    notes: ['ch15.note1', 'ch15.note2'],
    blocks: [
      { sec: 's1', num: '15.1', h: 'ch15.s1.h' },
      { p: 'ch15.s1.p1' },
      { ul: ['ch15.c1', 'ch15.c2', 'ch15.c3', 'ch15.c4', 'ch15.c5'] },
      { p: 'ch15.s1.p2', say: true },
      { sec: 's2', num: '15.2', h: 'ch15.s2.h' },
      { p: 'ch15.s2.p1' },
      { wg: 'd90Plan' },
      { sec: 's3', num: '15.3', h: 'ch15.s3.h' },
      { p: 'ch15.s3.p1' },
      { ul: ['ch15.q1', 'ch15.q2', 'ch15.q3', 'ch15.q4', 'ch15.q5', 'ch15.q6'] },
      { p: 'ch15.s3.p2' },
      { sec: 's4', num: '15.4', h: 'ch15.s4.h' },
      { p: 'ch15.s4.p1' },
      { formula: 'manualHours', rough: 'ch15.s4.rough', inputs: () => { const R = SO.reports(); return { n: R.nManual, h: R.hbar }; } },
      { wg: 'rptInventory' },
      { p: 'ch15.s4.p2' },
      { sec: 's5', num: '15.5', h: 'ch15.s5.h' },
      { p: 'ch15.s5.p1' },
      { wg: 'baseline' },
      { p: 'ch15.s5.p2', say: true },
      { sec: 's6', num: '15.6', h: 'ch15.s6.h' },
      { p: 'ch15.s6.p1' },
      { ul: ['ch15.w1', 'ch15.w2', 'ch15.w3'] },
      { formula: 'stake', rough: 'ch15.s6.rough', inputs: () => { const Q = SO.quickWins(); return { n: Q.n, m: Q.n ? Q.money / Q.n : 0 }; } },
      { wg: 'quickWins' },
      { p: 'ch15.s6.p2', needsData: true, vars: () => ({ s: stake() }) },
      { sec: 's7', num: '15.7', h: 'ch15.s7.h' },
      { p: 'ch15.s7.p1' },
      { ul: ['ch15.t1', 'ch15.t2', 'ch15.t3'] },
      { sec: 's8', num: '15.8', h: 'ch15.s8.h' },
      { ul: ['ch15.mis1', 'ch15.mis2', 'ch15.mis3', 'ch15.mis4'] },
      { lens: true },
      { formulas: true, num: '9' },
      { studio: 'ch15.studio', module: 'path' }
    ],
    lens: {
      distribution: { key: 'lens.ch15.distribution', dif: 'lens.ch15.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch15.saas', dif: 'lens.ch15.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch15.projects', dif: 'lens.ch15.projects.dif', vars: lensVars }
    },
    formulas() {
      const R = SO.reports(), Q = SO.quickWins(), E = SO.evidence();
      return [{ id: 'manualHours', inputs: { n: R.nManual, h: R.hbar } }, { id: 'stake', inputs: { n: Q.n, m: Q.n ? Q.money / Q.n : 0 } }].concat(E.map(e => ({ id: e.fid, inputs: e.inputs })));
    }
  };
})();
