/* Sales Ops Manual · chapter 11 · KPIs, rhythm and tools. Structure only; all text is in i18n (ch11.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  App.chapters[11] = {
    n: 11, slug: '11-kpis-rhythm-tools', read: 10, module: 'kpis',
    get uses() { return ['dqCorrupt', State.preset === 'saas' ? 'uRisk' : 'kappa']; },
    notes: ['ch11.note1', 'ch11.note2'],
    blocks: [
      { sec: 's1', num: '11.1', h: 'ch11.s1.h' },
      { p: 'ch11.s1.p1' },
      { dg: 'windscreen' },
      { p: 'ch11.s1.p2', say: true },
      { p: 'ch11.s1.p3' },
      { wg: 'kpiLevels' },
      { p: 'ch11.s1.p4' },
      { formula: 'dq', rough: 'ch11.s1.rough', inputs: () => { const q = SO.dq(); return { v: q.valid, F: q.F, N: q.N }; } },
      { wg: 'dataQuality' },
      { sec: 's2', num: '11.2', h: 'ch11.s2.h' },
      { p: 'ch11.s2.p1' },
      { wg: 'rhythm' },
      { p: 'ch11.s2.p2' },
      { sec: 's3', num: '11.3', h: 'ch11.s3.h' },
      { p: 'ch11.s3.p1' },
      { dg: 'toolHouse' },
      { p: 'ch11.s3.p2', say: true },
      { lens: true },
      { formulas: true, num: '4' },
      { studio: 'ch11.studio', module: 'kpis' }
    ],
    lens: {
      distribution: { key: 'lens.ch11.distribution', dif: 'lens.ch11.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch11.saas', dif: 'lens.ch11.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch11.projects', dif: 'lens.ch11.projects.dif', vars: lensVars }
    },
    formulas() {
      const q = SO.dq(), sv = SO.saveRate(), ws = SO.windscreen(), G = k => ws.lag.find(x => x.k === k), L = k => ws.lead.find(x => x.k === k), bt = SO.backtest(), at = SO.fnKpis().find(x => x.n === 6);
      const list = [
        { id: 'dq', inputs: { v: q.valid, F: q.F, N: q.N } },
        { id: 'share', inputs: L('gapVisits').inputs },
        { id: 'saveRate', inputs: { s: sv.saved, n: sv.atRisk } },
        { id: 'gmPct', inputs: G('margin').inputs },
        { id: 'shareAtTarget', inputs: G('atTarget').inputs },
        { id: 'priceReal', inputs: G('realisation').inputs },
        { id: 'mape', inputs: { E: bt.ae, A: bt.A } }
      ];
      if (at) list.push({ id: 'attrib', inputs: at.inputs });
      return list;
    }
  };
  function lensVars() {
    const ws = SO.windscreen(), L = k => ws.lead.find(x => x.k === k), q = SO.dq(), sv = SO.saveRate(), d = L('digital'), p = L('programme');
    return { dig: fx('share', d.inputs, Fmt.pct(d.v, 0)), prog: `<b>${Fmt.int(p.v)}</b>`, sv: fx('saveRate', { s: sv.saved, n: sv.atRisk }, Fmt.pct(sv.rate, 0)), n: Fmt.int(sv.atRisk), dq: fx('dq', { v: q.valid, F: q.F, N: q.N }, Fmt.pct(q.dq, 1)) };
  }
})();
