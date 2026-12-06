/* Sales Ops Manual · chapter 12 · Ideas from other industries. Structure only; all text is in i18n (ch12.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const firstExp = () => { const ex = SO.naturalExperiments(); return ex.length ? SO.experiment(ex[0].k) : { applicable: false }; };
  App.chapters[12] = {
    n: 12, slug: '12-ideas-other-industries', read: 11, module: 'lab',
    get uses() { return ['delta', State.preset === 'saas' ? 'uRisk' : 'kappa'].concat(State.preset === 'saas' ? [] : ['u', 'tau']); },
    notes: ['ch12.note1', 'ch12.note2'],
    blocks: [
      { sec: 's1', num: '12.1', h: 'ch12.s1.h' },
      { p: 'ch12.s1.p1', byPreset: true },
      { wg: 'ideaCards' },
      { p: 'ch12.s1.p2', say: true },
      { sec: 's2', num: '12.2', h: 'ch12.s2.h' },
      { p: 'ch12.s2.p1' },
      { dg: 'expSchema' },
      { formula: 'tau', rough: 'ch12.s2.rough', inputs: () => { const r = firstExp(); return r.applicable ? { e: r.effect, n: r.n } : { e: 0, n: 0 }; } },
      { p: 'ch12.s2.p2', say: true },
      { p: 'ch12.s2.p3', byPreset: true },
      { wg: 'experiment' },
      { p: 'ch12.s2.p4' },
      { lens: true },
      { formulas: true, num: '3' },
      { studio: 'ch12.studio', module: 'lab' }
    ],
    lens: {
      distribution: { key: 'lens.ch12.distribution', dif: 'lens.ch12.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch12.saas', dif: 'lens.ch12.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch12.projects', dif: 'lens.ch12.projects.dif', vars: lensVars }
    },
    formulas() {
      const seen = new Set(), list = [];
      SO.ideas().forEach(x => { if (seen.has(x.fid)) return; seen.add(x.fid); list.push({ id: x.fid, inputs: x.inputs }); });
      const km = SO.km(); list.push({ id: 'hazard', inputs: { d: km.d12, r: km.r12 } });
      const r = firstExp(); if (r.applicable) list.push({ id: 'tau', inputs: { e: r.effect, n: r.n } });
      return list;
    }
  };
  function lensVars() {
    const I = k => SO.ideas().find(x => x.k === k), sb = I('subs'), sv = I('survival'), r = firstExp();
    return { nrr: fx('nrrGen', sb.inputs, Fmt.pct(sb.v, 0)), s12: fx('km', sv.inputs, Fmt.pct(sv.v, 0)), g: `<b>${Fmt.pct(sv.extra.good[12], 0)}</b>`, o: `<b>${Fmt.pct(sv.extra.other[12], 0)}</b>`,
      e: r.applicable ? fx('tau', { e: r.effect, n: r.n }, Fmt.delta(r.effect)) : '–', lo: r.applicable ? Fmt.delta(r.lo) : '–', hi: r.applicable ? Fmt.delta(r.hi) : '–' };
  }
})();
