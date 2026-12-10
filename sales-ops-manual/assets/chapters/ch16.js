/* Sales Ops Manual · chapter 16 · Data sources and master data (Part II). Structure only; all text is in i18n (ch16.*, dops.*),
   the matching and the owner history in engine/dataops.js. */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const lensVars = () => { const s = SO.sources(); return { d: fx('dupShare', { d: s.dups, n: s.crm }, Fmt.pct(s.dupShare, 1)), q: `<b>${Fmt.int(s.review)}</b>`, m: fx('matchRate', { e: s.exact, m: s.byName, n: s.crm }, Fmt.pct(s.matchRate, 1)) }; };
  App.chapters[16] = {
    n: 16, slug: '16-data-sources', read: 9, module: 'data',
    uses: ['dupRate', 'codeMiss', 'dqMin'],
    notes: ['ch16.note1', 'ch16.note2'],
    blocks: [
      { sec: 's1', num: '16.1', h: 'ch16.s1.h' },
      { p: 'ch16.s1.p1' },
      { wg: 'sorMap' },
      { p: 'ch16.s1.p2', say: true },
      { sec: 's2', num: '16.2', h: 'ch16.s2.h' },
      { p: 'ch16.s2.p1' },
      { formula: 'matchRate', rough: 'ch16.s2.rough', inputs: () => { const s = SO.sources(); return { e: s.exact, m: s.byName, n: s.crm }; } },
      { wg: 'matchFunnel' },
      { p: 'ch16.s2.p2' },
      { sec: 's3', num: '16.3', h: 'ch16.s3.h' },
      { p: 'ch16.s3.p1' },
      { ul: ['ch16.h1', 'ch16.h2', 'ch16.h3'] },
      { sec: 's4', num: '16.4', h: 'ch16.s4.h' },
      { p: 'ch16.s4.p1' },
      { formula: 'histShare', rough: 'ch16.s4.rough', inputs: () => { const o = SO.ownerHist(); return { x: o.moved, R: o.all }; } },
      { p: 'ch16.s4.p2', needsData: true, vars: () => { const o = SO.ownerHist(); return { c: `<b>${Fmt.int(o.changed)}</b>`, s: fx('histShare', { x: o.moved, R: o.all }, Fmt.pct(o.share, 1)), m: fx('histShare', { x: o.moved, R: o.all }, Fmt.eurK(o.moved)) }; } },
      { sec: 's5', num: '16.5', h: 'ch16.s5.h' },
      { ul: ['ch16.rule1', 'ch16.rule2', 'ch16.rule3', 'ch16.rule4', 'ch16.rule5', 'ch16.rule6'] },
      { lens: true },
      { formulas: true, num: '6' },
      { studio: 'ch16.studio', module: 'data' }
    ],
    lens: {
      distribution: { key: 'lens.ch16.distribution', dif: 'lens.ch16.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch16.saas', dif: 'lens.ch16.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch16.projects', dif: 'lens.ch16.projects.dif', vars: lensVars }
    },
    formulas() {
      const s = SO.sources(), o = SO.ownerHist();
      return [{ id: 'matchRate', inputs: { e: s.exact, m: s.byName, n: s.crm } }, { id: 'dupShare', inputs: { d: s.dups, n: s.crm } }, { id: 'histShare', inputs: { x: o.moved, R: o.all } }];
    }
  };
})();
