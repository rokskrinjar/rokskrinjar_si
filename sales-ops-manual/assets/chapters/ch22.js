/* Sales Ops Manual · chapter 22 · Advanced: predictions, suggestions, experiments (Part II). Structure only; all text is in i18n
   (ch22.*, b.*); models, next best action and monitoring in engine/build.js, experiments in SO.experiment (chapter 12). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const firstExp = () => { const ex = SO.naturalExperiments(); return ex.length ? SO.experiment(ex[0].k) : { applicable: false }; };
  const lensVars = () => { const M = SO.models(), mo = SO.monitor(), c = M[0], l = M[1]; return { a: fx(c.fid, c.inputs, Fmt.dec(c.v, 2)), x: fx(l.fid, l.inputs, Fmt.x(l.v)), w: fx('mape', { E: mo.ae, A: mo.A }, Fmt.pct(mo.wm, 1)), k: `<b>${mo.nOver}</b>` }; };
  App.chapters[22] = {
    n: 22, slug: '22-advanced', read: 10, module: 'lab',
    get uses() { return [State.preset === 'saas' ? 'uRisk' : 'kappa', 'aucMin', 'liftMin', 'mapeMax', 'delta']; },
    notes: ['ch22.note1', 'ch22.note2'],
    blocks: [
      { sec: 's1', num: '22.1', h: 'ch22.s1.h' },
      { p: 'ch22.s1.p1' },
      { formula: 'auc', rough: 'ch22.s1.rough', inputs: () => { const a = SO.auc(); return { a: a.auc, n: a.n }; } },
      { wg: 'modelCards' },
      { p: 'ch22.s1.p2' },
      { sec: 's2', num: '22.2', h: 'ch22.s2.h' },
      { p: 'ch22.s2.p1' },
      { wg: 'nba' },
      { ul: ['ch22.nb1', 'ch22.nb2', 'ch22.nb3', 'ch22.nb4'] },
      { sec: 's3', num: '22.3', h: 'ch22.s3.h' },
      { p: 'ch22.s3.p1' },
      { formula: 'tau', rough: 'ch22.s3.rough', inputs: () => { const r = firstExp(); return r.applicable ? { e: r.effect, n: r.n } : { e: 0, n: 0 }; } },
      { wg: 'experiment' },
      { p: 'ch22.s3.p2', say: true },
      { sec: 's4', num: '22.4', h: 'ch22.s4.h' },
      { p: 'ch22.s4.p1' },
      { ul: ['ch22.ai1', 'ch22.ai2', 'ch22.ai3', 'ch22.ai4', 'ch22.ai5', 'ch22.ai6'] },
      { sec: 's5', num: '22.5', h: 'ch22.s5.h' },
      { p: 'ch22.s5.p1' },
      { wg: 'modelMonitor' },
      { ul: ['ch22.mo1', 'ch22.mo2', 'ch22.mo3'] },
      { lens: true },
      { formulas: true, num: '6' },
      { studio: 'ch22.studio', module: 'lab/experiments' }
    ],
    lens: {
      distribution: { key: 'lens.ch22.distribution', dif: 'lens.ch22.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch22.saas', dif: 'lens.ch22.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch22.projects', dif: 'lens.ch22.projects.dif', vars: lensVars }
    },
    formulas() {
      const M = SO.models(), mo = SO.monitor(), r = firstExp();
      return M.map(m => ({ id: m.fid, inputs: m.inputs })).concat([{ id: 'mape', inputs: { E: mo.ae, A: mo.A } }]).concat(r.applicable ? [{ id: 'tau', inputs: { e: r.effect, n: r.n } }] : []);
    }
  };
})();
