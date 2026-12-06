/* Sales Ops Manual · chapter 9 · Forecasting. Structure only; all text is in i18n (ch09.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  App.chapters[9] = {
    n: 9, slug: '09-forecasting', read: 11, module: 'forecast',
    uses: [],
    notes: ['ch09.note1', 'ch09.note2'],
    blocks: [
      { sec: 's1', num: '9.1', h: 'ch09.s1.h' },
      { p: 'ch09.s1.p1' },
      { dg: 'twoEngines' },
      { formula: 'fcst', rough: 'ch09.s1.rough', inputs: () => { const fc = SO.forecast(), r = fc.rows[12]; return { a: fc.fit.a, b: fc.fit.b, S: r.S, Dt: r.wdF, pipe: r.e2, t: 36 }; } },
      { wg: 'forecast' },
      { p: 'ch09.s1.p2', say: true },
      { sec: 's2', num: '9.2', h: 'ch09.s2.h' },
      { p: 'ch09.s2.p1' },
      { formula: 'bias', rough: 'ch09.s2.rough', inputs: () => { const b = SO.backtest(); return { e: b.e, A: b.A }; } },
      { wg: 'backtest' },
      { dg: 'dartboard' },
      { p: 'ch09.s2.p2', say: true },
      { sec: 's3', num: '9.3', h: 'ch09.s3.h' },
      { p: 'ch09.s3.p1' },
      { formula: 'pipeCov', rough: 'ch09.s3.rough', inputs: () => { const p = SO.pipeline(); return { P: p.pv, G: p.G, w: p.w }; } },
      { wg: 'pipeline' },
      { p: 'ch09.s3.p2' },
      { lens: true },
      { formulas: true, num: '4' },
      { studio: 'ch09.studio', module: 'forecast' }
    ],
    lens: {
      distribution: { key: 'lens.ch09.distribution', dif: 'lens.ch09.distribution.dif',
        vars() { const fc = SO.forecast(), b = SO.backtest(); return { e1: `<b>${Fmt.pct(fc.shareE1, 0)}</b>`, m: fx('mape', { E: b.ae, A: b.A }), s: fx('season', { S: Math.min(...fc.fit.S) }, Fmt.num(Math.min(...fc.fit.S), 2)) }; } },
      saas: { key: 'lens.ch09.saas', dif: 'lens.ch09.saas.dif',
        vars() { const fc = SO.forecast(), p = SO.pipeline(), b = SO.backtest(); return { m: fx('mape', { E: b.ae, A: b.A }), cov: fx('pipeCov', { P: p.pv, G: p.G, w: p.w }), w: fx('winRate', { W: p.wonN, Lo: p.closedN - p.wonN }), e1: `<b>${Fmt.pct(fc.shareE1, 0)}</b>` }; } },
      projects: { key: 'lens.ch09.projects', dif: 'lens.ch09.projects.dif',
        vars() { const p = SO.pipeline(); return { n: Fmt.int(p.open), cov: fx('pipeCov', { P: p.pv, G: p.G, w: p.w }), vel: fx('velocity', { N: p.open, w: p.w, A: p.Aw, T: Math.round(p.cyc) }, Fmt.eur(p.vel)), cyc: `<b>${Fmt.int(p.cyc)}</b>` }; } }
    },
    formulas() {
      const fc = SO.forecast(), r = fc.rows[12], b = SO.backtest(), p = SO.pipeline(), cal = SO.calendar(), avg = cal.slice(0, 36).reduce((a, x) => a + x.wd, 0) / 36, mg = SO.mgrAccuracy()[0];
      return [
        { id: 'fcst', inputs: { a: fc.fit.a, b: fc.fit.b, S: r.S, Dt: r.wdF, pipe: r.e2, t: 36 } },
        { id: 'season', inputs: { S: r.S } }, { id: 'workdays', inputs: { wd: cal[36].wd, avg } },
        { id: 'mape', inputs: { E: b.ae, A: b.A } }, { id: 'bias', inputs: { e: b.e, A: b.A } }, { id: 'bias', inputs: { e: mg.e, A: mg.A } },
        { id: 'pipeCov', inputs: { P: p.pv, G: p.G, w: p.w } }, { id: 'velocity', inputs: { N: p.open, w: p.w, A: p.Aw, T: Math.round(p.cyc) } },
        { id: 'winRate', inputs: { W: p.wonN, Lo: p.closedN - p.wonN } }
      ].filter((x, i, a) => a.findIndex(y => y.id === x.id) === i);
    }
  };
})();
