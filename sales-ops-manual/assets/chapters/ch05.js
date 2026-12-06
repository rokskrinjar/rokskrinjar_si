/* Sales Ops Manual · chapter 5 · Know your customers. Structure only; all text is in i18n (ch05.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  App.chapters[5] = {
    n: 5, slug: '05-customers', read: 12, module: 'customers',
    get uses() { return State.preset === 'saas' ? ['uRisk', 'delta'] : ['kappa', 'delta']; },
    notes: ['ch05.note1', 'ch05.note2'],
    blocks: [
      { sec: 's1', num: '5.1', h: 'ch05.s1.h' },
      { p: 'ch05.s1.p1' },
      { dg: 'pyramid' },
      { wg: 'lorenz' },
      { p: 'ch05.s1.p2', say: true },
      { sec: 's2', num: '5.2', h: 'ch05.s2.h' },
      { p: 'ch05.s2.p1' },
      { formula: 'sow', rough: 'ch05.s2.rough', inputs: () => { const w = SO.wallet(); return { R: w.R, W: w.W }; } },
      { p: 'ch05.s2.p2', byPreset: true },
      { dg: 'glasses' },
      { wg: 'wallet' },
      { sec: 's3', num: '5.3', h: 'ch05.s3.h' },
      { p: 'ch05.s3.p1', byPreset: true },
      { formula: () => State.preset === 'saas' ? 'usageRisk' : 'atRisk', rough: () => State.preset === 'saas' ? 'ch05.s3.roughS' : 'ch05.s3.rough', inputs: () => { const r = SO.atRisk(); const x = r.rows[0]; return State.preset === 'saas' ? { u: x ? x.u : 0, th: State.a('uRisk') } : { s: x ? x.s : 0, g: x ? x.g : 1, kappa: State.a('kappa') }; } },
      { wg: 'atRisk' },
      { p: 'ch05.s3.p2', say: true },
      { sec: 's4', num: '5.4', h: 'ch05.s4.h' },
      { p: 'ch05.s4.p1' },
      { wg: 'cohorts' },
      { formula: 'clvInf', rough: 'ch05.s4.rough', inputs: () => { const r = SO.retention(); return { GM: r.gm, delta: State.a('delta'), r: r.r }; } },
      { wg: 'clv' },
      { p: 'ch05.s4.p2' },
      { lens: true },
      { formulas: true, num: '6' },
      { studio: 'ch05.studio', module: 'customers' }
    ],
    lens: {
      distribution: { eq: '\\hat W_i = \\beta_{seg} \\cdot X_i', key: 'lens.ch05.distribution', dif: 'lens.ch05.distribution.dif',
        vars() { const w = SO.wallet(), r = SO.atRisk(), a = SO.abc(); return { sow: fx('sow', { R: w.R, W: w.W }), gap: fx('gap', { W: w.W, R: w.R }), n: `<b>${Fmt.int(r.n)}</b>`, k: Fmt.num(r.kappa, 1), g: fx('gini', { A: (1 - a.G) / 2, n: a.N }, Fmt.num(a.G, 2)) }; } },
      saas: { eq: '\\text{risk}_i = \\mathbb{1}[\\bar u_i < \\theta_u]', key: 'lens.ch05.saas', dif: 'lens.ch05.saas.dif',
        vars() { const w = SO.wallet(), r = SO.atRisk(), re = SO.retention(); return { sow: fx('sow', { R: w.R, W: w.W }), n: `<b>${Fmt.int(r.n)}</b>`, v: `<b>${Fmt.eurK(r.value)}</b>`, r: fx('retention', { k: re.kept, n: re.N0 }), clv: fx('clvInf', { GM: re.gm, delta: State.a('delta'), r: re.r }) }; } },
      projects: { eq: 'CLV = \\frac{GM_{svc}}{1+\\delta-r} + p_{repeat} \\cdot \\bar A', key: 'lens.ch05.projects', dif: 'lens.ch05.projects.dif',
        vars() { const w = SO.wallet(), r = SO.atRisk(), re = SO.retention(); return { sow: fx('sow', { R: w.R, W: w.W }), n: `<b>${Fmt.int(r.n)}</b>`, k: Fmt.num(r.kappa, 1), r: fx('retention', { k: re.kept, n: re.N0 }), units: Fmt.int(D.base.length) }; } }
    },
    formulas() {
      const a = SO.abc(), w = SO.wallet(), r = SO.atRisk(), re = SO.retention(), g = SO.glasses()[0], x = r.rows[0];
      const list = [
        { id: 'gini', inputs: { A: (1 - a.G) / 2, n: a.N } }, { id: 'abc', inputs: { k: a.n[0], n: a.N } },
        { id: 'wallet', inputs: { beta: g.beta, X: g.X } }, { id: 'sow', inputs: { R: w.R, W: w.W } }, { id: 'gap', inputs: { W: w.W, R: w.R } }
      ];
      if (State.preset === 'saas') list.push({ id: 'usageRisk', inputs: { u: x ? x.u : 0, th: State.a('uRisk') } });
      else if (x) list.push({ id: 'atRisk', inputs: { s: x.s, g: x.g, kappa: r.kappa } }, { id: 'pAlive', inputs: { s: x.s, g: x.g } });
      const f = SO.rfm(); if (f.applicable) { const c = f.rows[0]; list.push({ id: 'rfm', inputs: { R: c.rq, F: c.fq, M: c.mq } }); }
      list.push({ id: 'retention', inputs: { k: re.kept, n: re.N0 } }, { id: 'clv', inputs: { GM: re.gm, r: re.r, delta: State.a('delta'), T: 10 } }, { id: 'clvInf', inputs: { GM: re.gm, delta: State.a('delta'), r: re.r } });
      return list;
    }
  };
})();
