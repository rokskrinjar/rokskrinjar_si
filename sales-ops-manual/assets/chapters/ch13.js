/* Sales Ops Manual · chapter 13 · The maturity model (Part II). Structure only; all text is in i18n (ch13.*, mat.*),
   the model in engine/maturity.js. */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const stage = () => { const m = SO.maturity(MAT.demo()); return { m, s: fx('matStage', { med: m.med, f: m.floorMin }, String(m.stage)) }; };
  const agreeCount = () => { const L = MAT.demo(), ev = SO.evidence(); return { a: ev.filter(e => SO.evidenceVerdict(e, L[MAT.idx(e.dim)]) === 'agree').length, n: ev.length }; };
  const ev = k => SO.evidence().find(x => x.k === k);
  const evNum = k => { const e = ev(k); return fx(e.fid, e.inputs, Fmt.pct(e.v, 1)); };
  const lensVars = () => { const st = stage(); return { s: st.s, w: I18N.t('mat.dim.' + st.m.weakest.k), leak: evNum('leak'), dq: evNum('dq'), mape: evNum('mape') }; };
  App.chapters[13] = {
    n: 13, slug: '13-maturity-model', read: 9, module: 'path',
    uses: ['matDemo', 'cvTarget', 'attLo', 'attHi', 'mapeMax', 'leakMax', 'dqMin', 'dqCorrupt'],
    notes: ['ch13.note1', 'ch13.note2'],
    blocks: [
      { sec: 's1', num: '13.1', h: 'ch13.s1.h' },
      { p: 'ch13.s1.p1' },
      { wg: 'matLevels' },
      { p: 'ch13.s1.p2', say: true },
      { sec: 's2', num: '13.2', h: 'ch13.s2.h' },
      { p: 'ch13.s2.p1' },
      { wg: 'matMatrix' },
      { sec: 's3', num: '13.3', h: 'ch13.s3.h' },
      { p: 'ch13.s3.p1' },
      { formula: 'matStage', rough: 'ch13.s3.rough', inputs: () => { const m = SO.maturity(MAT.demo()); return { med: m.med, f: m.floorMin }; } },
      { wg: 'matProfile' },
      { p: 'ch13.s3.p2', say: true, needsData: true, vars: () => Object.assign({ s: stage().s }, agreeCount()) },
      { sec: 's4', num: '13.4', h: 'ch13.s4.h' },
      { p: 'ch13.s4.p1' },
      { ul: ['ch13.rule1', 'ch13.rule2', 'ch13.rule3', 'ch13.rule4'] },
      { sec: 's5', num: '13.5', h: 'ch13.s5.h' },
      { p: 'ch13.s5.p1' },
      { lens: true },
      { formulas: true, num: '6' },
      { studio: 'ch13.studio', module: 'path' }
    ],
    lens: {
      distribution: { key: 'lens.ch13.distribution', dif: 'lens.ch13.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch13.saas', dif: 'lens.ch13.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch13.projects', dif: 'lens.ch13.projects.dif', vars: lensVars }
    },
    formulas() {
      const m = SO.maturity(MAT.demo()), E = SO.evidence(), by = k => E.find(x => x.k === k);
      return [{ id: 'matStage', inputs: { med: m.med, f: m.floorMin } }].concat(['cv', 'att', 'mape', 'leak', 'match', 'fresh', 'dq'].map(k => ({ id: by(k).fid, inputs: by(k).inputs })));
    }
  };
})();
