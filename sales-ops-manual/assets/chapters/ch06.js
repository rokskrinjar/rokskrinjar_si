/* Sales Ops Manual · chapter 6 · Coverage and capacity. Structure only; all text is in i18n (ch06.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const cvIn = (arr) => { const v = Array.from(arr), mu = v.reduce((a, b) => a + b, 0) / v.length; return { sd: Math.sqrt(v.reduce((a, b) => a + (b - mu) * (b - mu), 0) / v.length), mu }; };
  App.chapters[6] = {
    n: 6, slug: '06-coverage-capacity', read: 14, module: 'coverage',
    get uses() { return ['h', 'u', 'tau', 'roadFactor', 'repCost', 'cTravel', 'rampTau', 'cvTarget', 'keepShare'].concat(State.preset === 'distribution' ? [] : ['bResp']); },
    notes: ['ch06.note1', 'ch06.note2'],
    blocks: [
      { sec: 's1', num: '6.1', h: 'ch06.s1.h' },
      { p: 'ch06.s1.p1' },
      { dg: 'repYear' },
      { p: 'ch06.s1.p2', say: true },
      { sec: 's2', num: '6.2', h: 'ch06.s2.h' },
      { formula: 'nreps', rough: 'ch06.s2.rough', inputs: () => { const c = SO.capacity(); return { Hr: c.Hreq, h: State.a('h'), u: State.a('u') }; } },
      { p: 'ch06.s2.p1' },
      { wg: 'capacity' },
      { p: 'ch06.s2.p2' },
      { wg: 'ramp' },
      { p: 'ch06.s2.p3', say: true },
      { sec: 's3', num: '6.3', h: 'ch06.s3.h' },
      { p: 'ch06.s3.p1' },
      { dg: 'watering' },
      { formula: 'vStar', rough: 'ch06.s3.rough', inputs: () => { const vp = SO.visitPlan(), r = vp.rows.slice().sort((a, b) => b.a - a.a)[Math.floor(vp.rows.length / 4)] || vp.rows[0]; return { a: r.a, b: vp.b, m: r.m, c: r.cost }; } },
      { wg: 'response' },
      { p: 'ch06.s3.p2', byPreset: true },
      { sec: 's4', num: '6.4', h: 'ch06.s4.h' },
      { p: 'ch06.s4.p1' },
      { formula: 'cvOmega', rough: 'ch06.s4.rough', inputs: () => { const T = SO.terrBase(), e = SO.terrEval(T.owner); return cvIn(e.Om); } },
      { wg: 'territories' },
      { p: 'ch06.s4.p2', say: true },
      { lens: true },
      { formulas: true, num: '6' },
      { studio: 'ch06.studio', module: 'coverage' }
    ],
    lens: {
      distribution: { eq: 'v^*_i = \\frac{1}{b}\\ln\\frac{a_i b m}{c}', key: 'lens.ch06.distribution', dif: 'lens.ch06.distribution.dif',
        vars() { const vp = SO.visitPlan(), rs = SO.response(); return { b: fx('response', { b: rs.b, v: 12 }, Fmt.num(rs.b, 2)), over: `<b>${Fmt.int(vp.over)}</b>`, dig: `<b>${Fmt.int(vp.digital)}</b>`, n: Fmt.int(vp.rows.length), br: Fmt.int((D.branches || []).length) }; } },
      saas: { eq: '\\theta_i = 0', key: 'lens.ch06.saas', dif: 'lens.ch06.saas.dif',
        vars() { const c = SO.capacity(); return { need: fx('nreps', { Hr: c.Hreq, h: State.a('h'), u: State.a('u') }), head: Fmt.int(c.head), role: I18N.t('role.' + SO.mainRole() + '.pl') }; } },
      projects: { eq: '\\theta_i \\approx 0.8\\,(1+\\text{terrain}_i)', key: 'lens.ch06.projects', dif: 'lens.ch06.projects.dif',
        vars() { const c = SO.capacity(), vp = SO.visitPlan(); return { th: `<b>${Fmt.num(c.by[0].theta, 1)} h</b>`, under: `<b>${Fmt.int(vp.under)}</b>`, n: Fmt.int(vp.rows.length) }; } }
    },
    formulas() {
      const c = SO.capacity(), rp = SO.ramp(), tau = State.a('rampTau'), vp = SO.visitPlan(), rs = SO.response(), T = SO.terrBase(), e = SO.terrEval(T.owner), r = vp.rows.slice().sort((a, b) => b.a - a.a)[Math.floor(vp.rows.length / 4)] || vp.rows[0];
      const list = [
        { id: 'hReq', inputs: { V: c.by.reduce((a, b) => a + b.n * b.vPlan, 0), tau: c.tau, theta: c.by[1].theta } },
        { id: 'hAvail', inputs: { n: c.head, h: State.a('h'), u: State.a('u') } },
        { id: 'nreps', inputs: { Hr: c.Hreq, h: State.a('h'), u: State.a('u') } },
        { id: 'ramp', inputs: { t: 6, tau } }, { id: 'rampLoss', inputs: { T: 12, tau } }, { id: 'neff', inputs: { n: c.head, lost: c.head - c.neff } }
      ];
      if (rp.n) list.push({ id: 'rampTime', inputs: { med: rp.med, n: rp.n } });
      if (r) list.push({ id: 'cVisit', inputs: { rc: State.a('repCost'), h: State.a('h'), u: State.a('u'), tau: State.a('tau'), theta: r.th, ct: State.a('cTravel') } }, { id: 'response', inputs: { b: rs.b, v: r.v } }, { id: 'vStar', inputs: { a: r.a, b: vp.b, m: r.m, c: r.cost } }, { id: 'contribV', inputs: { m: r.m, R: r.a * (1 - Math.exp(-vp.b * r.vs)), c: r.cost, v: r.vs } });
      list.push({ id: 'omegaR', inputs: { W: e.Om[0] } }, { id: 'hR', inputs: { H: e.H[0] } }, { id: 'cvOmega', inputs: cvIn(e.Om) }, { id: 'cvH', inputs: cvIn(e.H) }, { id: 'disrupt', inputs: { k: e.moved, n: e.total } });
      return list;
    }
  };
})();
