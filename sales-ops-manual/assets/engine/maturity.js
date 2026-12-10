/* Sales Ops Manual · maturity model and roadmap (Part II, chapters 13–14). Structure only; texts are in i18n (mat.*, path.*).
   MAT holds the five levels, eleven dimensions, six phases with their targets, the steps and the gates.
   SO.maturity / SO.evidence / SO.roadmap / SO.gates compute everything from a profile (11 levels), the demo data and the
   assumptions in ⚙ (matDemo, phaseMonths, sizeSmall, sizeLarge and the evidence bars). Nothing is typed in. */
(function () {
  'use strict';
  // eleven dimensions: the eight functions of chapter 3, with "systems and data" split in four because analytics lives on data
  const DIMS = [
    { k: 'strategy', code: 'D1', fn: 1, grp: 'design', ch: 6 },
    { k: 'targets', code: 'D2', fn: 2, grp: 'design', ch: 7 },
    { k: 'analytics', code: 'D3', fn: 3, grp: 'design', ch: 5 },
    { k: 'forecast', code: 'D4', fn: 4, grp: 'design', ch: 9 },
    { k: 'pricing', code: 'D5', fn: 5, grp: 'design', ch: 8 },
    { k: 'sources', code: 'D6a', fn: 6, grp: 'data', ch: 16 },
    { k: 'pipelines', code: 'D6b', fn: 6, grp: 'data', ch: 18 },
    { k: 'governance', code: 'D6c', fn: 6, grp: 'data', ch: 19 },
    { k: 'tools', code: 'D6d', fn: 6, grp: 'data', ch: 20 },
    { k: 'process', code: 'D7', fn: 7, grp: 'run', ch: 11 },
    { k: 'enable', code: 'D8', fn: 8, grp: 'run', ch: 3 }
  ];
  const idx = k => DIMS.findIndex(d => d.k === k);
  // the data floor: sources, pipelines and governance carry everything else
  const FLOOR = ['sources', 'pipelines', 'governance'];
  // analytics that must not outgrow the data floor
  const ON_DATA = ['analytics', 'forecast'];
  // six phases; each brings a set of dimensions to a level (the phase's target). Phase 0 always runs.
  const PHASES = [
    { k: 'p0', targets: [] },
    { k: 'p1', targets: [['sources', 2], ['pipelines', 2], ['governance', 2], ['tools', 2], ['process', 2], ['analytics', 2]] },
    { k: 'p2', targets: [['sources', 3], ['pipelines', 3], ['governance', 3], ['tools', 3], ['process', 3], ['analytics', 3], ['forecast', 3], ['enable', 2]] },
    { k: 'p3', targets: [['strategy', 3], ['targets', 3], ['pricing', 3], ['enable', 3]] },
    { k: 'p4', targets: [['strategy', 4], ['targets', 4], ['analytics', 4], ['forecast', 4], ['pricing', 4], ['sources', 4], ['pipelines', 4], ['governance', 4]] },
    { k: 'p5', targets: [['analytics', 5], ['enable', 5], ['tools', 5], ['process', 4]] }
  ];
  // steps: [phase, id, dimension or null (always needed), chapters it leans on]
  const STEPS = [
    ['p0', 'mandate', 'process', [2]], ['p0', 'interviews', 'process', [2, 3]], ['p0', 'inventory', 'sources', [16]], ['p0', 'profile', 'governance', [17]], ['p0', 'baseline', 'analytics', [4]], ['p0', 'assess', null, [13]],
    ['p1', 'glossary', 'governance', [19, 23]], ['p1', 'owners', 'governance', [19]], ['p1', 'sor', 'sources', [16]], ['p1', 'core', 'pipelines', [17]], ['p1', 'firstLoad', 'pipelines', [18]], ['p1', 'tests', 'governance', [17]], ['p1', 'crm', 'tools', [11]], ['p1', 'quickwins', 'analytics', [4, 5]],
    ['p2', 'snapshots', 'pipelines', [17, 9]], ['p2', 'incremental', 'pipelines', [18]], ['p2', 'council', 'governance', [19]], ['p2', 'catalog', 'governance', [19, 23]], ['p2', 'access', 'tools', [19]], ['p2', 'dashboards', 'analytics', [11, 5]], ['p2', 'rhythm', 'process', [11]], ['p2', 'fcst1', 'forecast', [9]], ['p2', 'usage', 'tools', [20]], ['p2', 'sellerLists', 'enable', [5]],
    ['p3', 'segments', 'strategy', [5]], ['p3', 'capacity', 'strategy', [6, 10]], ['p3', 'territories', 'strategy', [6]], ['p3', 'quota', 'targets', [7]], ['p3', 'comp', 'targets', [7]], ['p3', 'corridor', 'pricing', [8]], ['p3', 'annualPlan', 'strategy', [21]], ['p3', 'onboarding', 'enable', [3]],
    ['p4', 'propensity', 'analytics', [5, 22]], ['p4', 'statFcst', 'forecast', [9]], ['p4', 'reverse', 'pipelines', [18]], ['p4', 'experiments', 'analytics', [12]], ['p4', 'elasticity', 'pricing', [8]], ['p4', 'dqSla', 'governance', [19]], ['p4', 'compRoi', 'targets', [7]], ['p4', 'golden', 'sources', [16]],
    ['p5', 'nba', 'enable', [22]], ['p5', 'assistant', 'tools', [22]], ['p5', 'decisionLog', 'process', [20]], ['p5', 'loop', 'analytics', [12, 22]], ['p5', 'reassess', null, [13]]
  ].map(([ph, k, dim, ch]) => ({ ph, k, dim, ch }));
  // gates: measured ones read the demo data, the others are ticked by the reader
  const GATES = [
    { ph: 'p0', k: 'sponsor' },
    { ph: 'p1', k: 'reconcile' }, { ph: 'p1', k: 'dq', m: true },
    { ph: 'p2', k: 'rhythm3' }, { ph: 'p2', k: 'fcMeasured', m: true }, { ph: 'p2', k: 'fresh', m: true },
    { ph: 'p3', k: 'cv', m: true }, { ph: 'p3', k: 'att', m: true }, { ph: 'p3', k: 'leak', m: true },
    { ph: 'p4', k: 'skill', m: true }, { ph: 'p4', k: 'experiment' },
    { ph: 'p5', k: 'reassess' }
  ];
  const MAT = window.MAT = { DIMS, FLOOR, ON_DATA, PHASES, STEPS, GATES, idx, SIZES: ['small', 'mid', 'large'] };

  // ------------------------------------------------------------ profiles
  MAT.demo = () => State.a('matDemo').slice();
  MAT.you = () => { const v = State.LS.get('matYou'); return Array.isArray(v) && v.length === DIMS.length ? v : DIMS.map(() => null); };
  MAT.youComplete = () => MAT.you().every(x => x >= 1 && x <= 5);
  MAT.setYou = v => State.LS.set('matYou', v);
  // which profile the reader looks at: their own once it is complete, else the demo company
  MAT.source = () => { const s = State.LS.get('matSrc'); return s === 'you' && MAT.youComplete() ? 'you' : 'demo'; };
  MAT.setSource = s => State.LS.set('matSrc', s);
  MAT.levels = src => (src || MAT.source()) === 'you' ? MAT.you().slice() : MAT.demo();
  MAT.size = () => { const s = State.LS.get('pathSize'); return MAT.SIZES.indexOf(s) >= 0 ? s : 'mid'; };
  MAT.setSize = s => State.LS.set('pathSize', s);

  const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

  // stage of the whole company: the typical dimension, never more than one level above the weakest part of the data floor
  SO.maturity = function (levels) {
    const L = levels || MAT.levels();
    const med = Math.floor(median(L));
    const floorMin = Math.min(...FLOOR.map(k => L[idx(k)]));
    const stage = Math.min(med, floorMin + 1);
    const sand = ON_DATA.filter(k => L[idx(k)] > floorMin).map(k => ({ k, l: L[idx(k)] }));
    const weakest = DIMS.map((d, i) => ({ k: d.k, l: L[i] })).sort((a, b) => a.l - b.l)[0];
    const byGrp = ['design', 'data', 'run'].map(g => { const ls = DIMS.map((d, i) => d.grp === g ? L[i] : null).filter(x => x != null); return { g, min: Math.min(...ls), max: Math.max(...ls) }; });
    return { L, med, floorMin, stage, sand, weakest, byGrp, atLeast: lv => L.filter(x => x >= lv).length };
  };

  // ------------------------------------------------------------ evidence from the demo data (five dimensions can be measured)
  SO.evidence = function () {
    const key = ['ev', State.a('cvTarget'), State.a('attLo'), State.a('attHi'), State.a('mapeMax'), State.a('leakMax'), State.a('dqMin'), State.a('dqCorrupt'), State.a('dupRate'), State.a('codeMiss'), State.a('freshMin'), State.a('failRate'), State.a('lateRate'), State.a('loadRate'), State.a('runStart'), State.a('slaHour')].join('|');
    const P = D.meta.preset;
    return SO._memo(key, () => {
      const out = [];
      { const T = SO.terrBase(), e = SO.terrEval(T.owner), Om = Array.from(e.Om), mu = Om.reduce((a, x) => a + x, 0) / Om.length, bar = State.a('cvTarget');
        out.push({ dim: 'strategy', k: 'cv', fid: 'cvOmega', inputs: { sd: e.cvO * mu, mu }, v: e.cvO, bar, pass: e.cvO <= bar, unit: 'pct', better: 'lower' }); }
      { const at = SO.attainment(), lo = State.a('attLo'), hi = State.a('attHi');
        out.push({ dim: 'targets', k: 'att', fid: 'shareAtTarget', inputs: { k: at.k, n: at.n }, v: at.share, bar: [lo, hi], pass: at.share >= lo && at.share <= hi, unit: 'pct', better: 'band' }); }
      { const bt = SO.backtest(), bar = State.a('mapeMax');
        out.push({ dim: 'forecast', k: 'mape', fid: 'mape', inputs: { E: bt.ae, A: bt.A }, v: bt.wmape, bar, pass: bt.wmape <= bar, unit: 'pct', better: 'lower' }); }
      { const C = SO.corridors(), net = SO.l12net(), bar = State.a('leakMax'), v = net ? C.leak / net : 0;
        out.push({ dim: 'pricing', k: 'leak', fid: 'share', inputs: { x: C.leak, n: net }, v, bar, pass: v <= bar, unit: 'pct', better: 'lower' }); }
      if (SO.sources) { const s = SO.sources(), bar = State.a('dqMin');
        out.push({ dim: 'sources', k: 'match', fid: 'matchRate', inputs: { e: s.exact, m: s.byName, n: s.crm }, v: s.matchRate, bar, pass: s.matchRate >= bar, unit: 'pct', better: 'higher' }); }
      if (SO.pipeRuns) { const r = SO.pipeRuns(), bar = State.a('freshMin');
        out.push({ dim: 'pipelines', k: 'fresh', fid: 'freshness', inputs: { k: r.onTime, n: r.N }, v: r.fresh, bar, pass: r.fresh >= bar, unit: 'pct', better: 'higher' }); }
      { const q = SO.dq(), bar = State.a('dqMin');
        out.push({ dim: 'governance', k: 'dq', fid: 'dq', inputs: { v: q.valid, F: q.F, N: q.N }, v: q.dq, bar, pass: q.dq >= bar, unit: 'pct', better: 'higher' }); }
      return out.map(x => Object.assign(x, { preset: P }));
    });
  };
  // the evidence says "level 3 or more" when it passes the bar, "below 3" when it does not
  SO.evidenceVerdict = (ev, level) => ev.pass ? (level >= 3 ? 'agree' : 'under') : (level >= 3 ? 'over' : 'agree');
  SO.l12net = () => SO._memo('l12net', () => { let s = 0; for (let m = 24; m <= 35; m++) s += D.cube.total[m]; return s; });

  // ------------------------------------------------------------ roadmap
  SO.sizeFactor = size => size === 'small' ? State.a('sizeSmall') : size === 'large' ? State.a('sizeLarge') : 1;
  SO.roadmap = function (levels, size) {
    const L = levels || MAT.levels(), sz = size || MAT.size(), s = SO.sizeFactor(sz), base = State.a('phaseMonths');
    let t = 0;
    const phases = PHASES.map((ph, i) => {
      const unmet = ph.targets.filter(([k, lv]) => L[idx(k)] < lv);
      const g = ph.targets.length ? unmet.length / ph.targets.length : 1;
      const T = base[i] * s * g;
      const steps = STEPS.filter(x => x.ph === ph.k).map(x => {
        const tg = x.dim ? ph.targets.find(([k]) => k === x.dim) : null;
        const need = !x.dim || !tg || L[idx(x.dim)] < tg[1];
        return Object.assign({ need }, x);
      });
      const r = { k: ph.k, i, targets: ph.targets, unmet, n: ph.targets.length, g, Tbar: base[i], s, T, start: t, end: t + T, steps, done: ph.targets.length > 0 && !unmet.length };
      t += T; return r;
    });
    return { L, size: sz, s, phases, total: t, base };
  };

  // ------------------------------------------------------------ gates
  SO.gates = function () {
    const ev = SO.evidence(), byK = k => ev.find(x => x.k === k);
    const tick = State.LS.get('gates') || {};
    return GATES.map(g => {
      const r = Object.assign({}, g);
      if (!g.m) { r.pass = !!tick[g.k]; return r; }
      if (g.k === 'dq' || g.k === 'cv' || g.k === 'att' || g.k === 'leak' || g.k === 'fresh') { const e = byK(g.k); Object.assign(r, { fid: e.fid, inputs: e.inputs, v: e.v, bar: e.bar, pass: e.pass, unit: e.unit, better: e.better }); }
      if (g.k === 'fcMeasured') { const e = byK('mape'); Object.assign(r, { fid: e.fid, inputs: e.inputs, v: e.v, bar: e.bar, pass: e.pass, unit: 'pct', better: 'lower' }); }
      if (g.k === 'skill') { const k = SO.fcSkill(); Object.assign(r, { fid: 'fcSkill', inputs: { Em: k.wm, En: k.wn }, v: k.skill, bar: 0, pass: k.skill > 0, unit: 'pct', better: 'higher' }); }
      return r;
    });
  };
  SO.setGate = (k, on) => { const g = State.LS.get('gates') || {}; if (on) g[k] = 1; else delete g[k]; State.LS.set('gates', g); };
  // forecast skill against the naive forecast "same month last year" over the last twelve months
  SO.fcSkill = () => SO._memo('fcSkill', () => {
    const bt = SO.backtest(), y = SO.runRate(); let ae = 0, A = 0;
    for (let t = 24; t < 36; t++) { ae += Math.abs(y[t - 12] - y[t]); A += y[t]; }
    const wn = A ? ae / A : 0, wm = bt.wmape;
    return { wm, wn, skill: wn ? 1 - wm / wn : 0 };
  });

  // ------------------------------------------------------------ self-tests for Part II
  const base = SO.selfTest;
  SO.selfTest = function () {
    const r = base.apply(this, arguments), ok = (name, cond, detail) => r.results.push({ name, ok: !!cond, detail });
    const dm = MAT.demo();
    ok('maturity: demo profile has 11 levels between 1 and 5', dm.length === DIMS.length && dm.every(x => x >= 1 && x <= 5), { dm });
    const m = SO.maturity(dm);
    ok('maturity: stage ≤ median and ≤ data floor + 1', m.stage <= m.med && m.stage <= m.floorMin + 1 && m.stage >= 1, { stage: m.stage, med: m.med, floor: m.floorMin });
    const all5 = DIMS.map(() => 5), rm5 = SO.roadmap(all5, 'mid'), rm1 = SO.roadmap(DIMS.map(() => 1), 'mid');
    ok('roadmap: a level-5 company only runs phase 0; a level-1 company runs every phase in full', rm5.phases.slice(1).every(p => p.T === 0) && Math.abs(rm1.total - rm1.base.reduce((a, x) => a + x, 0)) < 1e-9, { t5: rm5.total, t1: rm1.total });
    const rd = SO.roadmap(dm, 'mid'), rs = SO.roadmap(dm, 'small');
    ok('roadmap: phases follow each other and add up; a small company is faster', rd.phases.every((p, i) => i === 0 || Math.abs(p.start - rd.phases[i - 1].end) < 1e-9) && Math.abs(rd.phases[5].end - rd.total) < 1e-9 && rs.total < rd.total, { total: +rd.total.toFixed(2) });
    const ev = SO.evidence();
    ok('evidence: seven measured dimensions with finite values', ev.length === 7 && ev.every(x => isFinite(x.v)), ev.map(x => x.k + ':' + (+x.v.toFixed(3))));
    r.ok = r.results.every(x => x.ok);
    return r;
  };
})();
