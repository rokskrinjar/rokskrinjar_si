/* Sales Ops Manual · engine for the last chapters of Part II: 15 (the first 90 days), 20 (from reports to decisions),
   21 (levers in the right order) and 22 (advanced), plus the "Building it" box in every chapter of Part I.
   Everything is derived from the demo data D, the existing engine (SO.*, MAT) and the assumptions in ⚙; the report
   inventory is simulated with the fixed hash of dataops.js, so every reader sees the same result. Texts are in i18n (b.*). */
(function () {
  'use strict';
  const P = () => D.meta.preset;
  const memo = (k, fn) => SO._memo(k, fn);
  const hsh = DOPS.hsh;
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const SALT = { distribution: 101, saas: 211, projects: 307 };

  // ------------------------------------------------------------ chapters of Part I → where they are built (for the box)
  // Steps of the roadmap that lean on chapter n, grouped by phase; the dimension whose home is chapter n with its demo level.
  MAT.buildFor = function (n) {
    const L = MAT.demo(), steps = MAT.STEPS.filter(s => s.ch.indexOf(n) >= 0);
    const dims = MAT.DIMS.map((d, i) => ({ d, l: L[i] })).filter(x => x.d.ch === n);
    const phases = MAT.PHASES.map((p, i) => ({ k: p.k, i, steps: steps.filter(s => s.ph === p.k) })).filter(p => p.steps.length);
    // the level each dimension of this chapter reaches in each phase (from the phase targets)
    const targets = dims.map(x => ({ k: x.d.k, code: x.d.code, l: x.l, path: MAT.PHASES.map((p, i) => { const tg = p.targets.find(([k]) => k === x.d.k); return tg ? { i, k: p.k, lv: tg[1] } : null; }).filter(Boolean) }));
    return { n, phases, dims: targets, first: phases.length ? phases[0] : null };
  };

  // ------------------------------------------------------------ report inventory (chapters 15 and 20)
  // N reports and spreadsheets; a share is made by hand. Views in the last quarter follow a power law over a random rank:
  // the most used report is opened weekly by everyone in sales, the tail by nobody. Revenue reports use one of three definitions.
  const TOPICS = ['revenue', 'customers', 'pipeline', 'prices', 'targets', 'activity', 'forecast', 'margin'];
  const REV_TOPICS = ['revenue', 'targets', 'forecast', 'margin'];
  const OWNERS = ['dir', 'ops', 'fin', 'mkt', 'reg'];
  const DEFS = ['net', 'gross', 'seller'];
  SO.reports = function () {
    const N = Math.max(5, Math.round(State.a('rptN'))), man = State.a('rptManual'), hbar = State.a('rptHours'), z = State.a('rptZipf');
    return memo(['rpt', N, man, hbar, z].join('|'), () => {
      const s = SALT[P()], users = D.reps.filter(r => r.left === null && r.hired <= 35).length + D.regions.length + 2, weeks = 13;
      const top = users * weeks;
      // a random order of ranks: report i gets rank ord[i]
      const ord = Array.from({ length: N }, (_, i) => i).sort((a, b) => hsh(a + 1, s) - hsh(b + 1, s));
      const rank = new Array(N); ord.forEach((i, r) => { rank[i] = r + 1; });
      const rows = [];
      for (let i = 0; i < N; i++) {
        const r1 = hsh(i + 1, s + 1), r2 = hsh(i + 1, s + 2), r3 = hsh(i + 1, s + 3), r4 = hsh(i + 1, s + 4), r5 = hsh(i + 1, s + 5);
        const kind = r1 < man ? 'manual' : r1 < man + (1 - man) * .55 ? 'auto' : 'dash';
        const topic = TOPICS[Math.floor(r2 * TOPICS.length)];
        const owner = OWNERS[Math.floor(r3 * OWNERS.length)];
        const views = Math.round(top * Math.pow(rank[i], -z) * (.4 + 1.2 * r4));
        const hours = kind === 'manual' ? hbar * (.4 + 1.2 * r5) : 0;
        const def = REV_TOPICS.indexOf(topic) >= 0 ? DEFS[Math.floor(hsh(i + 1, s + 6) * DEFS.length)] : null;
        rows.push({ i, id: 'R' + String(i + 1).padStart(2, '0'), kind, topic, owner, views, hours, def, rank: rank[i] });
      }
      // portfolio decision: retire what nobody opens, automate what is made by hand, merge the small ones into the main report of the topic
      const topOf = {}; rows.forEach(r => { if (!topOf[r.topic] || r.views > topOf[r.topic].views) topOf[r.topic] = r; });
      // a small report is one with less than a tenth of the views of the main report of its topic
      rows.forEach(r => { r.act = r.views === 0 ? 'retire' : r.kind === 'manual' ? 'automate' : (topOf[r.topic] !== r && r.views < topOf[r.topic].views / 10) ? 'merge' : 'keep'; r.into = r.act === 'merge' ? topOf[r.topic].id : null; });
      const cnt = k => rows.filter(r => r.act === k).length;
      const manual = rows.filter(r => r.kind === 'manual');
      const defsUsed = DEFS.filter(d => rows.some(r => r.def === d));
      return { rows: rows.sort((a, b) => b.views - a.views), N, users, top, unused: cnt('retire'), automate: cnt('automate'), merge: cnt('merge'), keep: cnt('keep'),
        unusedShare: cnt('retire') / N, nManual: manual.length, hours: sum(manual, r => r.hours), hbar: manual.length ? sum(manual, r => r.hours) / manual.length : 0,
        after: N - cnt('retire') - cnt('merge'), defsUsed, nRev: rows.filter(r => r.def).length };
    });
  };
  // three definitions of "revenue this year" that reports in the inventory actually use
  SO.revDefs = function () {
    return memo('revDefs', () => {
      const [a, b] = SO.per('ytd'), L = D.lines; let net = 0, gross = 0, seller = 0;
      for (let m = a; m <= b; m++) { net += D.cube.total[m]; gross += D.cube.totalList[m]; }
      for (let i = D.monthStart[a]; i < D.monthStart[b + 1]; i++) if (L.rep[i] !== 255) seller += L.net[i];
      const v = { net, gross, seller }, xs = DEFS.map(k => ({ k, v: v[k] })), hi = xs.reduce((p, x) => x.v > p.v ? x : p), lo = xs.reduce((p, x) => x.v < p.v ? x : p);
      return { defs: xs, hi, lo, spread: lo.v ? hi.v / lo.v - 1 : 0, a, b };
    });
  };

  // ------------------------------------------------------------ quick wins (chapter 15): this week's list, all of it, by type
  SO.quickWins = function () {
    return memo('qw|' + State.a('kappa') + '|' + State.a('uRisk'), () => {
      const td = SO.todo(), types = Object.keys(td.counts);
      const rows = types.map(k => ({ k, n: td.counts[k], money: td.sums[k] || 0 })).sort((a, b) => b.money - a.money);
      return { rows, n: sum(rows, r => r.n), money: sum(rows, r => r.money) };
    });
  };

  // ------------------------------------------------------------ the analytics ladder (chapter 20): one live example per rung
  SO.ladder = function () {
    return memo('ladder', () => {
      const [a1, b1] = SO.per('ytd'), [a0, b0] = SO.per('pytd'); let x1 = 0, x0 = 0;
      for (let m = a1; m <= b1; m++) x1 += D.cube.total[m]; for (let m = a0; m <= b0; m++) x0 += D.cube.total[m];
      const br = SO.bridge(), drv = br.bars.filter(b => !b.tot).reduce((p, b) => !p || Math.abs(b.v) > Math.abs(p.v) ? b : p, null);
      const fc = SO.forecast(), next = fc.rows.filter(r => r.fc != null), fr = next[0];
      const td = SO.todo(), top = td.items[0] || null;
      return { desc: { x1, x0, g: x0 ? x1 / x0 - 1 : 0 }, diag: { kind: br.kind, bar: drv }, pred: { sum: fc.sumFc, n: next.length, first: fr, band: fc.band }, presc: { item: top, n: sum(Object.values(td.counts)) } };
    });
  };

  // ------------------------------------------------------------ six levers in order (chapter 21)
  // each lever: the measure that must pass before you pull it (its prerequisite) and the measure it moves (its result)
  const LEVERS = [
    { k: 'segments', ch: 5, need: ['dq'], res: null },
    { k: 'coverage', ch: 6, need: ['match'], res: 'cv' },
    { k: 'targets', ch: 7, need: ['cv'], res: 'att' },
    { k: 'comp', ch: 7, need: ['att'], res: null },
    { k: 'pricing', ch: 8, need: ['dq'], res: 'leak' },
    { k: 'forecast', ch: 9, need: ['fresh', 'mape'], res: 'skill' }
  ];
  SO.levers = function () {
    const ev = SO.evidence(), g = SO.gates(), by = k => k === 'skill' ? g.find(x => x.k === 'skill') : ev.find(x => x.k === k);
    let blocked = false;
    return LEVERS.map((l, i) => {
      // for the forecast, "mape" is a prerequisite only in the sense that it is measured at all
      const need = l.need.map(k => { const e = by(k); return Object.assign({}, e, { k, pass: k === 'mape' ? isFinite(e.v) : e.pass }); });
      const ready = need.every(x => x.pass), res = l.res ? Object.assign({ k: l.res }, by(l.res)) : null;
      // after the first lever that is not ready, every later one waits its turn, ready or not
      const r = { k: l.k, i, ch: l.ch, need, ready, res, wait: blocked };
      if (!ready) blocked = true;
      return r;
    });
  };
  // shadow run of a territory change: today's map against a rebalanced one (same rules as the Studio and chapter 6)
  SO.shadowTerr = function () {
    return memo('shadowTerr|' + State.a('keepShare') + '|' + State.a('tau'), () => {
      const T = SO.terrBase(), own = SO.terrSaved() || T.owner, e0 = SO.terrEval(own), bal = SO.terrBalance(own, 40), e1 = SO.terrEval(bal.owner);
      const mu = a => { const v = Array.from(a); return v.length ? sum(v) / v.length : 0; };
      return { e0, e1, steps: bal.steps, mu0: mu(e0.Om), mu1: mu(e1.Om), nReps: T.reps.length };
    });
  };

  // ------------------------------------------------------------ advanced (chapter 22)
  // three models with the same card: what they predict, how good they are on data they did not see, what they feed
  SO.models = function () {
    return memo('models|' + State.a('aucMin') + '|' + State.a('liftMin'), () => {
      const au = SO.auc(), lf = SO.lift(), w = SO.wallet();
      const top = w.rows.slice().sort((a, b) => b.gap - a.gap)[0] || null;
      return [
        { k: 'churn', fid: 'auc', inputs: { a: au.auc, n: au.n }, v: au.auc, unit: 'dec', n: au.n, pos: au.pos, ok: au.auc >= State.a('aucMin') },
        { k: 'next', fid: 'lift', inputs: { pBA: lf.pBA, pB: lf.pB }, v: lf.lift, unit: 'x', n: lf.N, missing: lf.missing, ok: lf.lift >= State.a('liftMin') },
        { k: 'space', fid: 'gap', inputs: top ? { W: w.W, R: w.R } : { W: 0, R: 0 }, v: w.gap, unit: 'eurK', n: w.rows.length, ok: null }
      ];
    });
  };
  // the next best action for one seller: this week's list, filtered to the customers they own
  SO.nba = function () {
    return memo('nba|' + State.a('kappa') + '|' + State.a('uRisk'), () => {
      const td = SO.todo(), all = td.all || td.items, own = x => x.rep != null ? x.rep : x.cust != null ? SO.ownerOf(D.customers[x.cust]) : null;
      const by = new Map(); all.forEach(x => { const r = own(x); if (r == null || !D.reps[r]) return; if (!by.has(r)) by.set(r, []); by.get(r).push(x); });
      let rep = null, best = -1; by.forEach((xs, r) => { const m = sum(xs, x => x.money); if (xs.length >= 2 && m > best) { best = m; rep = r; } });
      const items = rep == null ? [] : by.get(rep).slice().sort((a, b) => b.money - a.money).slice(0, 5);
      return { rep, items, money: sum(items, x => x.money), nReps: by.size };
    });
  };
  // monitoring a model: the forecast's error month by month on months it did not see, against the bar in ⚙
  SO.monitor = function () {
    return memo('monitor|' + State.a('mapeMax'), () => {
      const bt = SO.backtest(), bar = State.a('mapeMax');
      const rows = bt.rows.map(r => ({ t: r.t, f: r.f, a: r.a, e: r.a ? Math.abs(r.f - r.a) / r.a : 0 })).map(r => Object.assign(r, { over: r.e > bar }));
      // drift: the last three months against the first nine
      const e3 = rows.slice(-3), e9 = rows.slice(0, -3), w = xs => { const A = sum(xs, r => r.a); return A ? sum(xs, r => Math.abs(r.f - r.a)) / A : 0; };
      return { rows, bar, nOver: rows.filter(r => r.over).length, wm: bt.wmape, ae: bt.ae, A: bt.A, recent: w(e3), before: w(e9), drift: w(e3) > w(e9) * 1.5 && w(e3) > bar };
    });
  };

  // ------------------------------------------------------------ self-tests
  const base = SO.selfTest;
  SO.selfTest = function () {
    const r = base.apply(this, arguments), ok = (name, cond, detail) => r.results.push({ name, ok: !!cond, detail });
    const R = SO.reports();
    ok('reports: inventory adds up (retire + automate + merge + keep = N)', R.unused + R.automate + R.merge + R.keep === R.N && R.after <= R.N && R.hours >= 0, { N: R.N, after: R.after });
    const d = SO.revDefs();
    ok('reports: three revenue definitions, gross ≥ net ≥ seller-attributed', d.defs.length === 3 && d.defs[1].v >= d.defs[0].v - 1e-6 && d.defs[0].v >= d.defs[2].v - 1e-6, d.defs.map(x => x.k + ':' + Math.round(x.v)));
    const q = SO.quickWins();
    ok('quick wins: counts and money are finite and add up', isFinite(q.money) && q.n === q.rows.reduce((s, x) => s + x.n, 0), { n: q.n });
    const lv = SO.levers();
    ok('levers: six levers; a lever waits only after an earlier one is not ready', lv.length === 6 && lv.every((x, i) => !x.wait || lv.slice(0, i).some(y => !y.ready)), lv.map(x => x.k + ':' + (x.ready ? 1 : 0)));
    const mo = SO.monitor();
    ok('monitor: twelve months of out-of-sample error', mo.rows.length === 12 && mo.rows.every(x => isFinite(x.e)), { n: mo.rows.length });
    r.ok = r.results.every(x => x.ok);
    return r;
  };
})();
