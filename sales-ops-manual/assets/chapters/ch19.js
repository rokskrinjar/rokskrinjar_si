/* Sales Ops Manual · chapter 19 · Data governance and quality (Part II). Structure only; all text is in i18n (ch19.*, dops.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const lensVars = () => { const sc = SO.dqScore(), d = SO.dqDims().filter(x => x.v != null).sort((a, b) => a.v - b.v)[0]; return { q: fx('dqScore', { s: sc.sum, n: sc.n }, Fmt.pct(sc.score, 1)), w: I18N.t('dops.q.' + d.k), v: fx(d.fid, d.inputs, Fmt.pct(d.v, 1)) }; };
  App.chapters[19] = {
    n: 19, slug: '19-data-governance', read: 10, module: 'data',
    uses: ['dqMin', 'dqCorrupt', 'dupRate', 'codeMiss', 'freshMin'],
    notes: ['ch19.note1', 'ch19.note2'],
    blocks: [
      { sec: 's1', num: '19.1', h: 'ch19.s1.h' },
      { p: 'ch19.s1.p1' },
      { ul: ['ch19.r1', 'ch19.r2', 'ch19.r3', 'ch19.r4'] },
      { wg: 'dgRaci' },
      { sec: 's2', num: '19.2', h: 'ch19.s2.h' },
      { p: 'ch19.s2.p1' },
      { ul: ['ch19.a1', 'ch19.a2', 'ch19.a3', 'ch19.a4'] },
      { sec: 's3', num: '19.3', h: 'ch19.s3.h' },
      { p: 'ch19.s3.p1' },
      { wg: 'catalog' },
      { sec: 's4', num: '19.4', h: 'ch19.s4.h' },
      { p: 'ch19.s4.p1' },
      { ul: ['ch19.ch1', 'ch19.ch2', 'ch19.ch3', 'ch19.ch4', 'ch19.ch5'] },
      { sec: 's5', num: '19.5', h: 'ch19.s5.h' },
      { p: 'ch19.s5.p1' },
      { formula: 'dqScore', rough: 'ch19.s5.rough', inputs: () => { const sc = SO.dqScore(); return { s: sc.sum, n: sc.n }; } },
      { wg: 'dqScore' },
      { sec: 's6', num: '19.6', h: 'ch19.s6.h' },
      { p: 'ch19.s6.p1' },
      { ul: ['ch19.p1', 'ch19.p2', 'ch19.p3', 'ch19.p4'] },
      { sec: 's7', num: '19.7', h: 'ch19.s7.h' },
      { p: 'ch19.s7.p1' },
      { p: 'ch19.s7.p2', say: true },
      { lens: true },
      { formulas: true, num: '8' },
      { studio: 'ch19.studio', module: 'data' }
    ],
    lens: {
      distribution: { key: 'lens.ch19.distribution', dif: 'lens.ch19.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch19.saas', dif: 'lens.ch19.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch19.projects', dif: 'lens.ch19.projects.dif', vars: lensVars }
    },
    formulas() {
      const sc = SO.dqScore();
      return [{ id: 'dqScore', inputs: { s: sc.sum, n: sc.n } }].concat(SO.dqDims().filter(x => x.v != null).map(x => ({ id: x.fid, inputs: x.inputs })));
    }
  };
})();
