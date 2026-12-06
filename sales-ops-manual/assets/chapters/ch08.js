/* Sales Ops Manual · chapter 8 · Pricing and margin. Structure only; all text is in i18n (ch08.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const gmRate = () => { let r = 0, g = 0; for (let m = 24; m <= 35; m++) { r += D.cube.total[m]; g += D.cube.totalGM[m]; } return g / r; };
  App.chapters[8] = {
    n: 8, slug: '08-pricing-margin', read: 10, module: 'pricing',
    get uses() { return State.preset === 'distribution' ? ['cDelivery', 'delta', 'elasticity'] : ['hiddenPct', 'elasticity']; },
    notes: ['ch08.note1', 'ch08.note2'],
    blocks: [
      { sec: 's1', num: '8.1', h: 'ch08.s1.h' },
      { p: 'ch08.s1.p1', byPreset: true },
      { dg: 'leakyPipe' },
      { formula: 'leak', rough: 'ch08.s1.rough', inputs: () => { const w = SO.waterfall(); return { pk: w.pocket, pl: w.list }; } },
      { wg: 'waterfall' },
      { p: 'ch08.s1.p2', say: true },
      { sec: 's2', num: '8.2', h: 'ch08.s2.h' },
      { formula: 'breakEven', rough: 'ch08.s2.rough', inputs: () => ({ d: .05, m: gmRate() }) },
      { p: 'ch08.s2.p1' },
      { wg: 'seesaw' },
      { p: 'ch08.s2.p2', say: true },
      { sec: 's3', num: '8.3', h: 'ch08.s3.h' },
      { p: 'ch08.s3.p1' },
      { formula: 'leakMoney', rough: 'ch08.s3.rough', inputs: () => { const C = SO.corridors(); return { L: C.leak, n: C.flagged }; } },
      { dg: 'corridor' },
      { wg: 'corridors' },
      { p: 'ch08.s3.p2', say: true },
      { lens: true },
      { formulas: true, num: '4' },
      { studio: 'ch08.studio', module: 'pricing' }
    ],
    lens: {
      distribution: { key: 'lens.ch08.distribution', dif: 'lens.ch08.distribution.dif',
        vars() { const w = SO.waterfall(), C = SO.corridors(); return { leak: fx('leak', { pk: w.pocket, pl: w.list }), real: fx('priceReal', { R: w.net, Lp: w.list }), money: fx('leakMoney', { L: C.leak, n: C.flagged }) }; } },
      saas: { key: 'lens.ch08.saas', dif: 'lens.ch08.saas.dif',
        vars() { const w = SO.waterfall(), C = SO.corridors(); return { real: fx('priceReal', { R: w.net, Lp: w.list }), money: fx('leakMoney', { L: C.leak, n: C.flagged }), be: fx('breakEven', { d: .1, m: gmRate() }) }; } },
      projects: { key: 'lens.ch08.projects', dif: 'lens.ch08.projects.dif',
        vars() { const w = SO.waterfall(), won = D.opps.filter(o => o.status === 'won' && o.closed >= 24), d = won.reduce((a, o) => a + o.discount, 0) / Math.max(1, won.length); return { real: fx('priceReal', { R: w.net, Lp: w.list }), d: `<b>${Fmt.pct(d, 1)}</b>`, be: fx('breakEven', { d, m: gmRate() }) }; } }
    },
    formulas() {
      const w = SO.waterfall(), C = SO.corridors(), m = gmRate(), g = C.groups[0];
      return [
        { id: 'leak', inputs: { pk: w.pocket, pl: w.list } }, { id: 'priceReal', inputs: { R: w.net, Lp: w.list } },
        { id: 'breakEven', inputs: { d: .05, m } }, { id: 'priceRise', inputs: { p: .01, m } },
        { id: 'corridorFlag', inputs: { p: g.q10 - .01, q: g.q10 } }, { id: 'leakMoney', inputs: { L: C.leak, n: C.flagged } }
      ];
    }
  };
})();
