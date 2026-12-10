/* Sales Ops Manual · chapter 14 · The roadmap (Part II). Structure only; all text is in i18n (ch14.*, path.*),
   phases, steps and gates in engine/maturity.js. The chapter always shows the demo company at mid size; the Studio uses the reader's profile. */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const road = () => SO.roadmap(MAT.demo(), 'mid');
  const totalNum = R => fx('roadTotal', Object.fromEntries(R.phases.map((p, i) => ['t' + i, p.T])), Fmt.num(R.total, 1) + ' ' + I18N.t('ui.unit.months'));
  const lensVars = () => { const R = road(), f = R.phases.find(p => p.i > 0 && p.T > 0) || R.phases[0]; return { T: totalNum(R), first: I18N.t('path.' + f.k + '.name'), n: f.steps.filter(x => x.need).length }; };
  App.chapters[14] = {
    n: 14, slug: '14-roadmap', read: 10, module: 'path',
    uses: ['phaseMonths', 'sizeSmall', 'sizeLarge', 'matDemo', 'dqMin', 'mapeMax', 'cvTarget', 'attLo', 'attHi', 'leakMax'],
    notes: ['ch14.note1', 'ch14.note2'],
    blocks: [
      { sec: 's1', num: '14.1', h: 'ch14.s1.h' },
      { p: 'ch14.s1.p1' },
      { formula: 'phaseDur', rough: 'ch14.s1.rough', inputs: () => { const p = road().phases[2]; return { Tb: p.Tbar, s: p.s, no: p.unmet.length, n: p.n }; } },
      { wg: 'pathGantt' },
      { p: 'ch14.s1.p2', needsData: true, vars: () => ({ T: totalNum(road()) }) },
      { sec: 's2', num: '14.2', h: 'ch14.s2.h' },
      { p: 'ch14.s2.p1' },
      { wg: 'pathSteps' },
      { sec: 's3', num: '14.3', h: 'ch14.s3.h' },
      { p: 'ch14.s3.p1' },
      { formula: 'fcSkill', rough: 'ch14.s3.rough', inputs: () => { const k = SO.fcSkill(); return { Em: k.wm, En: k.wn }; } },
      { wg: 'pathGates' },
      { p: 'ch14.s3.p2', say: true, needsData: true, vars: () => { const g = SO.gates().filter(x => x.m); return { p: g.filter(x => x.pass).length, n: g.length }; } },
      { sec: 's4', num: '14.4', h: 'ch14.s4.h' },
      { p: 'ch14.s4.p1' },
      { ul: ['ch14.crit1', 'ch14.crit2', 'ch14.crit3'] },
      { sec: 's5', num: '14.5', h: 'ch14.s5.h' },
      { p: 'ch14.s5.p1', byPreset: true },
      { p: 'ch14.s5.p2' },
      { sec: 's6', num: '14.6', h: 'ch14.s6.h' },
      { ul: ['ch14.mis1', 'ch14.mis2', 'ch14.mis3', 'ch14.mis4'] },
      { lens: true },
      { formulas: true, num: '7' },
      { studio: 'ch14.studio', module: 'path' }
    ],
    lens: {
      distribution: { key: 'lens.ch14.distribution', dif: 'lens.ch14.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch14.saas', dif: 'lens.ch14.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch14.projects', dif: 'lens.ch14.projects.dif', vars: lensVars }
    },
    formulas() {
      const R = road(), p = R.phases.find(x => x.i > 0 && x.T > 0) || R.phases[0], k = SO.fcSkill(), q = SO.evidence().find(x => x.k === 'dq');
      return [{ id: 'phaseDur', inputs: { Tb: p.Tbar, s: p.s, no: p.unmet.length, n: p.n } }, { id: 'roadTotal', inputs: Object.fromEntries(R.phases.map((x, i) => ['t' + i, x.T])) },
        { id: 'fcSkill', inputs: { Em: k.wm, En: k.wn } }, { id: 'dq', inputs: q.inputs }];
    }
  };
})();
