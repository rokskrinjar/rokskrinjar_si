/* Sales Ops Manual · derived model SO. Every number is computed from D (demo data) or State assumptions; nothing typed in.
   Functions handle all three presets; where a concept does not apply they return {applicable:false, why:i18nKey}. */
(function () {
  'use strict';
  const SO = window.SO = {};
  const M = 36;
  const P = () => D.meta.preset;
  const per = k => Array.isArray(k) ? k : D.meta.periods[k];
  const sum = (a, f) => { let s = 0; for (let i = 0; i < a.length; i++) s += f ? f(a[i], i) : a[i]; return s; };
  const sumM = (arr, a, b, idx, stride) => { let s = 0; for (let m = a; m <= b; m++) s += arr[(idx || 0) * (stride || 0) + m]; return s; };
  SO.per = per;
  SO.label = k => Fmt.range(per(k)[0], per(k)[1]);
  const cache = new Map();
  SO.clear = () => cache.clear();
  const memo = (key, fn) => { const k = P() + '|' + key; if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
  SO._memo = memo;

  // ---------------------------------------------------------------- Ch 4 · revenue identity
  // Distribution: R = N·f·L̄·v̄ (period totals). SaaS: ARR = N·s̄·p̄ (month-end snapshot). Projects: R = N_won·Ā + R_service.
  function periodTotals(a, b) {
    const L = D.lines, i0 = D.monthStart[a], i1 = D.monthStart[b + 1];
    const seen = new Uint8Array(D.customers.length);
    let net = 0, lines = 0, orders = 0, N = 0;
    for (let i = i0; i < i1; i++) { net += L.net[i]; lines++; if (L.first[i]) orders++; const c = L.cust[i]; if (!seen[c]) { seen[c] = 1; N++; } }
    return { net, lines, orders, N };
  }
  function arrSnapshot(m) {
    const L = D.lines, i0 = D.monthStart[m], i1 = D.monthStart[m + 1];
    const seen = new Uint8Array(D.customers.length);
    let mrr = 0, seats = 0, N = 0;
    for (let i = i0; i < i1; i++) { mrr += L.net[i]; if (L.first[i]) seats += L.qty[i]; const c = L.cust[i]; if (!seen[c]) { seen[c] = 1; N++; } }
    return { arr: mrr * 12, seats, N };
  }
  function projTotals(a, b) {
    const won = D.opps.filter(o => o.status === 'won' && o.closed >= a && o.closed <= b);
    let svc = 0; for (let m = a; m <= b; m++) svc += D.cube.kindMonth[2 * M + m] + D.cube.kindMonth[3 * M + m];
    const val = sum(won, o => o.value);
    return { Nw: won.length, A: won.length ? val / won.length : 0, book: val, svc };
  }
  SO.identity = function ({ per: pk = 'ytd', cmp = 'pytd' } = {}) {
    return memo('id|' + pk + '|' + cmp, () => {
      const [a1, b1] = per(pk), [a0, b0] = per(cmp);
      if (P() === 'saas') {
        const s1 = arrSnapshot(b1), s0 = arrSnapshot(b0);
        const f = [
          { k: 'N', fid: 'activeN', sym: 'N', v0: s0.N, v1: s1.N, unit: 'int', inputs1: { n: s1.N }, inputs0: { n: s0.N } },
          { k: 's', fid: 'seatsPer', sym: '\\bar s', v0: s0.seats / s0.N, v1: s1.seats / s1.N, unit: 'dec1', inputs1: { S: s1.seats, N: s1.N }, inputs0: { S: s0.seats, N: s0.N } },
          { k: 'p', fid: 'arrPerSeat', sym: '\\bar p', v0: s0.arr / s0.seats, v1: s1.arr / s1.seats, unit: 'eur', inputs1: { ARR: s1.arr, S: s1.seats }, inputs0: { ARR: s0.arr, S: s0.seats } }
        ];
        return finishId('arrId', f, s0.arr, s1.arr, { m0: b0, m1: b1, snapshot: true });
      }
      if (P() === 'projects') {
        const t1 = projTotals(a1, b1), t0 = projTotals(a0, b0);
        const f = [
          { k: 'Nw', fid: 'dealsWon', sym: 'N_{won}', v0: t0.Nw, v1: t1.Nw, unit: 'int', inputs1: { n: t1.Nw }, inputs0: { n: t0.Nw } },
          { k: 'A', fid: 'avgDeal', sym: '\\bar A', v0: t0.A, v1: t1.A, unit: 'eurK', inputs1: { V: t1.book, n: t1.Nw }, inputs0: { V: t0.book, n: t0.Nw } },
          { k: 'svc', fid: 'svcRev', sym: 'R_{svc}', v0: t0.svc, v1: t1.svc, unit: 'eurK', additive: true, inputs1: { R: t1.svc }, inputs0: { R: t0.svc } }
        ];
        const r = finishId('projId', f, t0.book + t0.svc, t1.book + t1.svc, { book0: t0.book, book1: t1.book });
        return r;
      }
      const t1 = periodTotals(a1, b1), t0 = periodTotals(a0, b0);
      const f = [
        { k: 'N', fid: 'activeN', sym: 'N', v0: t0.N, v1: t1.N, unit: 'int', inputs1: { n: t1.N }, inputs0: { n: t0.N } },
        { k: 'f', fid: 'freq', sym: 'f', v0: t0.orders / t0.N, v1: t1.orders / t1.N, unit: 'dec', inputs1: { O: t1.orders, N: t1.N }, inputs0: { O: t0.orders, N: t0.N } },
        { k: 'L', fid: 'lpo', sym: '\\bar L', v0: t0.lines / t0.orders, v1: t1.lines / t1.orders, unit: 'dec', inputs1: { Ln: t1.lines, O: t1.orders }, inputs0: { Ln: t0.lines, O: t0.orders } },
        { k: 'v', fid: 'vpl', sym: '\\bar v', v0: t0.net / t0.lines, v1: t1.net / t1.lines, unit: 'eur2', inputs1: { R: t1.net, Ln: t1.lines }, inputs0: { R: t0.net, Ln: t0.lines } }
      ];
      return finishId('revId', f, t0.net, t1.net, {});
    });
  };
  function finishId(fid, factors, R0, R1, extra) {
    factors.forEach(x => { x.d = x.v0 ? x.v1 / x.v0 - 1 : null; x.log = x.v0 > 0 && x.v1 > 0 ? Math.log(x.v1 / x.v0) : 0; });
    const mult = factors.filter(x => !x.additive);
    const out = Object.assign({ fid, factors, R0, R1, d: R0 ? R1 / R0 - 1 : null, lnR: R0 > 0 && R1 > 0 ? Math.log(R1 / R0) : 0, logSum: sum(mult, x => x.log), additive: factors.some(x => x.additive) }, extra);
    // the factor that moved most (by log points) and the biggest negative one
    out.mover = mult.slice().sort((a, b) => Math.abs(b.log) - Math.abs(a.log))[0];
    out.worst = mult.slice().sort((a, b) => a.log - b.log)[0];
    return out;
  }

  // ---------------------------------------------------------------- Ch 4 · price–volume–mix bridge with new and lost customers
  SO.pvm = function ({ per: pk = 'ytd', cmp = 'pytd' } = {}) {
    return memo('pvm|' + pk + '|' + cmp, () => {
      const [a1, b1] = per(pk), [a0, b0] = per(cmp), L = D.lines, nC = D.customers.length;
      const r0 = new Float64Array(nC), r1 = new Float64Array(nC);
      for (let i = D.monthStart[a0]; i < D.monthStart[b0 + 1]; i++) r0[L.cust[i]] += L.net[i];
      for (let i = D.monthStart[a1]; i < D.monthStart[b1 + 1]; i++) r1[L.cust[i]] += L.net[i];
      let newC = 0, lostC = 0, R0 = 0, R1 = 0;
      for (let c = 0; c < nC; c++) { R0 += r0[c]; R1 += r1[c]; if (r0[c] <= 0 && r1[c] > 0) newC += r1[c]; if (r0[c] > 0 && r1[c] <= 0) lostC -= r0[c]; }
      const nP = D.products.length, q0 = new Float64Array(nP), q1 = new Float64Array(nP), v0 = new Float64Array(nP), v1 = new Float64Array(nP);
      for (let i = D.monthStart[a0]; i < D.monthStart[b0 + 1]; i++) { const c = L.cust[i]; if (r1[c] > 0) { q0[L.prod[i]] += L.qty[i]; v0[L.prod[i]] += L.net[i]; } }
      for (let i = D.monthStart[a1]; i < D.monthStart[b1 + 1]; i++) { const c = L.cust[i]; if (r0[c] > 0) { q1[L.prod[i]] += L.qty[i]; v1[L.prod[i]] += L.net[i]; } }
      let Q0 = 0, Q1 = 0, C0 = 0, C1 = 0;
      for (let k = 0; k < nP; k++) { Q0 += q0[k]; Q1 += q1[k]; C0 += v0[k]; C1 += v1[k]; }
      let Pe = 0, Mx = 0;
      for (let k = 0; k < nP; k++) {
        if (!q0[k] && !q1[k]) continue;
        const p0 = q0[k] ? v0[k] / q0[k] : v1[k] / q1[k], p1 = q1[k] ? v1[k] / q1[k] : p0;
        Pe += (p1 - p0) * q1[k];
        Mx += Q1 * ((q1[k] / Q1) - (q0[k] / Q0)) * p0;
      }
      const V = (Q1 - Q0) * (C0 / Q0);
      return { R0, R1, C0, C1, P: Pe, V, M: Mx, newC, lostC, Q0, Q1, check: C0 + Pe + V + Mx - C1 };
    });
  };

  // ---------------------------------------------------------------- Ch 5 · concentration
  SO.gini = function (values) {
    const v = Array.from(values).filter(x => x > 0).sort((a, b) => a - b), n = v.length;
    if (!n) return { G: 0, n: 0, pts: [[0, 0], [1, 1]] };
    const tot = sum(v); let cum = 0, area = 0; const pts = [[0, 0]]; const step = Math.max(1, Math.floor(n / 200));
    for (let i = 0; i < n; i++) { const prev = cum; cum += v[i]; area += (prev + cum) / 2 / tot / n; if (i % step === 0 || i === n - 1) pts.push([(i + 1) / n, cum / tot]); }
    return { G: 1 - 2 * area, n, pts };
  };

  // ---------------------------------------------------------------- Ch 6 · optimal visits
  SO.vStar = ({ a, b, m, c }) => { const x = a * b * m / c; return x <= 1 ? 0 : Math.log(x) / b; };

  // ---------------------------------------------------------------- Ch 1 · objective and capacity
  const CAP_ROLES = ['field', 'kam', 'csm', 'regional'];
  const SELLING_ROLES = ['field', 'inside', 'kam', 'ae', 'sdr', 'csm', 'regional', 'service', 'manager'];
  SO.headcount = function (a, b) {
    // full-time equivalents in months a..b
    let fte = 0, field = 0;
    D.reps.forEach(r => {
      if (SELLING_ROLES.indexOf(r.role) < 0) return;
      let mo = 0; for (let m = a; m <= b; m++) if (r.hired <= m && (r.left === null || r.left > m)) mo++;
      fte += mo / 12;
      if (CAP_ROLES.indexOf(r.role) >= 0) field += mo / 12;
    });
    return { fte, field };
  };
  function visitsIn(a, b) {
    const A = D.activities; let v = 0, h = 0; const tau = State.a('tau'), rf = State.a('roadFactor') / 1.3;
    const capRep = new Uint8Array(256); D.reps.forEach(r => { if (CAP_ROLES.indexOf(r.role) >= 0) capRep[r.id] = 1; });
    for (let i = 0; i < A.n; i++) {
      if (!capRep[A.rep[i]]) continue;
      const m = A.month[i]; if (m < a || m > b) continue;
      const t = A.type[i]; if (t === 1) continue; // phone calls are not field visits
      const c = A.cust[i]; if (c === 65535) continue;
      const n = A.n_[i]; v += n;
      const cu = D.customers[c];
      const theta = P() === 'saas' ? 0 : P() === 'projects' ? .8 * (1 + D.geo.cells[cu.cell].terrain) * rf : (cu.travel || .5) * rf;
      h += n * (tau + theta);
    }
    return { visits: v, hours: h };
  }
  SO.objective = function ({ per: pk = 'l12' } = {}) {
    const [a, b] = per(pk), months = b - a + 1;
    let gm = 0, net = 0, orders = 0; for (let m = a; m <= b; m++) { gm += D.cube.totalGM[m]; net += D.cube.total[m]; orders += D.cube.totalOrders[m]; }
    const hc = SO.headcount(a, b);
    const payroll = hc.fte * State.a('repCost') * 12 / 12;
    const vi = visitsIn(a, b);
    const travel = P() === 'saas' ? 0 : vi.visits * State.a('cTravel');
    let channel = 0; const cc = State.a('cChan');
    D.channels.forEach((ch, k) => { channel += sumM(D.cube.chanMonthOrders, a, b, k, M) * (cc[ch] || 0); });
    const csell = payroll + travel + channel;
    const hAvail = hc.field * State.a('h') * State.a('u');
    return { a, b, months, net, gm, orders, payroll, travel, channel, csell, profit: gm - csell, cos: net ? csell / net : 0, fte: hc.fte, fieldFte: hc.field, visits: vi.visits, hReq: vi.hours, hAvail, util: hAvail ? vi.hours / hAvail : 0 };
  };
  SO.pv = (flow, delta, years) => { let s = 0; for (let t = 1; t <= years; t++) s += flow / Math.pow(1 + delta, t); return s; };

  // ---------------------------------------------------------------- Ch 1 · race-track stations
  SO.stations = function () {
    const id = SO.identity();
    const [a1, b1] = per('ytd'), [a0, b0] = per('pytd');
    let act = 0, plan = 0; for (let m = a1; m <= b1; m++) { act += D.cube.total[m]; plan += D.budget.total[m]; }
    let ac1 = 0, ac0 = 0; const A = D.activities; for (let i = 0; i < A.n; i++) { if (A.cust[i] === 65535) continue; const m = A.month[i]; if (m >= a1 && m <= b1) ac1 += A.n_[i]; else if (m >= a0 && m <= b0) ac0 += A.n_[i]; }
    let r0 = 0; for (let m = a0; m <= b0; m++) r0 += D.cube.total[m];
    const o1 = SO.objective({ per: 'l12' }), o0 = SO.objective({ per: 'p12' });
    let activeCust = 0; for (let c = 0; c < D.customers.length; c++) { let s = 0; for (let m = 24; m < 36; m++) s += D.cube.custMonth[c * M + m]; if (s > 0) activeCust++; }
    const st = (v, goodIfPos) => v == null ? 'neutral' : (v >= 0) === goodIfPos ? 'good' : 'bad';
    return [
      { k: 'strategy', segs: D.segments.length, cust: activeCust, status: 'neutral' },
      { k: 'plan', att: plan ? act / plan : null, act, plan, status: st(act / plan - 1, true), fid: 'attain', inputs: { R: act, Q: plan } },
      { k: 'execute', d: ac0 ? ac1 / ac0 - 1 : null, v1: ac1, v0: ac0, status: st(ac1 / ac0 - 1, true), fid: 'growth', inputs: { x1: ac1, x0: ac0 } },
      { k: 'measure', d: r0 ? act / r0 - 1 : null, status: st(act / r0 - 1, true), fid: 'growth', inputs: { x1: act, x0: r0 } },
      { k: 'analyse', factor: id.worst, status: st(id.worst.d, true) },
      { k: 'decide', d: o0.profit ? o1.profit / o0.profit - 1 : null, v1: o1.profit, v0: o0.profit, status: st(o1.profit - o0.profit, true), fid: 'growth', inputs: { x1: o1.profit, x0: o0.profit } }
    ];
  };

  // ---------------------------------------------------------------- Ch 10 / 12 · difference-in-differences on a planted effect
  SO.did = function ({ field, kind = null, pre = 6, post = 6, from = 0, to = 35 } = {}) {
    const t = D.truth && D.truth.did; field = field || (t && t.field); if (kind === null && t && t.kind !== undefined) kind = t.kind;
    if (!field) return { applicable: false, why: 'na.did' };
    const nC = D.customers.length;
    let Y = D.cube.custMonth;
    if (kind !== null) { Y = new Float64Array(nC * M); const L = D.lines; for (let i = 0; i < L.n; i++) if (L.kind[i] === kind) Y[L.cust[i] * M + L.month[i]] += L.net[i]; }
    const win = (c, a, b) => { let s = 0; for (let m = a; m <= b; m++) s += Y[c * M + m]; return s; };
    // both groups must be customers for the whole window (no acquisition or churn inside it)
    const alive = (c, a, b) => c.acquired < a && (c.churned === null || c.churned > b);
    const treated = D.customers.filter(c => c[field] !== null && c[field] - pre >= from && c[field] + post <= to && alive(c, c[field] - pre, c[field] + post));
    const ctrlByCell = new Map();
    D.customers.forEach(c => { if (c[field] !== null) return; const k = c.segment + '|' + c.size; if (!ctrlByCell.has(k)) ctrlByCell.set(k, []); ctrlByCell.get(k).push(c); });
    let dT = 0, dC = 0, n = 0; const per = [];
    treated.forEach(c => {
      const t0 = c[field], a = win(c.id, t0 - pre, t0 - 1), b = win(c.id, t0 + 1, t0 + post);
      if (a <= 0 || b <= 0) return;
      const ctrl = ctrlByCell.get(c.segment + '|' + c.size) || []; let ca = 0, cb = 0, k = 0;
      ctrl.forEach(x => { if (!alive(x, t0 - pre, t0 + post)) return; const xa = win(x.id, t0 - pre, t0 - 1), xb = win(x.id, t0 + 1, t0 + post); if (xa > 0 && xb > 0) { ca += Math.log(xb / xa); k++; } });
      if (k < 5) return;
      const dt = Math.log(b / a), dc = ca / k;
      dT += dt; dC += dc; n++; per.push(dt - dc);
    });
    if (!n) return { applicable: false, why: 'na.didNoData' };
    const tau = (dT - dC) / n, sd = Math.sqrt(sum(per, x => (x - tau) * (x - tau)) / Math.max(1, n - 1)), se = sd / Math.sqrt(n);
    return { applicable: true, field, n, tauLog: tau, effect: Math.exp(tau) - 1, lo: Math.exp(tau - 1.96 * se) - 1, hi: Math.exp(tau + 1.96 * se) - 1, truth: t ? t.effect : null };
  };

  // ---------------------------------------------------------------- shared helpers for chapters 2–4 and the Studio
  // revenue per customer in months a..b from the order lines (Float64, exact sums)
  const custRev = (a, b) => { const L = D.lines, r = new Float64Array(D.customers.length); for (let i = D.monthStart[a]; i < D.monthStart[b + 1]; i++) r[L.cust[i]] += L.net[i]; return r; };
  SO.custRev = (a, b) => memo('cr|' + a + '|' + b, () => custRev(a, b));
  const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
  SO.median = median;

  // ---------------------------------------------------------------- Ch 4 · the customer bucket
  // Active = bought in a 12-month window (SaaS: has a subscription at month end). N1 = N0 + new + returning − lost holds exactly.
  SO.bucket = function ({ w0, w1 } = {}) {
    const snap = P() === 'saas';
    w0 = w0 || (snap ? [23, 23] : [12, 23]); w1 = w1 || (snap ? [35, 35] : [24, 35]);
    return memo('bucket|' + w0 + '|' + w1, () => {
      const r0 = SO.custRev(w0[0], w0[1]), r1 = SO.custRev(w1[0], w1[1]), cm = D.cube.custMonth, k = snap ? 12 : 1;
      const before = c => { if (D.customers[c].acquired < w0[0]) return true; for (let m = 0; m < w0[0]; m++) if (cm[c * M + m] > 0) return true; return false; };
      const o = { w0, w1, snap, N0: 0, N1: 0, nw: 0, ret: 0, lost: 0, Rnew: 0, Rret: 0, Rlost: 0, causes: {}, lostIds: [], newIds: [] };
      for (let c = 0; c < r0.length; c++) {
        const a = r0[c] > 0, b = r1[c] > 0;
        if (a) o.N0++; if (b) o.N1++;
        if (!a && b) { if (before(c)) { o.ret++; o.Rret += r1[c] * k; } else { o.nw++; o.Rnew += r1[c] * k; o.newIds.push(c); } }
        if (a && !b) { o.lost++; o.Rlost -= r0[c] * k; o.lostIds.push(c); const cs = D.customers[c].churnCause || 'silent'; o.causes[cs] = (o.causes[cs] || 0) + 1; }
      }
      return o;
    });
  };

  // ---------------------------------------------------------------- Ch 4 · the revenue bridge for each business model
  // Distribution: price, volume, mix, new and lost customers. SaaS: ARR new, expansion, contraction, churn (per-customer
  // month-end snapshots). Projects: deal count, deal size, service and parts. Every bridge closes exactly.
  SO.bridge = function ({ per: pk = 'ytd', cmp = 'pytd' } = {}) {
    return memo('bridge|' + pk + '|' + cmp, () => {
      const [a1, b1] = per(pk), [a0, b0] = per(cmp);
      if (P() === 'saas') {
        const x0 = SO.custRev(b0, b0), x1 = SO.custRev(b1, b1);
        let A0 = 0, A1 = 0, nw = 0, ex = 0, co = 0, ch = 0, nN = 0, nC = 0;
        for (let c = 0; c < x0.length; c++) {
          const u = x0[c] * 12, v = x1[c] * 12; A0 += u; A1 += v;
          if (u <= 0 && v > 0) { nw += v; nN++; } else if (u > 0 && v <= 0) { ch -= u; nC++; } else if (v > u) ex += v - u; else co += v - u;
        }
        const inp = { A0, Nw: nw, Ex: ex, Co: co, Ch: ch };
        return { kind: 'arr', R0: A0, R1: A1, m0: b0, m1: b1, nNew: nN, nChurn: nC, nrr: A0 ? (A0 + ex + co + ch) / A0 : 0, grr: A0 ? (A0 + co + ch) / A0 : 0,
          bars: [{ k: 'start', v: A0, tot: true, fid: 'arrBridge', inputs: inp }, { k: 'new', v: nw, fid: 'arrBridge', inputs: inp }, { k: 'expansion', v: ex, fid: 'nrr', inputs: { A0, Ex: ex, Co: co, Ch: ch } }, { k: 'contraction', v: co, fid: 'grr', inputs: { A0, Co: co, Ch: ch } }, { k: 'churn', v: ch, fid: 'grr', inputs: { A0, Co: co, Ch: ch } }, { k: 'end', v: A1, tot: true, fid: 'arrBridge', inputs: inp }] };
      }
      if (P() === 'projects') {
        const id = SO.identity({ per: pk, cmp }), f = id.factors;
        const N0 = f[0].v0, N1 = f[0].v1, A0 = f[1].v0, A1 = f[1].v1, s0 = f[2].v0, s1 = f[2].v1;
        const cnt = (N1 - N0) * A0, size = (A1 - A0) * N1, svc = s1 - s0;
        const inp = { R0: id.R0, Cn: cnt, Sz: size, Sv: svc };
        return { kind: 'deal', R0: id.R0, R1: id.R1,
          bars: [{ k: 'start', v: id.R0, tot: true, fid: 'dealBridge', inputs: inp }, { k: 'count', v: cnt, fid: 'dealCount', inputs: { N1, N0, A0 } }, { k: 'size', v: size, fid: 'dealSize', inputs: { A1, A0, N1 } }, { k: 'service', v: svc, fid: 'growth', inputs: { x1: s1, x0: s0 }, abs: true }, { k: 'end', v: id.R1, tot: true, fid: 'dealBridge', inputs: inp }] };
      }
      const p = SO.pvm({ per: pk, cmp });
      const inp = { R0: p.R0, Pe: p.P, Ve: p.V, Me: p.M, Nw: p.newC, Lo: p.lostC };
      return { kind: 'pvm', R0: p.R0, R1: p.R1, pvm: p,
        bars: [{ k: 'start', v: p.R0, tot: true, fid: 'bridge', inputs: inp }, { k: 'price', v: p.P, fid: 'pvmP', inputs: { Q1: p.Q1, dp: p.Q1 ? p.P / p.Q1 : 0 } }, { k: 'volume', v: p.V, fid: 'pvmV', inputs: { Q1: p.Q1, Q0: p.Q0, p0: p.Q0 ? p.C0 / p.Q0 : 0 } }, { k: 'mix', v: p.M, fid: 'pvmM', inputs: { Q1: p.Q1, dm: p.Q1 ? p.M / p.Q1 : 0 } }, { k: 'new', v: p.newC, fid: 'bridge', inputs: inp }, { k: 'lost', v: p.lostC, fid: 'bridge', inputs: inp }, { k: 'end', v: p.R1, tot: true, fid: 'bridge', inputs: inp }] };
    });
  };

  // ---------------------------------------------------------------- Ch 4 · the revenue tree (last 12 months vs the 12 before)
  // node: {k, v0, v1, unit, fid, inputs, good (+1 more is better, −1 less is better), kids}
  SO.revTree = function () {
    return memo('tree', () => {
      const pk = 'l12', cmp = 'p12', [a1, b1] = per(pk), [a0, b0] = per(cmp);
      const gmOf = (a, b) => { let r = 0, g = 0, l = 0; for (let m = a; m <= b; m++) { r += D.cube.total[m]; g += D.cube.totalGM[m]; l += D.cube.totalList[m]; } return { r, g, l }; };
      const g1 = gmOf(a1, b1), g0 = gmOf(a0, b0);
      const id = SO.identity({ per: pk, cmp }), f = id.factors, bk = SO.bucket(), N = (k, o) => Object.assign({ k, good: 1, kids: [] }, o);
      const margin = N('m', { v0: g0.g / g0.r, v1: g1.g / g1.r, unit: 'pct', fid: 'gmPct', inputs: { GM: g1.g, R: g1.r } });
      const pr = N('priceReal', { v0: g0.r / g0.l, v1: g1.r / g1.l, unit: 'pct', fid: 'priceReal', inputs: { R: g1.r, Lp: g1.l } });
      const nodeOf = (x, extra) => N(x.k, Object.assign({ v0: x.v0, v1: x.v1, unit: x.unit === 'eur2' ? 'eur' : x.unit, fid: x.fid, inputs: x.inputs1 }, extra));
      const bp = P() === 'saas' ? SO.bucket({ w0: [11, 11], w1: [23, 23] }) : SO.bucket({ w0: [0, 11], w1: [12, 23] });
      const newN = N('newN', { v0: bp.nw, v1: bk.nw, unit: 'int', fid: 'bucket', inputs: { N0: bk.N0, Nw: bk.nw, Rt: bk.ret, Lo: bk.lost } });
      const lostN = N('lostN', { v0: bp.lost, v1: bk.lost, unit: 'int', good: -1, fid: 'bucket', inputs: { N0: bk.N0, Nw: bk.nw, Rt: bk.ret, Lo: bk.lost } });
      let rev;
      if (P() === 'saas') {
        const br = SO.bridge({ per: pk, cmp });
        const nB = f[0], sB = f[1], pB = f[2];
        const exp = N('expansion', { v1: br.bars[2].v, unit: 'eurK', fid: 'nrr', inputs: br.bars[2].inputs });
        const con = N('contraction', { v1: br.bars[3].v, unit: 'eurK', fid: 'grr', inputs: br.bars[3].inputs });
        const disc = (m) => { let n = 0, l = 0; for (let i = D.monthStart[m]; i < D.monthStart[m + 1]; i++) { n += D.lines.net[i]; l += D.lines.list[i]; } return { n, l }; };
        const d1 = disc(b1), d0 = disc(b0);
        const realS = N('priceReal', { v0: d0.n / d0.l, v1: d1.n / d1.l, unit: 'pct', fid: 'priceReal', inputs: { R: d1.n * 12, Lp: d1.l * 12 } });
        rev = nodeOf({ k: 'R', v0: id.R0, v1: id.R1, unit: 'eurK', fid: 'arrId', inputs1: { N: nB.v1, s: sB.v1, p: pB.v1 } }, { k: 'arr', kids: [nodeOf(nB, { kids: [newN, lostN] }), nodeOf(sB, { kids: [exp, con] }), nodeOf(pB, { kids: [realS] })] });
        margin.kids = [];
      } else if (P() === 'projects') {
        const cl = (a, b) => { let w = 0, l = 0, cr = 0; D.opps.forEach(o => { if (o.created >= a && o.created <= b) cr++; if (o.closed == null || o.closed < a || o.closed > b) return; if (o.status === 'won') w++; else if (o.status === 'lost') l++; }); return { w, l, cr }; };
        const c1 = cl(a1, b1), c0 = cl(a0, b0);
        const win = N('winRate', { v0: c0.w / (c0.w + c0.l), v1: c1.w / (c1.w + c1.l), unit: 'pct', fid: 'winRate', inputs: { W: c1.w, Lo: c1.l } });
        const crt = N('created', { v0: c0.cr, v1: c1.cr, unit: 'int', fid: 'growth', inputs: { x1: c1.cr, x0: c0.cr } });
        const units = D.base.length;
        const perUnit = N('svcPerUnit', { v0: f[2].v0 / units, v1: f[2].v1 / units, unit: 'eur', fid: 'svcPerUnit', inputs: { R: f[2].v1, U: units } });
        const dsc = (a, b) => { const w = D.opps.filter(o => o.status === 'won' && o.closed >= a && o.closed <= b); return w.length ? sum(w, o => o.discount) / w.length : 0; };
        const dA = N('dealDisc', { v0: dsc(a0, b0), v1: dsc(a1, b1), unit: 'pct', good: -1, fid: 'share', inputs: { x: dsc(a1, b1), n: 1 } });
        rev = nodeOf({ k: 'R', v0: id.R0, v1: id.R1, unit: 'eurK', fid: 'projId', inputs1: { Nw: f[0].v1, A: f[1].v1, Rs: f[2].v1 } }, { kids: [nodeOf(f[0], { kids: [crt, win] }), nodeOf(f[1], { kids: [dA] }), nodeOf(f[2], { kids: [perUnit] })] });
        margin.kids = [pr];
      } else {
        const br = SO.bridge({ per: pk, cmp });
        const mix = N('mixE', { v1: br.bars[3].v, unit: 'eurK', fid: 'pvmM', inputs: br.bars[3].inputs });
        margin.kids = [pr, mix];
        const A = D.activities; let v1 = 0, v0 = 0; for (let i = 0; i < A.n; i++) { if (A.type[i] === 1 || A.cust[i] === 65535) continue; const m = A.month[i]; if (m >= a1 && m <= b1) v1 += A.n_[i]; else if (m >= a0 && m <= b0) v0 += A.n_[i]; }
        const visits = N('visitsPer', { v0: v0 / f[0].v0, v1: v1 / f[0].v1, unit: 'dec1', fid: 'share', inputs: { x: v1, n: f[0].v1 } });
        const dig = ['eshop', 'app', 'edi', 'autoRepl'].map(k => D.channels.indexOf(k)).filter(k => k >= 0);
        const ds = (a, b) => { let d = 0, t = 0; for (let m = a; m <= b; m++) { t += D.cube.totalOrders[m]; dig.forEach(k => d += D.cube.chanMonthOrders[k * M + m]); } return { d, t }; };
        const s1 = ds(a1, b1), s0 = ds(a0, b0);
        const digi = N('digital', { v0: s0.d / s0.t, v1: s1.d / s1.t, unit: 'pct', fid: 'share', inputs: { x: s1.d, n: s1.t } });
        const fv = f[2], vv = f[3];
        const aov = N('aov', { v0: fv.v0 * vv.v0, v1: fv.v1 * vv.v1, unit: 'eur', fid: 'growth', inputs: { x1: fv.v1 * vv.v1, x0: fv.v0 * vv.v0 }, kids: [nodeOf(fv), nodeOf(vv)] });
        rev = nodeOf({ k: 'R', v0: id.R0, v1: id.R1, unit: 'eurK', fid: 'revId', inputs1: { N: f[0].v1, f: f[1].v1, L: fv.v1, v: vv.v1 } }, { kids: [nodeOf(f[0], { kids: [newN, lostN] }), nodeOf(f[1], { kids: [visits, digi] }), aov] });
      }
      const root = N('gm', { v0: P() === 'saas' ? margin.v0 * id.R0 : g0.g, v1: P() === 'saas' ? margin.v1 * id.R1 : g1.g, unit: 'eurK', fid: 'gmRate', inputs: { R: P() === 'saas' ? id.R1 : g1.r, m: margin.v1 }, kids: [rev, margin] });
      if (P() === 'projects') { root.v0 = margin.v0 * id.R0; root.v1 = margin.v1 * id.R1; root.inputs = { R: id.R1, m: margin.v1 }; }
      const walk = n => { n.d = n.v0 != null && n.v0 ? n.v1 / n.v0 - 1 : null; n.kids.forEach(walk); }; walk(root);
      return { root, per: pk, cmp, R1: id.R1 };
    });
  };

  // ---------------------------------------------------------------- Ch 3 · share of time on decisions
  SO.sdec = h => { const t = sum(h); return t > 0 ? (h[0] + h[1] + h[2] + h[3]) / t : 0; };

  // ---------------------------------------------------------------- Ch 3 · one KPI per function, measured on the demo data
  const repOk = r => ['field', 'kam', 'csm', 'ae', 'regional'].indexOf(r.role) >= 0;
  SO.fnKpis = function () {
    return memo('fnk', () => {
      const [a1, b1] = per('ytd'), out = [];
      // 1 territory balance: CV of last-12-month revenue of the customers each seller owns
      // within the largest customer-facing role, so that key accounts and field territories are not mixed
      const byRole = {}; D.customers.forEach(c => { const r = D.reps[c.rep]; if (!r || !repOk(r) || r.left !== null) return; const g = byRole[r.role] = byRole[r.role] || new Map(); g.set(r.id, (g.get(r.id) || 0) + c.rev12); });
      const main = Object.keys(byRole).sort((x, y) => byRole[y].size - byRole[x].size)[0];
      const vals = [...byRole[main].values()], mu = sum(vals) / vals.length, sd = Math.sqrt(sum(vals, x => (x - mu) * (x - mu)) / vals.length);
      out.push({ n: 1, fid: 'cvRep', inputs: { sd, mu, n: vals.length }, v: sd / mu, unit: 'pct', good: -1, role: main });
      // 2 share of sellers at target this year (actual vs the rep budget)
      let at = 0, nT = 0; D.reps.forEach(r => { if (!repOk(r)) return; let act = 0, bud = 0; for (let m = a1; m <= b1; m++) { act += D.cube.repMonth[r.id * M + m]; bud += D.budget.rep[r.id * 37 + m]; } if (bud < 1000 || r.left !== null) return; nT++; if (act >= bud) at++; });
      out.push({ n: 2, fid: 'shareAtTarget', inputs: { k: at, n: nT }, v: nT ? at / nT : 0, unit: 'pct', good: 1 });
      // 3 a measured effect: the planted programme found by difference-in-differences
      const d = SO.did();
      out.push(d.applicable ? { n: 3, fid: 'did', inputs: { tau: d.tauLog, n: d.n }, v: d.effect, unit: 'pct', good: 1, delta: true } : { n: 3, na: d.why });
      // 4 forecast error of the managers' calls (synthetic forecasts, marked)
      const mf = D.mgrForecast; let ae = 0, ac = 0; for (let g = 0; g < mf.managers.length; g++) for (let m = 24; m <= 35; m++) { ae += Math.abs(mf.forecast[g * M + m] - mf.actual[g * M + m]); ac += mf.actual[g * M + m]; }
      out.push({ n: 4, fid: 'mape', inputs: { E: ae, A: ac }, v: ac ? ae / ac : 0, unit: 'pct', good: -1, syn: true });
      // 5 price realisation
      let nt = 0, li = 0; for (let m = 24; m <= 35; m++) { nt += D.cube.total[m]; li += D.cube.totalList[m]; }
      out.push({ n: 5, fid: 'priceReal', inputs: { R: nt, Lp: li }, v: nt / li, unit: 'pct', good: 1 });
      // 6 completeness of seller attribution on order lines
      let wr = 0, all = 0; for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) { all++; if (D.lines.rep[i] !== 255) wr++; }
      out.push({ n: 6, fid: 'attrib', inputs: { k: wr, n: all }, v: wr / all, unit: 'pct', good: 1 });
      // 7 cycle time of won opportunities (months from creation to close)
      const cyc = D.opps.filter(o => o.status === 'won' && o.closed >= 24 && o.created != null).map(o => o.closed - o.created);
      out.push({ n: 7, fid: 'cycleTime', inputs: { med: median(cyc), n: cyc.length }, v: median(cyc), unit: 'months', good: -1 });
      // 8 ramp-up: months until a new seller reaches 80 % of the median tenured seller of the same role
      const rp = SO.ramp();
      out.push(rp.n ? { n: 8, fid: 'rampTime', inputs: { med: rp.med, n: rp.n }, v: rp.med, unit: 'months', good: -1 } : { n: 8, na: 'na.noHires' });
      return out;
    });
  };
  // activities (visits, meetings, success touches; no phone calls) per rep and month
  SO.repAct = () => memo('repAct', () => { const A = D.activities, out = new Float32Array(D.reps.length * M); for (let i = 0; i < A.n; i++) { if (A.type[i] === 1) continue; out[A.rep[i] * M + A.month[i]] += A.n_[i]; } return out; });
  // ramp-up measured on visits (the seller's own activity), or on revenue for roles without logged visits
  SO.ramp = function () {
    return memo('ramp', () => {
      const act = SO.repAct(), hires = D.reps.filter(r => repOk(r) && r.hired >= 0 && r.hired <= 30);
      const months = [], curves = [];
      hires.forEach(h => {
        const peers = D.reps.filter(r => r.role === h.role && r.hired < 0 && r.left === null && r.id !== h.id);
        if (peers.length < 2) return;
        const useAct = peers.some(p => act[p.id * M + 30] > 0), src = useAct ? act : D.cube.repMonth;
        const s3 = (id, m) => src[id * M + m - 2] + src[id * M + m - 1] + src[id * M + m];
        const curve = [];
        for (let m = h.hired + 2; m <= 35; m++) {
          const ref = median(peers.map(p => s3(p.id, m))), mine = s3(h.id, m);
          if (ref > 0) curve.push([m - h.hired + 1, mine / ref]);
        }
        curves.push({ rep: h.id, useAct, curve });
        const hit = curve.find(x => x[1] >= .8); if (hit) months.push(hit[0]);
      });
      return { n: months.length, med: median(months), hires: hires.length, months, curves };
    });
  };

  // ---------------------------------------------------------------- Ch 2 · interfaces, each with an example from the data
  SO.interfaces = function () {
    return memo('ifc', () => {
      const o = {}, [a1, b1] = per('ytd');
      // sales leadership: regions behind plan this year
      const reg = D.regions.map((r, k) => { let act = 0, pl = 0; for (let m = a1; m <= b1; m++) { act += D.cube.regionMonth[k * M + m]; pl += D.budget.region[k * 37 + m]; } return { k, name: r.name, act, pl, att: pl ? act / pl : 0 }; });
      const behind = reg.filter(r => r.att < 1).sort((x, y) => x.att - y.att);
      o.lead = { behind: behind.length, n: reg.length, worst: behind[0] || reg.slice().sort((x, y) => x.att - y.att)[0] };
      // finance: three definitions of "revenue" for the last 12 months
      let net = 0, list = 0, gm = 0; for (let m = 24; m <= 35; m++) { net += D.cube.total[m]; list += D.cube.totalList[m]; gm += D.cube.totalGM[m]; }
      const won = D.opps.filter(x => x.status === 'won' && x.closed >= 24 && x.closed <= 35);
      o.fin = { net, list, gm, book: sum(won, x => x.value), nBook: won.length, arr: P() === 'saas' ? SO.identity().R1 : null };
      // marketing & digital
      if (P() === 'distribution') {
        const dig = ['eshop', 'app'].map(k => D.channels.indexOf(k));
        let g1 = 0, g0 = 0, n1 = 0, n0 = 0, cnt = 0;
        D.customers.forEach(c => { if (c.revPrev12 <= 0 || c.rev12 <= 0) return; const d = c.channels.some(ch => dig.indexOf(ch) >= 0); if (d) { g1 += c.rev12; g0 += c.revPrev12; cnt++; } else { n1 += c.rev12; n0 += c.revPrev12; } });
        o.mkt = { digGrowth: g1 / g0 - 1, othGrowth: n1 / n0 - 1, digN: cnt, x1: g1, x0: g0, y1: n1, y0: n0 };
      } else if (P() === 'saas') {
        const bk = SO.bucket(); const ss = bk.newIds.filter(c => D.channels[D.customers[c].chan] === 'selfServe').length;
        o.mkt = { k: ss, n: bk.nw };
      } else {
        const po = D.channels.indexOf('portal'); let parts = 0, portal = 0;
        for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) { if (D.lines.kind[i] !== 3 || !D.lines.first[i]) continue; parts++; if (D.lines.chan[i] === po) portal++; }
        o.mkt = { k: portal, n: parts };
      }
      // logistics / product / delivery
      if (P() === 'distribution') {
        const ev = D.events.find(e => e.type === 'supply'); const a = ev.month, b = ev.month + ev.vars.months - 1;
        let act = 0, pl = 0, act2 = 0, pl2 = 0; for (let m = a - 6; m <= b + 6; m++) { if (m < 0 || m > 35) continue; if (m >= a && m <= b) { act += D.cube.total[m]; pl += D.budget.total[m]; } else { act2 += D.cube.total[m]; pl2 += D.budget.total[m]; } }
        o.log = { a, b, att: act / pl, attOther: act2 / pl2, act, pl, lost: D.customers.filter(c => c.churnCause === 'supply').length };
      } else if (P() === 'saas') {
        const ch = D.customers.filter(c => c.churned !== null && c.churned >= 12 && c.churned <= 35 && c.usage), act = D.customers.filter(c => c.churned === null && c.usage);
        const u3 = (c, m) => { let s = 0, k = 0; for (let j = m - 3; j < m; j++) if (j >= 0 && c.usage[j] != null) { s += c.usage[j]; k++; } return k ? s / k : null; };
        const uc = ch.map(c => u3(c, c.churned)).filter(x => x != null), ua = act.map(c => u3(c, 36)).filter(x => x != null);
        o.log = { uChurn: sum(uc) / uc.length, uActive: sum(ua) / ua.length, n: uc.length };
      } else {
        const ev = D.events.find(e => e.type === 'cost'); const a = ev.month;
        const gmr = (x, y) => { let r = 0, g = 0; for (let m = x; m <= y; m++) { r += D.cube.total[m]; g += D.cube.totalGM[m]; } return { r, g, m: g / r }; };
        o.log = { before: gmr(Math.max(0, a - 12), a - 1), after: gmr(a, Math.min(35, a + 11)), a };
      }
      // HR: a vacancy and what happened to the territory's customers
      const left = D.reps.filter(r => r.left !== null && r.vacantFrom != null).sort((x, y) => (y.vacantTo - y.vacantFrom) - (x.vacantTo - x.vacantFrom))[0];
      if (left) {
        const a = left.vacantFrom, b = Math.min(35, left.vacantTo + 2), cs = D.customers.filter(c => c.rep0 === left.id);
        let v1 = 0, v0 = 0, t1 = 0, t0 = 0; cs.forEach(c => { for (let m = a; m <= b; m++) { v1 += D.cube.custMonth[c.id * M + m]; if (m >= 12) v0 += D.cube.custMonth[c.id * M + m - 12]; } });
        if (a >= 12) for (let m = a; m <= b; m++) { t1 += D.cube.total[m]; t0 += D.cube.total[m - 12]; }
        o.hr = { rep: left, months: left.vacantTo - left.vacantFrom + 1, a, b, n: cs.length, v1, v0, t1, t0, ok: a >= 12 && v0 > 0 };
      } else o.hr = null;
      // IT: the size of the one trusted view
      o.it = { cust: D.customers.length, prod: D.products.length, lines: D.monthStart[36] - D.monthStart[24], reps: D.reps.length, attrib: SO.fnKpis()[5] };
      return o;
    });
  };

  // ---------------------------------------------------------------- Studio · revenue by dimension (SaaS: ARR at month end)
  SO.revBy = function (dim, { per: pk = 'ytd', cmp = 'pytd', filter = null } = {}) {
    const key = 'by|' + dim + '|' + pk + '|' + cmp + '|' + JSON.stringify(filter);
    return memo(key, () => {
      const snap = P() === 'saas', [a1, b1] = per(pk), [a0, b0] = per(cmp), k = snap ? 12 : 1;
      const g1 = D.agg({ by: [dim], from: snap ? b1 : a1, to: b1, filter }), g0 = D.agg({ by: [dim], from: snap ? b0 : a0, to: b0, filter });
      const map = new Map();
      g1.forEach(r => map.set(r[dim], { key: r[dim], v1: r.net * k, gm1: r.gm * k, v0: 0, c1: r.customers }));
      g0.forEach(r => { const x = map.get(r[dim]) || { key: r[dim], v1: 0, gm1: 0, c1: 0 }; x.v0 = r.net * k; map.set(r[dim], x); });
      const bud = { region: D.budget.region, cat: D.budget.cat, chan: D.budget.chan, rep: D.budget.rep }[dim];
      const rows = [...map.values()];
      if (bud && !filter && !snap) rows.forEach(r => { let pl = 0; for (let m = a1; m <= b1; m++) pl += bud[r.key * 37 + m] || 0; r.pl = pl; });
      rows.forEach(r => { r.d = r.v0 ? r.v1 / r.v0 - 1 : null; });
      return rows.sort((x, y) => y.v1 - x.v1);
    });
  };

  // ---------------------------------------------------------------- Studio Home · what's next this week (top five by money at stake)
  SO.todo = function () {
    return memo('todo|' + State.a('kappa'), () => {
      const items = [], kap = State.a('kappa');
      if (P() === 'saas') {
        D.customers.forEach(c => { if (c.churned !== null || !c.usage || c.renewalDate == null) return; const due = c.renewalDate - 35; if (due < 1 || due > 3) return; const u = c.usage, n = u.length, now = (u[n - 1] + u[n - 2] + u[n - 3]) / 3, was = (u[n - 4] + u[n - 5] + u[n - 6]) / 3; if (now < was * .9) items.push({ type: 'renewal', cust: c.id, money: c.arr, due, u0: was, u1: now }); });
      } else {
        D.customers.forEach(c => { if (c.status === 'lost' || c.overdue == null || c.overdue < kap || c.rev12 <= 0) return; items.push({ type: 'atRisk', cust: c.id, money: c.revPrev12 > 0 ? Math.max(c.rev12, c.revPrev12) : c.rev12, over: c.overdue, days: c.daysSince, cad: c.cadence }); });
      }
      D.opps.forEach(o => { if (o.status !== 'open' || o.expClose > 36) return; items.push({ type: 'deal', opp: o.id, cust: o.cust, money: o.value * (o.prob || .5), value: o.value, prob: o.prob, late: o.expClose < 36 }); });
      D.reps.forEach(r => { if (r.left === null || r.left > 35 || (r.replacedBy != null && D.reps[r.replacedBy].hired <= 35)) return; let v = 0; D.customers.forEach(c => { if (c.rep0 === r.id) v += c.rev12; }); items.push({ type: 'vacant', rep: r.id, money: v }); });
      // discounts well above peers of the same segment and size (last 12 months)
      if (P() !== 'projects') {
        const g = D.agg({ by: ['cust'], from: 24, to: 35 }), cell = new Map();
        g.forEach(r => { const c = D.customers[r.cust], k = c.segment + '|' + c.size; const x = cell.get(k) || { n: 0, l: 0 }; x.n += r.net; x.l += r.list; cell.set(k, x); });
        g.forEach(r => { if (r.list < 2000) return; const c = D.customers[r.cust], x = cell.get(c.segment + '|' + c.size), peer = 1 - x.n / x.l, own = 1 - r.net / r.list; if (own > peer + .04) items.push({ type: 'leak', cust: r.cust, money: (own - peer) * r.list, own, peer }); });
      }
      const byType = {}; items.sort((a, b) => b.money - a.money);
      // keep variety: at most two items of one type
      const out = []; items.forEach(x => { byType[x.type] = (byType[x.type] || 0) + 1; if (byType[x.type] <= 2 && out.length < 5) out.push(x); });
      return { items: out, all: items, counts: items.reduce((o, x) => (o[x.type] = (o[x.type] || 0) + 1, o), {}), sums: items.reduce((o, x) => (o[x.type] = (o[x.type] || 0) + x.money, o), {}) };
    });
  };

  // ================================================================ chapter 5 · customers
  // value of a customer: last-12-month revenue, SaaS: ARR at the last month end
  SO.custValue = () => memo('cval', () => P() === 'saas' ? SO.custRev(35, 35).map(x => x * 12) : SO.custRev(24, 35));
  SO.custGM = () => memo('cgm', () => { const g = new Float64Array(D.customers.length); const cm = D.cube.custMonthGM; for (let c = 0; c < g.length; c++) { let s = 0; for (let m = 24; m <= 35; m++) s += cm[c * M + m]; g[c] = s; } return g; });

  // ABC classes (80 / 15 / 5 % of revenue), Lorenz curve and Gini
  SO.abc = function () {
    return memo('abc', () => {
      const v = SO.custValue(), ids = []; for (let c = 0; c < v.length; c++) if (v[c] > 0) ids.push(c);
      ids.sort((a, b) => v[b] - v[a]);
      const tot = sum(ids, c => v[c]), cls = new Int8Array(v.length).fill(-1), n = [0, 0, 0], rev = [0, 0, 0];
      let cum = 0, top20 = 0;
      ids.forEach((c, i) => { const before = cum / tot; cum += v[c]; const k = before < .8 ? 0 : before < .95 ? 1 : 2; cls[c] = k; n[k]++; rev[k] += v[c]; if (i < Math.ceil(ids.length * .2)) top20 = cum / tot; });
      const g = SO.gini(ids.map(c => v[c]));
      return { cls, n, rev, tot, N: ids.length, top20, G: g.G, pts: g.pts, ids };
    });
  };

  // wallet: potential Ŵ = β·X (size driver × spend per unit), share of wallet and the gap
  SO.wallet = function () {
    return memo('wallet', () => {
      const v = SO.custValue(), rows = [];
      D.customers.forEach(c => { if (v[c.id] <= 0 || !c.potential) return; const W = c.potential, R = v[c.id]; rows.push({ id: c.id, W, R, X: c.X || 1, beta: W / (c.X || 1), sow: Math.min(1, R / W), gap: Math.max(0, W - R), seg: c.segment, sz: c.sz, rep: c.rep }); });
      const byRep = new Map();
      rows.forEach(r => { const x = byRep.get(r.rep) || { rep: r.rep, W: 0, R: 0, gap: 0, n: 0 }; x.W += r.W; x.R += r.R; x.gap += r.gap; x.n++; byRep.set(r.rep, x); });
      const W = sum(rows, r => r.W), R = sum(rows, r => r.R);
      return { rows, byRep: [...byRep.values()].filter(x => D.reps[x.rep]).sort((a, b) => b.gap - a.gap), W, R, gap: sum(rows, r => r.gap), sow: W ? R / W : 0 };
    });
  };
  // three real glasses: high, medium and low share of wallet among mid-size customers of the largest segment
  SO.glasses = function () {
    return memo('glasses', () => {
      const w = SO.wallet().rows; const segN = {}; w.forEach(r => segN[r.seg] = (segN[r.seg] || 0) + 1);
      const seg = +Object.keys(segN).sort((a, b) => segN[b] - segN[a])[0];
      const pool = w.filter(r => r.seg === seg && r.sz >= 1 && r.sz <= 2 && r.W > 0).sort((a, b) => b.W - a.W).slice(0, 200);
      const near = t => pool.slice().sort((a, b) => Math.abs(a.sow - t) - Math.abs(b.sow - t))[0];
      const out = [near(.82), near(.58), near(.33)];
      return out.filter(Boolean);
    });
  };

  // at risk: silence longer than κ × the usual gap (SaaS: seat usage below the threshold)
  SO.atRisk = function (k) {
    const kappa = P() === 'saas' ? null : (k || State.a('kappa')), th = P() === 'saas' ? (k || State.a('uRisk')) : null;
    return memo('risk|' + kappa + '|' + th, () => {
      const v = SO.custValue(), rows = [];
      if (P() === 'saas') {
        D.customers.forEach(c => { if (c.churned !== null || !c.usage || v[c.id] <= 0) return; const u = c.usage, n = u.length, now = (u[n - 1] + u[n - 2] + u[n - 3]) / 3; if (now < th) rows.push({ id: c.id, value: v[c.id], u: now, u0: (u[n - 7] + u[n - 8] + u[n - 9]) / 3, renew: c.renewalDate }); });
      } else {
        D.customers.forEach(c => { if (c.status === 'lost' || v[c.id] <= 0 || !c.cadence || c.daysSince == null) return; if (c.daysSince > kappa * c.cadence) rows.push({ id: c.id, value: v[c.id], s: c.daysSince, g: c.cadence, ratio: c.daysSince / c.cadence, pAlive: Math.exp(-c.daysSince / c.cadence) }); });
      }
      rows.sort((a, b) => b.value - a.value);
      return { rows, n: rows.length, value: sum(rows, r => r.value), kappa, saas: P() === 'saas' };
    });
  };
  // two heartbeats: a frequent customer who went quiet and a slow one that is fine
  SO.heartbeats = function () {
    return memo('beats', () => {
      if (P() === 'saas') {
        const live = D.customers.filter(c => c.churned === null && c.usage && c.sz >= 1);
        const n = 36, u3 = c => (c.usage[n - 1] + c.usage[n - 2] + c.usage[n - 3]) / 3;
        const fall = live.filter(c => u3(c) < State.a('uRisk')).sort((a, b) => (b.usage[n - 9] - u3(b)) - (a.usage[n - 9] - u3(a)))[0];
        const fine = live.filter(c => u3(c) > .8).sort((a, b) => b.arr - a.arr)[0];
        return { saas: true, list: [fall, fine].filter(Boolean).map(c => ({ id: c.id, usage: c.usage.slice(12) })) };
      }
      const days = new Map(), L = D.lines, from = D.meta.today - 365;
      for (let i = D.monthStart[23]; i < D.lines.n; i++) { if (!L.first[i] || L.day[i] < from) continue; const c = L.cust[i]; if (!days.has(c)) days.set(c, []); const a = days.get(c); if (a[a.length - 1] !== L.day[i]) a.push(L.day[i]); }
      const v = SO.custValue(), kap = State.a('kappa');
      const cand = D.customers.filter(c => c.status !== 'lost' && c.cadence && days.has(c.id) && v[c.id] > 0);
      const inWin = c => days.get(c.id).filter(d => d >= D.meta.today - 180).length;
      const x = cand.filter(c => c.daysSince > kap * c.cadence && c.daysSince <= 120 && inWin(c) >= 3).sort((a, b) => v[b.id] - v[a.id])[0] || cand.filter(c => c.daysSince > kap * c.cadence && days.get(c.id).length >= 3).sort((a, b) => a.cadence - b.cadence || v[b.id] - v[a.id])[0];
      const y = x && cand.filter(c => c.cadence >= Math.max(28, x.cadence * 1.8) && c.daysSince < c.cadence && c.daysSince > x.cadence && days.get(c.id).length >= 2).sort((a, b) => v[b.id] - v[a.id])[0];
      return { saas: false, today: D.meta.today, from, list: [x, y].filter(Boolean).map(c => ({ id: c.id, days: days.get(c.id), g: c.cadence, s: c.daysSince })) };
    });
  };

  // cohorts by first year, share still buying in each later 12-month window
  SO.cohorts = function () {
    return memo('cohorts', () => {
      const W = [[0, 11], [12, 23], [24, 35]], act = W.map(w => SO.custRev(w[0], w[1]));
      const rows = [{ k: 'base', y0: -1, members: D.customers.filter(c => c.acquired < 0 && act[0][c.id] > 0).map(c => c.id) }]
        .concat(W.map((w, i) => ({ k: 'y' + i, y0: i, members: D.customers.filter(c => c.acquired >= w[0] && c.acquired <= w[1] && act[i][c.id] > 0).map(c => c.id) })));
      rows.forEach(r => { const s0 = Math.max(0, r.y0); r.n = r.members.length; r.share = W.map((w, i) => i < s0 ? null : r.n ? r.members.filter(c => act[i][c] > 0).length / r.n : null); r.start = Math.max(0, r.y0); });
      return { rows, windows: W };
    });
  };
  // yearly retention of the existing base and the average margin of an active customer
  SO.retention = function () {
    return memo('ret', () => {
      const b = SO.bucket(), gm = SO.custGM(), v = SO.custValue();
      let g = 0, n = 0; for (let c = 0; c < gm.length; c++) if (v[c] > 0) { g += gm[c]; n++; }
      const gmPer = n ? g / n : 0;
      return { r: b.N0 ? (b.N0 - b.lost) / b.N0 : 0, kept: b.N0 - b.lost, N0: b.N0, gm: gmPer, n };
    });
  };
  SO.clv = (gm, r, delta, T) => { if (!T || T === Infinity) return gm / (1 + delta - r); let s = 0; for (let t = 1; t <= T; t++) s += gm * Math.pow(r, t - 1) / Math.pow(1 + delta, t); return s; };

  // RFM quintiles (5 = best) and simple action segments; not for subscriptions
  SO.rfm = function () {
    return memo('rfm', () => {
      if (P() === 'saas') return { applicable: false, why: 'na.rfmSaas' };
      const v = SO.custValue(), rows = D.customers.filter(c => v[c.id] > 0 && c.status !== 'lost' && c.daysSince != null).map(c => ({ id: c.id, r: c.daysSince, f: c.orders12 || 1, m: v[c.id] }));
      const q = (key, asc) => { const s = rows.slice().sort((a, b) => asc ? a[key] - b[key] : b[key] - a[key]); s.forEach((x, i) => { x[key + 'q'] = 5 - Math.floor(i * 5 / s.length); }); };
      q('r', true); q('f', false); q('m', false);
      rows.forEach(x => { const c = D.customers[x.id]; x.seg = x.rq >= 4 && x.fq >= 4 && x.mq >= 4 ? 'champ' : x.rq <= 2 && x.fq >= 4 && x.mq >= 4 ? 'slip' : x.rq >= 4 && x.fq <= 2 && c.acquired >= 24 ? 'newc' : x.rq <= 2 && x.fq <= 2 ? 'sleep' : 'core'; });
      const grid = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ n: 0, m: 0 })));
      rows.forEach(x => { const g = grid[5 - x.rq][x.fq - 1]; g.n++; g.m += x.m; });
      const segs = {}; rows.forEach(x => { const s = segs[x.seg] = segs[x.seg] || { n: 0, m: 0 }; s.n++; s.m += x.m; });
      return { applicable: true, rows, grid, segs };
    });
  };

  // ================================================================ chapter 6 · coverage and capacity
  const mainRole = () => memo('mainRole', () => { if (P() === 'projects') return 'regional'; const n = {}; D.reps.forEach(r => { if (CAP_ROLES.indexOf(r.role) >= 0 && r.left === null) n[r.role] = (n[r.role] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; });
  SO.mainRole = mainRole;
  SO.ownerOf = c => P() === 'saas' ? c.csm : c.rep;
  // travel hours per visit for a customer seen from a seller's home cell
  SO.theta = (c, home) => { if (P() === 'saas') return 0; const rf = State.a('roadFactor') / 1.3; const base = P() === 'projects' ? .8 * (1 + D.geo.cells[c.cell].terrain) : .25 + .35 * SOGeo.driveH(D.geo, c.cell, home); return base * rf; };
  // visits in the last 12 months by customer-facing sellers (no phone calls)
  SO.custVisits = () => memo('cvis', () => { const A = D.activities, v = new Float32Array(D.customers.length), cap = new Uint8Array(256); D.reps.forEach(r => { if (CAP_ROLES.indexOf(r.role) >= 0) cap[r.id] = 1; }); for (let i = 0; i < A.n; i++) { if (A.type[i] === 1 || A.cust[i] === 65535 || !cap[A.rep[i]] || A.month[i] < 24) continue; v[A.cust[i]] += A.n_[i]; } return v; });
  // full cost of one visit: seller hours at their hourly cost + travel cost
  SO.cVisit = theta => State.a('repCost') / (State.a('h') * State.a('u')) * (State.a('tau') + theta) + State.a('cTravel');
  SO.rampF = t => t <= 0 ? 0 : 1 - Math.exp(-t / State.a('rampTau'));
  SO.rampLoss = (tau, months) => { months = months || 12; return months - tau * (1 - Math.exp(-months / tau)); };

  // workload → headcount by ABC class
  SO.capacity = function (vis) {
    const abc = SO.abc(), v = SO.custVisits(), tau = State.a('tau'), cls = abc.cls;
    const by = [0, 1, 2].map(k => ({ k, n: 0, v: 0, th: 0 }));
    D.customers.forEach(c => { const k = cls[c.id]; if (k < 0) return; const b = by[k]; b.n++; b.v += v[c.id]; b.th += c.travel != null && P() !== 'saas' ? c.travel * State.a('roadFactor') / 1.3 : (P() === 'projects' ? SO.theta(c) : 0); });
    by.forEach(b => { b.vNow = b.n ? b.v / b.n : 0; b.theta = b.n ? b.th / b.n : 0; b.vPlan = vis ? vis[b.k] : b.vNow; b.H = b.n * b.vPlan * (tau + b.theta); });
    const Hreq = sum(by, b => b.H), per = State.a('h') * State.a('u'), need = Hreq / per;
    const reps = D.reps.filter(r => CAP_ROLES.indexOf(r.role) >= 0 && r.hired <= 35 && (r.left === null || r.left > 35));
    const neff = sum(reps, r => r.hired < 0 ? 1 : SO.rampF(35 - r.hired + 1)), newOnes = reps.filter(r => r.hired >= 24).length;
    return { by, Hreq, per, need, nreps: Math.ceil(need - 1e-9), head: reps.length, neff, newOnes, tau };
  };

  // visit response: R(v) = A + K·(1 − e^(−b·v)), estimated on large customers from natural variation in visits
  // (vacancies, new sellers ramping up, sellers who visit more or less). SaaS / Projects: b is an assumption.
  SO.response = function () {
    return memo('resp', () => {
      if (P() !== 'distribution') return { est: false, b: State.a('bResp'), why: 'na.respEst' };
      const A = D.activities, nC = D.customers.length, V = new Float32Array(nC * M), cm = D.cube.custMonth;
      for (let i = 0; i < A.n; i++) { if (A.type[i] !== 0 || A.cust[i] === 65535) continue; V[A.cust[i] * M + A.month[i]] += A.n_[i]; }
      const alive = D.customers.filter(c => c.acquired < 0 && c.churned === null && c.sz >= 2);
      const s = new Float64Array(M); alive.forEach(c => { for (let m = 0; m < M; m++) s[m] += cm[c.id * M + m]; }); const sm = sum(Array.from(s)) / M; for (let m = 0; m < M; m++) s[m] /= sm;
      const pts = [[], []];
      alive.forEach(c => { let tot = 0; for (let m = 0; m < M; m++) tot += cm[c.id * M + m] / s[m]; const mu = tot / M; if (!mu) return; for (let m = 2; m < M; m++) pts[c.sz - 2].push([(V[c.id * M + m - 2] + V[c.id * M + m - 1] + V[c.id * M + m]) * 4, cm[c.id * M + m] / s[m] / mu]); });
      const fit = P_ => { let best = null; for (let b = .02; b <= .8001; b += .005) { let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; P_.forEach(([v, y]) => { const x = 1 - Math.exp(-b * v); n++; sx += x; sy += y; sxx += x * x; sxy += x * y; }); const K = (n * sxy - sx * sy) / (n * sxx - sx * sx), A0 = (sy - K * sx) / n; let e = 0; P_.forEach(([v, y]) => { const r = y - A0 - K * (1 - Math.exp(-b * v)); e += r * r; }); if (!best || e < best.e) best = { b, A: A0, K, e, n }; } return best; };
      const f = pts.map(fit), n = f[0].n + f[1].n, b = (f[0].b * f[0].n + f[1].b * f[1].n) / n, K = (f[0].K * f[0].n + f[1].K * f[1].n) / n, A0 = (f[0].A * f[0].n + f[1].A * f[1].n) / n;
      // binned points for the chart (all large customers together)
      const bins = []; pts[0].concat(pts[1]).forEach(([v, y]) => { const k = Math.min(12, Math.round(v / 4)); const x = bins[k] = bins[k] || { v: 0, y: 0, n: 0 }; x.v += v; x.y += y; x.n++; });
      const tb = alive.reduce((a, c) => a + D.truth.b[c.segment], 0) / alive.length;
      return { est: true, b, K, A: A0, bySize: f.map((x, i) => ({ sz: i + 2, b: x.b, K: x.K, A: x.A, n: x.n })), bins: bins.filter(Boolean).map(x => ({ v: x.v / x.n, y: x.y / x.n, n: x.n })), n, truthB: tb, customers: alive.length };
    });
  };
  SO.vStarOf = (a, b, m, c) => { const x = a * b * m / c; return x <= 1 ? 0 : Math.log(x) / b; };
  // optimal visits for every active customer, and how today’s visits compare
  SO.visitPlan = function () {
    return memo('vplan|' + JSON.stringify(State.assume), () => {
      const rsp = SO.response(), v = SO.custVisits(), val = SO.custValue(), gm = SO.custGM(), w = SO.wallet(), gap = new Float64Array(D.customers.length);
      w.rows.forEach(r => gap[r.id] = r.gap);
      const role = mainRole(), tau = State.a('tau');
      const rows = [];
      D.customers.forEach(c => {
        const r = D.reps[SO.ownerOf(c)]; if (!r || r.role !== role || val[c.id] <= 0) return;
        const th = SO.theta(c, r.home), cost = SO.cVisit(th), m = Math.min(.95, Math.max(.05, gm[c.id] / val[c.id]));
        const a = rsp.est ? rsp.K * val[c.id] : gap[c.id];
        const vs = SO.vStarOf(a, rsp.b, m, cost);
        rows.push({ id: c.id, v: v[c.id], vs, a, m, cost, th, hNow: v[c.id] * (tau + th), hOpt: vs * (tau + th), sz: c.sz });
      });
      const over = rows.filter(r => r.v > Math.max(2, r.vs * 1.5)), under = rows.filter(r => r.vs > 2 && r.v < r.vs * .5), dig = rows.filter(r => r.vs === 0);
      return { rows, over: over.length, under: under.length, digital: dig.length, hNow: sum(rows, r => r.hNow), hOpt: sum(rows, r => r.hOpt), b: rsp.b };
    });
  };

  // territories: hex cells assigned to sellers of the main role; balance of potential (Ω) and workload (H) and disruption D
  SO.terrBase = function () {
    return memo('terrBase', () => {
      const role = mainRole(), w = SO.wallet(), vp = SO.visitPlan(), W = new Float64Array(D.customers.length), vs = new Float64Array(D.customers.length);
      w.rows.forEach(r => W[r.id] = r.W); vp.rows.forEach(r => vs[r.id] = r.vs);
      const reps = D.reps.filter(r => r.role === role && r.left === null && r.hired <= 35);
      const repIdx = new Map(reps.map((r, i) => [r.id, i]));
      const cellCust = D.geo.cells.map(() => []), vote = D.geo.cells.map(() => new Map());
      D.customers.forEach(c => { const o = SO.ownerOf(c); if (!repIdx.has(o) || SO.custValue()[c.id] <= 0) return; cellCust[c.cell].push(c.id); const m = vote[c.cell]; m.set(o, (m.get(o) || 0) + 1); });
      const owner = new Int16Array(D.geo.cells.length).fill(-1);
      vote.forEach((m, k) => { let best = -1, bn = 0; m.forEach((n, r) => { if (n > bn) { bn = n; best = r; } }); if (best >= 0) owner[k] = repIdx.get(best); });
      const g = D.geo, nb = g.cells.map(() => []);
      g.cells.forEach(a => g.cells.forEach(b => { if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < g.hexR * 1.9) { nb[a.id].push(b.id); nb[b.id].push(a.id); } }));
      return { role, reps, owner, cellCust, nb, W, vs };
    });
  };
  SO.terrEval = function (owner) {
    const T = SO.terrBase(), tau = State.a('tau'), nR = T.reps.length, Om = new Float64Array(nR), H = new Float64Array(nR);
    let moved = 0, total = 0;
    owner.forEach((r, k) => { if (r < 0) return; const rep = T.reps[r]; T.cellCust[k].forEach(c => { const cu = D.customers[c]; Om[r] += T.W[c]; H[r] += T.vs[c] * (tau + SO.theta(cu, rep.home)); total++; if (r !== T.owner[k]) moved++; }); });
    const cv = a => { const v = Array.from(a), mu = sum(v) / v.length; return mu ? Math.sqrt(sum(v, x => (x - mu) * (x - mu)) / v.length) / mu : 0; };
    return { Om, H, cvO: cv(Om), cvH: cv(H), D: total ? moved / total : 0, moved, total };
  };
  // local search: move boundary cells to a neighbouring seller while it lowers max(CV_Ω, CV_H) and keeps D ≤ 1 − keepShare
  SO.terrBalance = function (start, maxMoves) {
    const T = SO.terrBase(), own = Int16Array.from(start), dMax = 1 - State.a('keepShare'), tau = State.a('tau');
    const nR = T.reps.length, Om = new Float64Array(nR), H = new Float64Array(nR), cnt = new Int32Array(nR);
    const cellO = new Float64Array(own.length), cache = new Map();
    // per cell and seller: workload depends on the seller's home; moved count depends on the original seller (cached)
    const cellLoad = (k, r) => { const key = k * 512 + r; let x = cache.get(key); if (x) return x; const rep = T.reps[r]; let h = 0, mv = 0; T.cellCust[k].forEach(c => { h += T.vs[c] * (tau + SO.theta(D.customers[c], rep.home)); }); if (r !== T.owner[k]) mv = T.cellCust[k].length; x = { h, mv }; cache.set(key, x); return x; };
    let moved = 0, total = 0;
    own.forEach((r, k) => { if (r < 0) return; T.cellCust[k].forEach(c => { cellO[k] += T.W[c]; }); const l = cellLoad(k, r); Om[r] += cellO[k]; H[r] += l.h; cnt[r]++; moved += l.mv; total += T.cellCust[k].length; });
    const cv = a => { let s = 0, s2 = 0; for (let i = 0; i < a.length; i++) { s += a[i]; s2 += a[i] * a[i]; } const mu = s / a.length; return mu ? Math.sqrt(Math.max(0, s2 / a.length - mu * mu)) / mu : 0; };
    let obj = Math.max(cv(Om), cv(H)), steps = 0;
    for (; steps < (maxMoves || 300); steps++) {
      let best = null;
      for (let k = 0; k < own.length; k++) {
        const r = own[k]; if (r < 0 || cnt[r] <= 1 || !T.cellCust[k].length) continue;
        const seen = new Set();
        T.nb[k].forEach(j => { const r2 = own[j]; if (r2 < 0 || r2 === r || seen.has(r2)) return; seen.add(r2);
          const a = cellLoad(k, r), b = cellLoad(k, r2), mv = moved - a.mv + b.mv; if (mv / total > dMax) return;
          Om[r] -= cellO[k]; Om[r2] += cellO[k]; H[r] -= a.h; H[r2] += b.h;
          const o = Math.max(cv(Om), cv(H));
          Om[r] += cellO[k]; Om[r2] -= cellO[k]; H[r] += a.h; H[r2] -= b.h;
          if (o < obj - 1e-6 && (!best || o < best.o)) best = { k, r, r2, o, a, b, mv };
        });
      }
      if (!best) break;
      own[best.k] = best.r2; Om[best.r] -= cellO[best.k]; Om[best.r2] += cellO[best.k]; H[best.r] -= best.a.h; H[best.r2] += best.b.h; cnt[best.r]--; cnt[best.r2]++; moved = best.mv; obj = best.o;
    }
    return { owner: own, steps };
  };
  SO.terrSaved = () => { const s = State.LS.get('terr.' + P()); const T = SO.terrBase(); return s && s.length === T.owner.length ? Int16Array.from(s) : null; };

  // ================================================================ chapter 7 · targets and incentives
  SO.planGrowth = () => { const g = D.budget.growth[1]; return Array.isArray(g) ? (g[0] + g[1]) / 2 : g; };
  // blended quota for next year: total × buffer × [α·history share + (1−α)·potential share] × ramp, renormalised
  SO.quota = function ({ alpha, buffer, owner } = {}) {
    alpha = alpha == null ? State.a('alpha') : alpha; buffer = buffer == null ? State.a('buffer') : buffer;
    const T = SO.terrBase(), own = owner || SO.terrSaved() || T.owner, ev = SO.terrEval(own), v = SO.custValue(), nR = T.reps.length;
    const hist = new Float64Array(nR); own.forEach((r, k) => { if (r < 0) return; T.cellCust[k].forEach(c => hist[r] += v[c]); });
    const sh = sum(Array.from(hist)), so = sum(Array.from(ev.Om)), g = SO.planGrowth(), pool = sh * g;
    const rows = T.reps.map((rep, r) => { const rho = rep.hired < 0 ? 1 : SO.rampF(42 - rep.hired); return { rep: rep.id, r, hist: hist[r], Om: ev.Om[r], hs: sh ? hist[r] / sh : 0, ps: so ? ev.Om[r] / so : 0, rho }; });
    rows.forEach(x => { x.w = (alpha * x.hs + (1 - alpha) * x.ps) * x.rho; });
    const sw = sum(rows, x => x.w); rows.forEach(x => { x.Q = sw ? pool * buffer * x.w / sw : 0; x.dQ = x.hist ? x.Q / x.hist - 1 : null; });
    return { rows, pool, buffer, alpha, g, sum: sum(rows, x => x.Q), hist: sh };
  };
  // this year's attainment against the seller budget; is it linked to how rich the territory is?
  SO.attainment = function () {
    return memo('attain', () => {
      const [a1, b1] = per('ytd'), T = SO.terrBase(), ev = SO.terrEval(SO.terrSaved() || T.owner), omOf = new Map(T.reps.map((r, i) => [r.id, ev.Om[i]]));
      const gmR = new Float64Array(D.reps.length); { const L = D.lines; for (let i = D.monthStart[a1]; i < D.monthStart[b1 + 1]; i++) if (L.rep[i] !== 255) gmR[L.rep[i]] += L.net[i] - L.cost[i]; }
      const rows = [];
      D.reps.forEach(r => { if (!repOk(r) || r.left !== null) return; let act = 0, bud = 0; for (let m = a1; m <= b1; m++) { act += D.cube.repMonth[r.id * M + m]; bud += D.budget.rep[r.id * 37 + m]; } if (bud < 1000) return; rows.push({ rep: r.id, act, bud, A: act / bud, gm: gmR[r.id], m: act ? gmR[r.id] / act : 0, Om: omOf.has(r.id) ? omOf.get(r.id) : null }); });
      const withOm = rows.filter(x => x.Om != null), mo = withOm.length ? sum(withOm, x => x.Om) / withOm.length : 0;
      const corr = (xs, ys) => { const n = xs.length; if (n < 3) return 0; const mx = sum(xs) / n, my = sum(ys) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; } return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0; };
      const tot = rows.reduce((a, x) => (a.act += x.act, a.gm += x.gm, a), { act: 0, gm: 0 });
      return { rows, n: rows.length, k: rows.filter(x => x.A >= 1).length, share: rows.length ? rows.filter(x => x.A >= 1).length / rows.length : 0, corr: corr(withOm.map(x => x.A), withOm.map(x => x.Om / mo)), nCorr: withOm.length, mAvg: tot.act ? tot.gm / tot.act : 0 };
    });
  };
  // payout curve: share of target variable pay at attainment A
  SO.payoutF = (A, p) => { const { A0, pi0, lambda, Ac } = p || { A0: State.a('A0'), pi0: State.a('pi0'), lambda: State.a('lambda'), Ac: State.a('Ac') };
    if (A < A0) return 0; if (A < 1) return pi0 + (1 - pi0) * (A - A0) / (1 - A0); if (A < Ac) return 1 + lambda * (A - 1); return 1 + lambda * (Ac - 1) + .5 * (A - Ac); };
  SO.payouts = function (p, { marginMult = false, V } = {}) {
    const at = SO.attainment(), Vv = V == null ? State.a('varPay') : V, frac = (per('ytd')[1] - per('ytd')[0] + 1) / 12;
    const rows = at.rows.map(x => { const mm = marginMult && at.mAvg ? Math.min(1.25, Math.max(.75, x.m / at.mAvg)) : 1; return Object.assign({}, x, { f: SO.payoutF(x.A, p), mm, pay: Vv * frac * SO.payoutF(x.A, p) * mm }); });
    const o = SO.objective({ per: 'ytd' }), pay = sum(rows, x => x.pay), base = o.payroll;
    return { rows, pay, V: Vv, frac, cos: o.net ? (base + pay + o.travel) / o.net : 0, base, travel: o.travel, net: o.net, gm: o.gm };
  };

  // ================================================================ chapter 8 · pricing and margin
  // price waterfall per €100 of list price: invoice discount, promotions, free delivery, payment terms, year-end rebates
  SO.waterfall = function ({ size = null } = {}) {
    return memo('wf|' + size + '|' + JSON.stringify(State.assume), () => {
      const L = D.lines, P_ = P(), a = P_ === 'saas' ? 35 : 24, b = 35, k = P_ === 'saas' ? 12 : 1, nC = D.customers.length;
      const lst = new Float64Array(nC), net = new Float64Array(nC), npL = new Float64Array(nC), npN = new Float64Array(nC), pL = new Float64Array(nC), pN = new Float64Array(nC), ord = new Float64Array(nC);
      for (let i = D.monthStart[a]; i < D.monthStart[b + 1]; i++) { const c = L.cust[i]; if (size != null && D.customers[c].sz !== size) continue; lst[c] += L.list[i]; net[c] += L.net[i]; if (L.first[i]) ord[c]++; if (L.promo && L.promo[i]) { pL[c] += L.list[i]; pN[c] += L.net[i]; } else { npL[c] += L.list[i]; npN[c] += L.net[i]; } }
      let List = 0, Net = 0, promo = 0, deliv = 0, terms = 0, rebate = 0;
      const delta = State.a('delta');
      for (let c = 0; c < nC; c++) {
        if (!lst[c]) continue; List += lst[c]; Net += net[c];
        if (P_ === 'distribution') {
          const rnp = npL[c] ? npN[c] / npL[c] : 1; promo += Math.max(0, pL[c] * rnp - pN[c]);
          const cu = D.customers[c]; if (cu.freeDelivery) deliv += ord[c] * State.a('cDelivery'); terms += net[c] * (cu.payDays || 30) / 365 * delta; rebate += net[c] * (cu.rebate || 0);
        }
      }
      const inv = List - Net - promo, hidden = P_ === 'distribution' ? 0 : Net * State.a('hiddenPct');
      const steps = P_ === 'distribution'
        ? [{ k: 'invoice', v: inv, vis: true }, { k: 'promo', v: promo, vis: true }, { k: 'delivery', v: deliv, as: true }, { k: 'terms', v: terms, as: true }, { k: 'rebate', v: rebate }]
        : [{ k: 'invoice', v: inv, vis: true }, { k: 'hidden.' + P_, v: hidden, as: true }];
      const pocket = List - sum(steps, s => s.v);
      return { list: List * k, net: Net * k, pocket: pocket * k, steps: steps.map(s => Object.assign(s, { v: s.v * k })), leak: List ? 1 - pocket / List : 0, invoiceShare: List ? (inv + promo) / List : 0 };
    });
  };
  SO.breakEven = (d, m) => m > d ? d / (m - d) : Infinity;
  SO.priceRise = (p, m) => p / (m + p);
  // price corridors: realisation (net ÷ list) per line, grouped by category × customer type; flag lines below the 10th percentile
  SO.corridors = function () {
    return memo('corr', () => {
      const L = D.lines, P_ = P(), a = P_ === 'saas' ? 35 : 24, k = P_ === 'saas' ? 12 : 1, cat = new Uint8Array(D.products.length); D.products.forEach(p => cat[p.id] = P_ === 'saas' ? p.id : p.cat);
      const key = i => { const c = D.customers[L.cust[i]]; return cat[L.prod[i]] * 100 + (P_ === 'projects' ? 0 : c.segment) * 10 + c.sz; };
      const groups = new Map();
      for (let i = D.monthStart[a]; i < D.monthStart[36]; i++) { if (L.list[i] <= 0) continue; const g = key(i); let x = groups.get(g); if (!x) { x = { key: g, idx: [] }; groups.set(g, x); } x.idx.push(i); }
      const byRep = new Map(), byCust = new Map(), out = [];
      let leak = 0, flagged = 0, lines = 0, gainToQ10 = 0, listFlag = 0;
      groups.forEach(g => {
        if (g.idx.length < 20) return;
        const rs = g.idx.map(i => L.net[i] / L.list[i]).sort((x, y) => x - y), q = p => rs[Math.min(rs.length - 1, Math.floor(p * rs.length))];
        const q10 = q(.1), med = q(.5), q90 = q(.9); let gl = 0, gf = 0, gList = 0, gNet = 0;
        g.idx.forEach(i => { const r = L.net[i] / L.list[i]; gList += L.list[i]; gNet += L.net[i]; lines++; if (r < q10) { const lk = (med - r) * L.list[i] * k; gl += lk; gf++; flagged++; listFlag += L.list[i] * k; gainToQ10 += (q10 - r) * L.list[i] * k; const rp = L.rep[i]; byRep.set(rp, (byRep.get(rp) || 0) + lk); byCust.set(L.cust[i], (byCust.get(L.cust[i]) || 0) + lk); } });
        leak += gl;
        out.push({ key: g.key, cat: Math.floor(g.key / 100), seg: Math.floor(g.key / 10) % 10, sz: g.key % 10, n: g.idx.length, q10, med, q90, real: gNet / gList, leak: gl, flagged: gf, list: gList * k });
      });
      out.sort((x, y) => y.leak - x.leak);
      return { groups: out, leak, flagged, lines, share: lines ? flagged / lines : 0, gainToQ10, listFlag,
        byRep: [...byRep.entries()].filter(([r]) => D.reps[r]).map(([rep, v]) => ({ rep, v })).sort((x, y) => y.v - x.v),
        byCust: [...byCust.entries()].map(([cust, v]) => ({ cust, v })).sort((x, y) => y.v - x.v) };
    });
  };
  // one corridor in detail: average realisation per customer in the largest group
  SO.corridorDots = function (gkey) {
    const C = SO.corridors(), g = C.groups.find(x => x.key === gkey) || C.groups.slice().sort((x, y) => y.list - x.list)[0];
    const L = D.lines, P_ = P(), a = P_ === 'saas' ? 35 : 24, cat = new Uint8Array(D.products.length); D.products.forEach(p => cat[p.id] = P_ === 'saas' ? p.id : p.cat);
    const idx = [];
    for (let i = D.monthStart[a]; i < D.monthStart[36]; i++) { if (L.list[i] <= 0) continue; const c = D.customers[L.cust[i]]; const k = cat[L.prod[i]] * 100 + (P_ === 'projects' ? 0 : c.segment) * 10 + c.sz; if (k === g.key) idx.push(i); }
    const step = Math.max(1, Math.ceil(idx.length / 400));
    return { g, n: idx.length, dots: idx.filter((_, j) => j % step === 0).map(i => ({ cust: L.cust[i], r: L.net[i] / L.list[i], list: L.list[i] })) };
  };

  // ================================================================ chapter 9 · forecasting
  // calendar for the forecast horizon (months 36..47): working days estimated from weekdays and the holiday pattern seen
  SO.calendar = function () {
    return memo('cal', () => {
      const mm = D.meta.months, avgWd = mm.slice(0, 36).reduce((s, x) => s + x.workdays, 0) / 36;
      const weekdays = (y, m) => { const n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); let w = 0; for (let k = 1; k <= n; k++) { const d = new Date(Date.UTC(y, m, k)).getUTCDay(); if (d && d !== 6) w++; } return w; };
      const hol = new Array(12).fill(0), cnt = new Array(12).fill(0);
      mm.slice(0, 36).forEach(x => { hol[x.m] += weekdays(x.y, x.m) - x.workdays; cnt[x.m]++; });
      const out = [];
      for (let t = 0; t < 48; t++) { const y = 2023 + Math.floor((11 + t) / 12), m = (11 + t) % 12; const wd = t < 36 ? mm[t].workdays : Math.round(weekdays(y, m) - hol[m] / Math.max(1, cnt[m])); out.push({ t, y, m, wd, wdF: wd / avgWd }); }
      return out;
    });
  };
  // the run-rate engine: series per month (D: repeat orders; S: subscription billing; P: service and parts)
  SO.runRate = () => memo('rr', () => { const k = D.cube.kindMonth, out = new Float64Array(M); for (let m = 0; m < M; m++) out[m] = P() === 'distribution' ? k[m] : P() === 'saas' ? D.cube.total[m] : k[2 * M + m] + k[3 * M + m]; return out; });
  SO.projectPart = () => memo('pp', () => { const out = new Float64Array(M); for (let m = 0; m < M; m++) out[m] = D.cube.total[m] - SO.runRate()[m]; return out; });
  // fit level + trend on deseasonalised, working-day-adjusted data; seasonal index from ratios to a centred 12-month mean
  SO.fitRunRate = function (upTo) {
    const y = SO.runRate(), cal = SO.calendar(), n = upTo + 1, adj = Array.from({ length: n }, (_, m) => y[m] / cal[m].wdF);
    const ratio = new Array(12).fill(0), rc = new Array(12).fill(0);
    for (let m = 6; m + 6 < n; m++) { let s = 0; for (let k = m - 6; k <= m + 6; k++) s += (k === m - 6 || k === m + 6 ? .5 : 1) * adj[k]; const cma = s / 12; if (cma > 0) { ratio[cal[m].m] += adj[m] / cma; rc[cal[m].m]++; } }
    let S = ratio.map((r, i) => rc[i] ? r / rc[i] : 1); const ms = S.reduce((a, b) => a + b, 0) / 12; S = S.map(x => x / ms);
    const from = Math.max(0, n - 24), xs = [], zs = []; for (let m = from; m < n; m++) { xs.push(m); zs.push(adj[m] / S[cal[m].m]); }
    const mx = sum(xs) / xs.length, mz = sum(zs) / zs.length; let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (zs[i] - mz); sxx += (x - mx) ** 2; });
    const b = sxx ? sxy / sxx : 0, a = mz - b * mx;
    return { a, b, S, f: t => Math.max(0, (a + b * t) * S[cal[t].m] * cal[t].wdF) };
  };
  // the project engine: open opportunities, probability × amount, in their expected close month (only what is in the funnel)
  SO.pipeByMonth = function () {
    return memo('pbm', () => { const out = new Float64Array(48); D.opps.forEach(o => { if (o.status !== 'open') return; const t = Math.max(36, Math.min(47, o.expClose)); const v = (o.prob || .3) * o.value; if (P() === 'saas') { for (let k = t + 1; k < 48; k++) out[k] += v / 12; } else out[t] += v; }); return out; });
  };
  SO.forecast = function () {
    return memo('fc', () => {
      const fit = SO.fitRunRate(35), bt = SO.backtest(), pipe = SO.pipeByMonth(), cal = SO.calendar(), rows = [];
      // projects not yet in the funnel: last year's monthly project revenue, phased in over one sales cycle (SaaS: the trend already carries new business)
      const pp = SO.projectPart(); let projAvg = 0; for (let m = 24; m < 36; m++) projAvg += pp[m] / 12;
      const Tc = Math.max(1, SO.pipeline().cyc / 30.4), e3f = t => P() === 'saas' ? 0 : projAvg * Math.min(1, (t - 35) / Tc);
      for (let t = 24; t < 48; t++) {
        const act = t < 36 ? D.cube.total[t] : null, e1 = t < 36 ? null : fit.f(t), e2 = t < 36 ? null : pipe[t], e3 = t < 36 ? null : e3f(t), plan = t <= 36 ? D.budget.total[t] : null;
        rows.push({ t, y: cal[t].y, m: cal[t].m, act, e1, e2, e3, fc: e1 == null ? null : e1 + e2 + e3, plan, wdF: cal[t].wdF, S: fit.S[cal[t].m] });
      }
      const next12 = rows.filter(r => r.fc != null), sumFc = sum(next12, r => r.fc), sumE1 = sum(next12, r => r.e1);
      return { rows, fit, band: bt.mape, sumFc, sumE1, shareE1: sumFc ? sumE1 / sumFc : 0, projAvg, Tc, last12: sum(rows.filter(r => r.t >= 24 && r.t < 36), r => r.act) };
    });
  };
  // backtest: fit on the first 24 months, forecast the last 12 without looking, compare with what happened (run-rate engine)
  SO.backtest = function () {
    return memo('bt', () => {
      const fit = SO.fitRunRate(23), y = SO.runRate(), rows = [];
      for (let t = 24; t < 36; t++) rows.push({ t, f: fit.f(t), a: y[t] });
      const ae = sum(rows, r => Math.abs(r.f - r.a)), A = sum(rows, r => r.a), e = sum(rows, r => r.f - r.a);
      return { rows, mape: sum(rows, r => Math.abs(r.f - r.a) / r.a) / rows.length, wmape: A ? ae / A : 0, bias: A ? e / A : 0, ae, A, e };
    });
  };
  // managers' monthly calls (synthetic, generated with a known bias)
  SO.mgrAccuracy = function () {
    return memo('mgr', () => {
      const mf = D.mgrForecast; return mf.managers.map((id, g) => { const errs = []; let ae = 0, e = 0, A = 0; for (let m = 24; m <= 35; m++) { const f = mf.forecast[g * M + m], a = mf.actual[g * M + m]; if (a <= 0) continue; errs.push((f - a) / a); ae += Math.abs(f - a); e += f - a; A += a; } return { rep: id, errs, mape: A ? ae / A : 0, bias: A ? e / A : 0, ae, e, A, truth: D.reps[id].fcBias }; }).filter(x => x.A > 0);
    });
  };
  // project funnel: coverage of the gap and sales velocity
  SO.pipeline = function () {
    return memo('pipe', () => {
      const open = D.opps.filter(o => o.status === 'open'), closed = D.opps.filter(o => o.closed != null && o.closed >= 24 && o.closed <= 35 && o.status !== 'open');
      const won = closed.filter(o => o.status === 'won'), w = closed.length ? won.length / closed.length : 0, Aw = won.length ? sum(won, o => o.value) / won.length : 0;
      const cyc = SO.median(won.filter(o => o.created != null).map(o => (o.closed - o.created) * 30.4)) || 30;
      const G = sum(won, o => o.value) / 4 * SO.planGrowth(), need = w ? G / w : 0, inQ = open.filter(o => o.expClose <= 38), pv = sum(inQ, o => o.value);
      const stages = {}; open.forEach(o => { const k = o.stage || 'lead'; const s = stages[k] = stages[k] || { n: 0, v: 0, p: 0 }; s.n++; s.v += o.value; s.p += (o.prob || 0) * o.value; });
      return { open: open.length, openQ: inQ.length, pvAll: sum(open, o => o.value), pv, w, Aw, cyc, G, need, cov: need ? pv / need : 0, vel: cyc ? open.length * w * Aw / cyc : 0, stages, wonN: won.length, closedN: closed.length };
    });
  };

  // ================================================================ chapter 10 · omnichannel
  // orders and revenue by channel, cost to serve and contribution per customer
  SO.channels = function () {
    return memo('chan|' + JSON.stringify(State.a('cChan')), () => {
      const cc = State.a('cChan'), nCh = D.channels.length, o = D.channels.map((k, i) => ({ k, i, orders: D.sumMonths(D.cube.chanMonthOrders, 24, 35, M, i), rev: D.sumMonths(D.cube.chanMonth, 24, 35, M, i), cost: cc[k] || 0 }));
      const to = sum(o, x => x.orders), tr = sum(o, x => x.rev); o.forEach(x => { x.oShare = to ? x.orders / to : 0; x.rShare = tr ? x.rev / tr : 0; });
      return { list: o.sort((a, b) => b.cost - a.cost), orders: to, rev: tr, nCh };
    });
  };
  SO.cts = function () {
    return memo('cts|' + JSON.stringify(State.assume), () => {
      const L = D.lines, nC = D.customers.length, nCh = D.channels.length, ord = new Float32Array(nC * nCh), cc = State.a('cChan'), cost = D.channels.map(k => cc[k] || 0);
      for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) if (L.first[i]) ord[L.cust[i] * nCh + L.chan[i]]++;
      const gm = SO.custGM(), v = SO.custVisits(), val = SO.custValue(), rows = [];
      D.customers.forEach(c => { if (val[c.id] <= 0) return; let chan = 0, n = 0; for (let k = 0; k < nCh; k++) { chan += ord[c.id * nCh + k] * cost[k]; n += ord[c.id * nCh + k]; } const r = D.reps[SO.ownerOf(c)], th = r && P() !== 'saas' ? SO.theta(c, r.home) : 0; const visit = v[c.id] * SO.cVisit(th); rows.push({ id: c.id, gm: gm[c.id], chan, visit, cts: chan + visit, contrib: gm[c.id] - chan - visit, orders: n, visits: v[c.id], sz: c.sz }); });
      return { rows, neg: rows.filter(r => r.contrib < 0), ordByCust: ord };
    });
  };
  // multichannel uplift: raw (everyone) against matched (same segment and size)
  SO.multichannel = function () {
    return memo('multi', () => {
      const v = SO.custValue(), cells = new Map(), raw = [0, 0, 0, 0].map(() => ({ s: 0, n: 0 }));
      D.customers.forEach(c => { if (v[c.id] <= 0) return; const k = Math.min(4, Math.max(1, (c.channels || []).length)) - 1; raw[k].s += v[c.id]; raw[k].n++; const key = c.segment + '|' + c.sz; const x = cells.get(key) || [0, 0, 0, 0].map(() => ({ s: 0, n: 0 })); x[k].s += v[c.id]; x[k].n++; cells.set(key, x); });
      const m = raw.map(x => x.n ? x.s / x.n : 0), rawIdx = m.map(x => m[0] ? x / m[0] : 0);
      const matched = [0, 1, 2, 3].map(k => { let num = 0, w = 0; cells.forEach(x => { if (!x[0].n || !x[k].n) return; num += (x[k].s / x[k].n) / (x[0].s / x[0].n) * x[k].n; w += x[k].n; }); return w ? num / w : 0; });
      // the honest comparison: the same customers before and after they started ordering digitally, against similar ones who did not
      const ba = P() === 'projects' ? { applicable: false, why: 'na.multiP' } : SO.did({ field: 'digitalSince', kind: null });
      return { raw: rawIdx, matched, n: raw.map(x => x.n), ba };
    });
  };
  // the planted programme: event study around adoption, treated against matched controls
  SO.didSeries = function () {
    return memo('dids', () => {
      const d = SO.did(); if (!d.applicable) return d;
      const t = D.truth.did, field = t.field, kind = t.kind === undefined ? null : t.kind, nC = D.customers.length, pre = 6, post = 6;
      let Y = D.cube.custMonth; if (kind !== null) { Y = new Float64Array(nC * M); const L = D.lines; for (let i = 0; i < L.n; i++) if (L.kind[i] === kind) Y[L.cust[i] * M + L.month[i]] += L.net[i]; }
      const ctrl = new Map(); D.customers.forEach(c => { if (c[field] !== null) return; const k = c.segment + '|' + c.size; if (!ctrl.has(k)) ctrl.set(k, []); ctrl.get(k).push(c); });
      const T = new Array(13).fill(0), C = new Array(13).fill(0); let n = 0, pre1 = 0, preM = 0, sB = 0, sCB = 0;
      D.customers.forEach(c => { const t0 = c[field]; if (t0 === null || t0 - pre < 0 || t0 + post > 35 || c.acquired >= t0 - pre || (c.churned !== null && c.churned <= t0 + post)) return;
        let base = 0; for (let m = t0 - pre; m < t0; m++) base += Y[c.id * M + m]; base /= pre; if (base <= 0) return;
        const cs = (ctrl.get(c.segment + '|' + c.size) || []).filter(x => x.acquired < t0 - pre && (x.churned === null || x.churned > t0 + post)); if (cs.length < 5) return;
        let cb = 0; cs.forEach(x => { for (let m = t0 - pre; m < t0; m++) cb += Y[x.id * M + m]; }); cb /= pre * cs.length; if (cb <= 0) return;
        // revenue-weighted (ratio of sums), so a few small customers cannot dominate the picture
        for (let e = -pre; e <= post; e++) { T[e + pre] += Y[c.id * M + t0 + e]; let s = 0; cs.forEach(x => s += Y[x.id * M + t0 + e]); C[e + pre] += s / cs.length * base / cb; }
        sB += base; n++; pre1 += base; preM += base; });
      return Object.assign({}, d, { T: T.map(x => sB ? x / sB : 0), C: C.map(x => sB ? x / sB : 0), nSeries: n, preMonthly: n ? pre1 / n : 0, label: t.label });
    });
  };
  SO.autoReplPayback = (extraGmMonth, setup, fee) => extraGmMonth > fee ? setup / (extraGmMonth - fee) : Infinity;
  SO.rop = (d, L_, z, sd) => d * L_ + z * sd * Math.sqrt(L_);
  SO.eoq = (Dy, K, H) => H > 0 ? Math.sqrt(2 * Dy * K / H) : 0;

  // ================================================================ chapter 11 · KPIs, rhythm, tools
  // last order day before a given day and whether the customer ordered after it (from order lines)
  const orderDays = () => memo('odays', () => { const L = D.lines, n = D.customers.length, days = D.customers.map(() => []); for (let i = 0; i < L.n; i++) if (L.first[i]) { const a = days[L.cust[i]]; if (a[a.length - 1] !== L.day[i]) a.push(L.day[i]); } return days; });
  // quiet customers three months ago: how many came back (the "save rate" of a weekly at-risk list)
  SO.saveRate = function () {
    return memo('save|' + State.a('kappa') + '|' + State.a('uRisk'), () => {
      const T0 = D.meta.months[33].start - 1, kap = State.a('kappa'); let atRisk = 0, saved = 0, value = 0;
      if (P() === 'saas') {
        D.customers.forEach(c => { if (!c.usage || c.acquired > 29 || (c.churned !== null && c.churned <= 32)) return; const u = (c.usage[30] + c.usage[31] + c.usage[32]) / 3; if (u < State.a('uRisk')) { atRisk++; if (c.churned === null) { saved++; value += c.arr || 0; } } });
      } else {
        const od = orderDays(); D.customers.forEach(c => { if (!c.cadence) return; const d = od[c.id]; let last = -1, after = false; for (const x of d) { if (x <= T0) last = x; else after = true; } if (last < 0 || T0 - last > 365) return; if (T0 - last > kap * c.cadence) { atRisk++; if (after) { saved++; value += c.rev12; } } });
      }
      return { atRisk, saved, rate: atRisk ? saved / atRisk : 0, value };
    });
  };
  // share of customer-facing hours actually spent with customers (measured from visits and the map)
  SO.uMeasured = function () {
    return memo('umeas|' + JSON.stringify(State.assume), () => {
      const role = mainRole(), reps = D.reps.filter(r => r.role === role && r.left === null && r.hired <= 24), ids = new Set(reps.map(r => r.id)), A = D.activities, tau = State.a('tau');
      let v = 0, th = 0; for (let i = 0; i < A.n; i++) { if (A.month[i] < 24 || A.type[i] === 1 || !ids.has(A.rep[i]) || A.cust[i] === 65535) continue; v += A.n_[i]; th += A.n_[i] * SO.theta(D.customers[A.cust[i]], D.reps[A.rep[i]].home); }
      const n = Math.max(1, reps.length), h = State.a('h');
      return { u: v * tau / n / h, drive: th / n / h, visits: v / n, n, hCust: v * tau / n, h };
    });
  };
  // the windscreen (leading: act on it) and the rear-view mirror (lagging: judge by it)
  SO.windscreen = function () {
    return memo('ws|' + JSON.stringify(State.assume), () => {
      const b = SO.bucket(), r = SO.atRisk(), act = b.N1, sv = SO.saveRate(), id = SO.identity(), w = SO.wallet(), cv = SO.custVisits();
      const gapTop = new Set(w.rows.slice().sort((x, y) => y.gap - x.gap).slice(0, Math.ceil(w.rows.length / 4)).map(x => x.id)); let vg = 0, vt = 0; for (let c = 0; c < cv.length; c++) { vt += cv[c]; if (gapTop.has(c)) vg += cv[c]; }
      const t = D.truth.did, prog = D.customers.filter(c => c[t.field] != null && c.churned === null).length;
      const ch = SO.channels(), dig = ch.list.filter(x => ['eshop', 'app', 'edi', 'autoRepl', 'selfServe', 'portal'].indexOf(x.k) >= 0), digOrd = sum(dig, x => x.orders);
      const f2 = id.factors[1], at = SO.attainment(), wf = SO.waterfall();
      let gm = 0, rv = 0; for (let m = 24; m <= 35; m++) { gm += D.cube.totalGM[m]; rv += D.cube.total[m]; }
      return {
        lead: [
          { k: 'newCust', v: b.nw + b.ret, unit: 'int', fid: 'bucket', inputs: { N0: b.N0, Nw: b.nw, Rt: b.ret, Lo: b.lost } },
          { k: 'gapVisits', v: vt ? vg / vt : 0, unit: 'pct', fid: 'share', inputs: { x: vg, n: vt } },
          { k: 'rhythm', v: act ? 1 - r.n / act : 0, unit: 'pct', fid: 'share', inputs: { x: act - r.n, n: act } },
          { k: 'saved', v: sv.rate, unit: 'pct', fid: 'saveRate', inputs: { s: sv.saved, n: sv.atRisk } },
          { k: 'programme', v: prog, unit: 'int', fid: 'share', inputs: { x: prog, n: act } },
          { k: 'digital', v: ch.orders ? digOrd / ch.orders : 0, unit: 'pct', fid: 'share', inputs: { x: digOrd, n: ch.orders } },
          { k: 'depth', v: f2.v1, d: f2.d, unit: f2.unit === 'eur2' ? 'eur' : f2.unit, fid: f2.fid, inputs: f2.inputs1 }
        ],
        lag: [
          { k: 'revenue', v: id.R1, d: id.d, unit: 'eurK', fid: id.fid, inputs: Object.fromEntries(id.factors.map((x, i) => [id.fid === 'revId' ? 'NfLv'[i] : id.fid === 'arrId' ? 'Nsp'[i] : ['Nw', 'A', 'Rs'][i], x.v1])) },
          { k: 'margin', v: rv ? gm / rv : 0, unit: 'pct', fid: 'gmPct', inputs: { GM: gm, R: rv } },
          { k: 'churn', v: b.lost, unit: 'int', fid: 'bucket', inputs: { N0: b.N0, Nw: b.nw, Rt: b.ret, Lo: b.lost }, good: -1 },
          { k: 'atTarget', v: at.share, unit: 'pct', fid: 'shareAtTarget', inputs: { k: at.k, n: at.n } },
          { k: 'realisation', v: wf.list ? wf.net / wf.list : 0, unit: 'pct', fid: 'priceReal', inputs: { R: wf.net, Lp: wf.list } }
        ]
      };
    });
  };
  // data quality on a deliberately damaged copy of the customer master (a share of fields blanked, deterministically)
  SO.dq = function (rate) {
    rate = rate == null ? State.a('dqCorrupt') : rate;
    return memo('dq|' + rate, () => {
      const fields = ['segment', 'size', 'driver', 'rep', 'region', 'channel'], wgt = [.6, .8, 1.7, 1.1, .4, 1.4], ws = sum(wgt) / wgt.length;
      const hsh = (a, b) => { let x = (a * 2654435761 ^ b * 40503 ^ 0x9e3779b9) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489909) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; };
      const v = SO.custValue(), act = D.customers.filter(c => v[c.id] > 0), N = act.length;
      const per = fields.map(() => 0); let revNoRep = 0, noWallet = 0, rv = 0;
      act.forEach(c => { fields.forEach((f, i) => { const bad = hsh(c.id, i + 1) < rate * wgt[i] / ws; if (!bad) per[i]++; else { if (f === 'rep') revNoRep += v[c.id]; if (f === 'driver') noWallet++; } }); rv += v[c.id]; });
      const valid = sum(per);
      return { fields: fields.map((f, i) => ({ k: f, valid: per[i], share: N ? per[i] / N : 0 })), N, F: fields.length, valid, dq: N ? valid / (N * fields.length) : 0, revNoRep, rv, revShare: rv ? revNoRep / rv : 0, noWallet, rate };
    });
  };
  // an automatic agenda for each meeting rhythm, built from the data
  SO.agenda = function (level) {
    const [a1, b1] = per('ytd'), last = 35;
    if (level === 'week') {
      const r = SO.atRisk(); let created = 0, cv = 0, won = 0, wv = 0, lost = 0; D.opps.forEach(o => { if (o.created === last) { created++; cv += o.value; } if (o.closed === last) { if (o.status === 'won') { won++; wv += o.value; } else if (o.status === 'lost') lost++; } });
      return [{ k: 'flash', act: D.cube.total[last], pl: D.budget.total[last] }, { k: 'quiet', rows: r.rows.slice(0, 3) }, { k: 'pipe', created, cv, won, wv, lost }];
    }
    if (level === 'month') { const br = SO.bridge(), fc = SO.forecast(), C = SO.corridors(); return [{ k: 'bridge', br }, { k: 'fcUpdate', fc }, { k: 'leak', C }]; }
    if (level === 'quarter') { const at = SO.attainment(), T = SO.terrBase(), e = SO.terrEval(SO.terrSaved() || T.owner), bal = SO.terrBalance(SO.terrSaved() || T.owner, 40); return [{ k: 'attain', at }, { k: 'coverage', e }, { k: 'tweaks', steps: bal.steps, after: SO.terrEval(bal.owner) }]; }
    const a = SO.abc(), c = SO.capacity(), q = SO.quota(), p = SO.payouts(); return [{ k: 'segments', a }, { k: 'capacity', c }, { k: 'quotas', q }, { k: 'comp', p }];
  };

  // ================================================================ chapter 12 · ideas from other industries
  // association lift between two item groups across customers (last 12 months; SaaS: month end)
  SO.lift = function () {
    return memo('lift', () => {
      const L = D.lines, a = P() === 'saas' ? 35 : 24, grp = p => P() === 'distribution' ? D.products[p].sub : P() === 'saas' ? p : D.products[p].cat;
      const sets = new Map(); for (let i = D.monthStart[a]; i < D.monthStart[36]; i++) { const c = L.cust[i]; let s = sets.get(c); if (!s) { s = new Set(); sets.set(c, s); } s.add(grp(L.prod[i])); }
      const N = sets.size, cnt = new Map(), pair = new Map();
      sets.forEach(s => { const arr = [...s]; arr.forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1)); for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) if (i !== j) { const k = arr[i] * 1000 + arr[j]; pair.set(k, (pair.get(k) || 0) + 1); } });
      let best = null;
      pair.forEach((n, k) => { const A = Math.floor(k / 1000), B = k % 1000, nA = cnt.get(A), nB = cnt.get(B); if (n < N * .01 || nA < N * .03 || nB < N * .03 || nB > N * .8) return; const lift = (n / nA) / (nB / N); if (!best || lift > best.lift) best = { A, B, n, nA, nB, lift, pBA: n / nA, pB: nB / N, missing: nA - n }; });
      return Object.assign({ N }, best || { lift: 1, pBA: 0, pB: 0, nA: 0, n: 0, missing: 0 });
    });
  };
  // survival of new customers (Kaplan–Meier), split by a good start (programme or digital in the first three months)
  SO.km = function () {
    return memo('km', () => {
      const f = D.truth.did.field, good = c => (c[f] != null && c[f] <= c.acquired + 3) || (c.digitalSince != null && c.digitalSince <= c.acquired + 3);
      const curve = list => { const S = [1]; let s = 1; for (let t = 1; t <= 30; t++) { let atRisk = 0, d = 0; list.forEach(c => { const T = c.churned !== null ? c.churned - c.acquired : 35 - c.acquired; if (T >= t) atRisk++; if (c.churned !== null && T === t) d++; }); if (atRisk) s *= 1 - d / atRisk; S.push(s); } return S; };
      const nw = D.customers.filter(c => c.acquired >= 0 && c.acquired <= 30), g = nw.filter(good), o = nw.filter(c => !good(c));
      const all = curve(nw), cg = curve(g), co = curve(o);
      let d12 = 0, r12 = 0; nw.forEach(c => { const T = c.churned !== null ? c.churned - c.acquired : 35 - c.acquired; if (T >= 1) r12 += Math.min(12, T); if (c.churned !== null && T <= 12) d12++; });
      return { all, good: cg, other: co, n: nw.length, nGood: g.length, nOther: o.length, s12: all[12], hazard: r12 ? d12 / r12 : 0, d12, r12 };
    });
  };
  // performance against expectation: attainment beyond what the territory and tenure predict (least squares)
  SO.aboveExpected = function () {
    return memo('mb', () => {
      const at = SO.attainment(), rows = at.rows.filter(x => x.Om != null), n = rows.length; if (n < 5) return { rows: [], r2: 0 };
      const mo = sum(rows, x => x.Om) / n, X = rows.map(x => [1, x.Om / mo, Math.min(60, 35 - D.reps[x.rep].hired) / 60]), y = rows.map(x => x.A);
      const XtX = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Xty = [0, 0, 0]; X.forEach((r, i) => { for (let a = 0; a < 3; a++) { Xty[a] += r[a] * y[i]; for (let b = 0; b < 3; b++) XtX[a][b] += r[a] * r[b]; } });
      const inv = m => { const [[a, b, c], [d, e, f], [g, h, k]] = m, A = e * k - f * h, B = -(d * k - f * g), C = d * h - e * g, det = a * A + b * B + c * C; if (Math.abs(det) < 1e-12) return null; return [[A, -(b * k - c * h), b * f - c * e], [B, a * k - c * g, -(a * f - c * d)], [C, -(a * h - b * g), a * e - b * d]].map(r => r.map(x => x / det)); };
      const I = inv(XtX); if (!I) return { rows: [], r2: 0 };
      const beta = I.map(r => r[0] * Xty[0] + r[1] * Xty[1] + r[2] * Xty[2]), my = sum(y) / n; let ssr = 0, sst = 0;
      const out = rows.map((x, i) => { const e = beta[0] + beta[1] * X[i][1] + beta[2] * X[i][2]; ssr += (y[i] - e) ** 2; sst += (y[i] - my) ** 2; return { rep: x.rep, A: x.A, exp: e, eps: x.A - e }; }).sort((a, b) => b.eps - a.eps);
      return { rows: out, beta, r2: sst ? 1 - ssr / sst : 0 };
    });
  };
  // behavioural risk score three months ago, judged by who actually left since (area under the ROC curve)
  SO.auc = function () {
    return memo('auc', () => {
      const T0m = 29, T0 = D.meta.months[30].start - 1, rows = [];
      if (P() === 'saas') D.customers.forEach(c => { if (!c.usage || c.acquired > 26 || (c.churned !== null && c.churned <= T0m)) return; rows.push({ s: 1 - (c.usage[27] + c.usage[28] + c.usage[29]) / 3, y: c.churned !== null ? 1 : 0 }); });
      else { const od = orderDays(); D.customers.forEach(c => { if (!c.cadence || c.acquired > 26 || (c.churned !== null && c.churned <= T0m)) return; let last = -1; for (const x of od[c.id]) if (x <= T0) last = x; if (last < 0) return; rows.push({ s: (T0 - last) / c.cadence, y: c.churned !== null ? 1 : 0 }); }); }
      const pos = rows.filter(r => r.y), neg = rows.filter(r => !r.y); if (!pos.length || !neg.length) return { auc: .5, n: rows.length, pos: pos.length };
      const all = rows.slice().sort((a, b) => a.s - b.s); let rank = 0, sumPos = 0; for (let i = 0; i < all.length;) { let j = i; while (j < all.length && all[j].s === all[i].s) j++; const avg = (i + j + 1) / 2; for (let k = i; k < j; k++) if (all[k].y) sumPos += avg; i = j; }
      void rank; return { auc: (sumPos - pos.length * (pos.length + 1) / 2) / (pos.length * neg.length), n: rows.length, pos: pos.length };
    });
  };
  // status tiers by how a customer orders, last year against this year
  SO.tiers = function () {
    return memo('tiers', () => {
      const L = D.lines, nC = D.customers.length, P_ = P();
      const digi = new Set(D.channels.map((k, i) => ['eshop', 'app', 'edi', 'autoRepl', 'portal'].indexOf(k) >= 0 ? i : -1).filter(i => i >= 0));
      const tierOf = (a, b) => { const o = new Float64Array(nC), d = new Float64Array(nC); for (let i = D.monthStart[a]; i < D.monthStart[b + 1]; i++) if (L.first[i]) { o[L.cust[i]]++; if (digi.has(L.chan[i])) d[L.cust[i]]++; } return { t: c => P_ === 'saas' ? (D.customers[c].usage ? (u => u < .6 ? 0 : u < .85 ? 1 : 2)((D.customers[c].usage[b] + D.customers[c].usage[b - 1] + D.customers[c].usage[b - 2]) / 3) : -1) : (o[c] ? (d[c] / o[c] < .1 ? 0 : d[c] / o[c] < .5 ? 1 : 2) : -1), o }; };
      const t0 = tierOf(12, 23), t1 = tierOf(24, 35), M_ = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let up = 0, n = 0, fUp0 = 0, fUp1 = 0, fSt0 = 0, fSt1 = 0;
      for (let c = 0; c < nC; c++) { const a = t0.t(c), b = t1.t(c); if (a < 0 || b < 0) continue; M_[a][b]++; n++; if (b > a) { up++; fUp0 += t0.o[c]; fUp1 += t1.o[c]; } else if (b === a) { fSt0 += t0.o[c]; fSt1 += t1.o[c]; } }
      return { M: M_, n, up, upShare: n ? up / n : 0, fUp: fUp0 ? fUp1 / fUp0 - 1 : 0, fStay: fSt0 ? fSt1 / fSt0 - 1 : 0 };
    });
  };
  // the twelve idea cards, each with a live metric on the demo company
  SO.ideas = function () {
    return memo('ideas|' + JSON.stringify(State.assume), () => {
      const P_ = P(), out = [], v = SO.custValue(), re = SO.retention(), delta = State.a('delta');
      const lf = SO.lift(); out.push({ k: 'reco', fid: 'lift', inputs: { pBA: lf.pBA, pB: lf.pB }, v: lf.lift, unit: 'x', extra: { A: lf.A, B: lf.B, missing: lf.missing } });
      const ch = SO.channels(); const L = D.lines, gmOrd = D.channels.map(() => ({ g: 0, o: 0 })); for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) { const x = gmOrd[L.chan[i]]; x.g += L.net[i] - L.cost[i]; if (L.first[i]) x.o++; }
      const tiers = gmOrd.map((x, i) => ({ k: D.channels[i], v: x.o ? x.g / x.o : 0, o: x.o, g: x.g })).filter(x => x.o > 0).sort((a, b) => b.v - a.v); void ch;
      out.push({ k: 'yield', fid: 'tierGM', inputs: { G: tiers[0].g, O: tiers[0].o }, v: tiers[0].v, unit: 'eur', extra: { tiers } });
      // razor and blade: the consumable stream behind an installed base
      let base = 0, gmc = 0;
      if (P_ === 'projects') { const L2 = D.lines; for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) if (L2.kind[i] >= 2) gmc += L2.net[i] - L2.cost[i]; base = D.base.length; }
      else if (P_ === 'saas') { D.customers.forEach(c => { if (c.churned === null && c.seats) base += c.seats; }); for (let i = D.monthStart[35]; i < D.monthStart[36]; i++) if (D.lines.prod[i] >= 4) gmc += (D.lines.net[i] - D.lines.cost[i]) * 12; }
      else { const buyers = new Set(); for (let i = D.monthStart[12]; i < D.monthStart[24]; i++) if (D.products[L.prod[i]].cat === 4) buyers.add(L.cust[i]); base = buyers.size; for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) if (buyers.has(L.cust[i]) && D.products[L.prod[i]].consumable) gmc += L.net[i] - L.cost[i]; }
      const gmPer = base ? gmc / base : 0; out.push({ k: 'razor', fid: 'clvBase', inputs: { GM: gmPer, delta, r: re.r }, v: gmPer / (1 + delta - re.r), unit: 'eur', extra: { base } });
      // power by the hour: revenue per unit of what the customer runs, and how uneven it is
      const units = []; D.customers.forEach(c => { if (v[c.id] <= 0) return; if (P_ === 'projects') { if (c.X > 0) units.push(c.rev12 / c.X); } else if (P_ === 'saas') { if (c.usage && c.seats) { const u = c.usage[35] || .5; units.push(v[c.id] / Math.max(1, c.seats * u)); } } else if (c.segment === 5 && c.X > 0) units.push(v[c.id] / c.X); });
      const mu = units.length ? sum(units) / units.length : 0, sd = units.length ? Math.sqrt(sum(units, x => (x - mu) ** 2) / units.length) : 0;
      out.push({ k: 'outcome', fid: 'cvRep', inputs: { sd, mu, n: units.length }, v: mu, unit: 'eur', extra: { cv: mu ? sd / mu : 0 } });
      // subscriptions: net revenue retention of last year's customers
      let r0 = 0, r1 = 0; const c0 = SO.custRev(12, 23), c1 = SO.custRev(24, 35); for (let c = 0; c < c0.length; c++) if (c0[c] > 0) { r0 += c0[c]; r1 += c1[c]; }
      out.push({ k: 'subs', fid: 'nrrGen', inputs: { R1: r1, R0: r0 }, v: r0 ? r1 / r0 : 0, unit: 'pct' });
      const sv = SO.saveRate(); out.push({ k: 'churnPred', fid: 'saveRate', inputs: { s: sv.saved, n: sv.atRisk }, v: sv.rate, unit: 'pct', extra: sv });
      const km = SO.km(); out.push({ k: 'survival', fid: 'km', inputs: { S: km.s12, n: km.n }, v: km.s12, unit: 'pct', extra: km });
      const um = SO.uMeasured(); out.push({ k: 'route', fid: 'uShare', inputs: { Hc: um.hCust, h: um.h }, v: um.u, unit: 'pct', extra: um });
      const mb = SO.aboveExpected(); out.push({ k: 'context', fid: 'aboveExp', inputs: { A: mb.rows[0] ? mb.rows[0].A : 0, E: mb.rows[0] ? mb.rows[0].exp : 0 }, v: mb.rows[0] ? mb.rows[0].eps : 0, unit: 'pp', extra: mb });
      // two-sided platform: the customers who win jobs from end clients
      // distribution: tradespeople who win jobs from end clients; SaaS and projects: revenue that arrives through partners
      let pv = 0, pt = 0; if (P_ === 'distribution') D.customers.forEach(c => { if (v[c.id] <= 0) return; pt += v[c.id]; if (c.segment === 3 || c.segment === 4) pv += v[c.id]; }); else { const pa = ch.list.find(x => x.k === 'partner'); pt = sum(ch.list, x => x.rev || 0); pv = pa ? pa.rev || 0 : 0; if (!pt && pa) { pt = 1; pv = pa.rShare; } }
      out.push({ k: 'platform', fid: 'share', inputs: { x: pv, n: pt }, v: pt ? pv / pt : 0, unit: 'pct' });
      const au = SO.auc(); out.push({ k: 'credit', fid: 'auc', inputs: { a: au.auc, n: au.n }, v: au.auc, unit: 'dec', extra: au });
      const ti = SO.tiers(); out.push({ k: 'tiers', fid: 'tierMigration', inputs: { u: ti.up, n: ti.n }, v: ti.upShare, unit: 'pct', extra: ti });
      return out;
    });
  };

  // ---------------------------------------------------------------- the experiment engine: difference in differences with a bootstrap interval
  const seriesFor = (metric, kind) => memo('ser|' + metric + '|' + kind, () => {
    if (metric === 'orders') return D.cube.custMonthOrders;
    if (kind == null) return D.cube.custMonth;
    const nC = D.customers.length, Y = new Float64Array(nC * M), L = D.lines; for (let i = 0; i < L.n; i++) if (L.kind[i] === kind) Y[L.cust[i] * M + L.month[i]] += L.net[i]; return Y;
  });
  SO.didGroups = function ({ treated, pool, pre = 6, post = 6, metric = 'revenue', kind = null, boot = 200 }) {
    const Y = seriesFor(metric, kind), win = (c, a, b) => { let s = 0; for (let m = a; m <= b; m++) s += Y[c * M + m]; return s; };
    const alive = (c, a, b) => c.acquired < a && (c.churned === null || c.churned > b);
    const cells = new Map(); pool.forEach(c => { const k = c.segment + '|' + c.size; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(c); });
    const diffs = [];
    treated.forEach(({ c, t0 }) => {
      // the switch month itself holds only part of the effect, so the after window starts the month after
      const a0 = t0 - pre, b1 = t0 + post; if (a0 < 0 || b1 > 35 || !alive(c, a0, b1)) return;
      const pa = win(c.id, a0, t0 - 1), pb = win(c.id, t0 + 1, b1); if (pa <= 0 || pb <= 0) return;
      let s = 0, k = 0; (cells.get(c.segment + '|' + c.size) || []).forEach(x => { if (x.id === c.id || !alive(x, a0, b1)) return; const xa = win(x.id, a0, t0 - 1), xb = win(x.id, t0 + 1, b1); if (xa > 0 && xb > 0) { s += Math.log(xb / xa); k++; } });
      if (k < 5) return; diffs.push(Math.log(pb / pa) - s / k);
    });
    const n = diffs.length; if (n < 5) return { applicable: false, why: 'na.didNoData', n };
    const tau = sum(diffs) / n, rnd = mkRand(n * 7919 + Math.round(tau * 1e6)), bs = [];
    for (let r = 0; r < boot; r++) { let s = 0; for (let i = 0; i < n; i++) s += diffs[Math.floor(rnd() * n)]; bs.push(s / n); }
    bs.sort((a, b) => a - b);
    return { applicable: true, n, tauLog: tau, effect: Math.exp(tau) - 1, lo: Math.exp(bs[Math.floor(boot * .025)]) - 1, hi: Math.exp(bs[Math.ceil(boot * .975) - 1]) - 1, boot, diffs };
  };
  const mkRand = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  // natural experiments the demo data contains, one click each
  SO.naturalExperiments = function () {
    return memo('nat', () => {
      const P_ = P(), C = D.customers, t = D.truth.did, ex = [];
      const byField = (k, field, kind) => ({ k, kind, truth: t && t.field === field ? t.effect : null, treated: C.filter(c => c[field] != null).map(c => ({ c, t0: c[field] })), pool: C.filter(c => c[field] == null) });
      const vac = D.reps.filter(r => r.vacantFrom != null).sort((a, b) => (b.vacantTo - b.vacantFrom) - (a.vacantTo - a.vacantFrom))[0];
      const vacOf = key => vac ? { k: 'vacancy', kind: null, rep: vac.id, defPost: Math.max(2, vac.vacantTo - vac.vacantFrom + 1), treated: C.filter(c => c[key] === vac.id).map(c => ({ c, t0: vac.vacantFrom })), pool: C.filter(c => c[key] !== vac.id) } : null;
      const price = ev => { const e = D.events.find(x => x.type === 'price'); if (!e) return null; const hi = C.filter(c => c.priceSens >= 1.3), lo = C.filter(c => c.priceSens < 1); return { k: 'priceRise', kind: null, metric: P_ === 'saas' ? 'revenue' : 'orders', t0: e.month, treated: hi.map(c => ({ c, t0: e.month })), pool: lo }; };
      if (P_ === 'distribution') { ex.push(byField('autoRepl', 'autoReplenishSince', null), byField('digital', 'digitalSince', null), vacOf('rep0'), price()); }
      else if (P_ === 'saas') { ex.push(byField('selfServe', 'digitalSince', null), vacOf('csm'), price()); }
      else { ex.push(byField('serviceContract', 'contractSince', 2)); const v2 = vacOf('rep0'); if (v2) ex.push(v2); const pr = D.truth.partnerRegion; if (pr != null) { const e = D.events.find(x => x.type === 'partner'); ex.push({ k: 'partner', kind: null, treated: C.filter(c => c.region === pr).map(c => ({ c, t0: e ? e.month : 10 })), pool: C.filter(c => c.region !== pr) }); } }
      return ex.filter(Boolean);
    });
  };
  SO.experiment = function (k, opts) {
    const e = SO.naturalExperiments().find(x => x.k === k); if (!e) return { applicable: false, why: 'na.didNoData' };
    const o = Object.assign({ pre: 6, post: e.defPost || 6, metric: e.metric || 'revenue' }, opts || {});
    return Object.assign(SO.didGroups({ treated: e.treated, pool: e.pool, pre: o.pre, post: o.post, metric: o.metric, kind: e.kind }), { k, truth: e.truth, metric: o.metric, pre: o.pre, post: o.post, nTreated: e.treated.length });
  };

  // ---------------------------------------------------------------- self-test
  // ================================================================ phase 7 · annual plan (Studio wizard and scenarios)
  // decisions: visits per ABC class, hires and their start month, territory map, quota weights and the payout curve.
  // The plan year is the 12 months after the last data month. Pure: depends only on D, State assumptions and dec.
  SO.planYear = () => D.meta.months[35].y + 1;
  SO.planDefaults = () => ({ v: 1, step: 1, visMode: 'today', vis: null, hires: 0, hireM: 3, terr: 'current', own: null,
    alpha: State.a('alpha'), buffer: State.a('buffer'), A0: State.a('A0'), pi0: State.a('pi0'), lambda: State.a('lambda'), Ac: State.a('Ac'), V: State.a('varPay') });
  // visits per class: today's rhythm and the average optimal rhythm v* of the customers served by the main role
  SO.planVisits = function () {
    return memo('planVis|' + JSON.stringify(State.assume), () => {
      const abc = SO.abc(), cap = SO.capacity(), vp = SO.visitPlan(), s = [0, 0, 0], n = [0, 0, 0];
      vp.rows.forEach(r => { const k = abc.cls[r.id]; if (k < 0) return; s[k] += r.vs; n[k]++; });
      return { today: cap.by.map(b => b.vNow), opt: [0, 1, 2].map(k => n[k] ? s[k] / n[k] : cap.by[k].vNow), n: cap.by.map(b => b.n) };
    });
  };
  SO.planOwner = function (dec) {
    const T = SO.terrBase();
    if (dec.terr !== 'current' && dec.own && dec.own.length === T.owner.length) return Int16Array.from(dec.own);
    if (dec.terr === 'saved') { const s = SO.terrSaved(); if (s) return s; }
    return Int16Array.from(T.owner);
  };
  // suggested hires: the smallest number that covers the hours needed, given the start month
  SO.planHireFor = (gapFte, hireM) => { if (gapFte <= 0) return 0; let f = 0; for (let t = hireM; t <= 12; t++) f += SO.rampF(t - hireM + 1); f /= 12; return f > 0 ? Math.ceil(gapFte / f - 1e-9) : 0; };
  SO.planSummary = function (dec) {
    const d = Object.assign(SO.planDefaults(), dec || {}), pv = SO.planVisits();
    const vis = d.visMode === 'opt' && P() !== 'projects' ? pv.opt : d.visMode === 'custom' && d.vis ? d.vis : pv.today;
    const cap = SO.capacity(vis), per_ = cap.per, tau = State.a('tau');
    const Vplan = sum(cap.by, b => b.n * b.vPlan), Vnow = sum(cap.by, b => b.n * b.vNow), theta = Vplan ? cap.Hreq / Vplan - tau : 0;
    // effective capacity next year: today's team keeps ramping; hires join in month hireM and ramp up
    const reps = D.reps.filter(r => CAP_ROLES.indexOf(r.role) >= 0 && r.hired <= 35 && (r.left === null || r.left > 35));
    let fNow = 0; for (let t = 1; t <= 12; t++) reps.forEach(r => { fNow += r.hired < 0 ? 1 : SO.rampF(35 + t - r.hired + 1); }); fNow /= 12;
    // a negative team change = sellers who leave from month hireM and are not replaced (capacity goes at once)
    let fHire = 0; for (let t = d.hireM; t <= 12; t++) fHire += d.hires >= 0 ? SO.rampF(t - d.hireM + 1) : 1; fHire = fHire / 12 * d.hires;
    const neffNext = fNow + fHire, hAvail = neffNext * per_, gap0 = cap.Hreq / per_ - fNow, gapFte = cap.Hreq / per_ - neffNext;
    // territories and quotas
    const own = SO.planOwner(d), ev = SO.terrEval(own), om = Array.from(ev.Om), muO = om.length ? sum(om) / om.length : 0, sdO = Math.sqrt(om.length ? sum(om, x => (x - muO) * (x - muO)) / om.length : 0);
    const hh = Array.from(ev.H), muH = hh.length ? sum(hh) / hh.length : 0, sdH = Math.sqrt(hh.length ? sum(hh, x => (x - muH) * (x - muH)) / hh.length : 0);
    const q = SO.quota({ alpha: d.alpha, buffer: d.buffer, owner: own }), dq = q.rows.filter(x => x.dQ != null).map(x => x.dQ);
    // incentives, if attainment next year spreads like this year
    const p = { A0: d.A0, pi0: d.pi0, lambda: d.lambda, Ac: d.Ac }, py = SO.payouts(p, { V: d.V }), payYear = py.frac ? py.pay / py.frac : 0;
    const at = SO.attainment(), k100 = at.rows.filter(x => x.A >= 1).length, kBelow = at.rows.filter(x => x.A < d.A0).length;
    // cost of selling next year: today's payroll plus hires, travel scaled with planned visits, variable pay
    const o = SO.objective({ per: 'l12' }), hireFte = d.hires * (13 - d.hireM) / 12;
    const payroll = o.payroll + hireFte * State.a('repCost'), travel = Vplan * State.a('cTravel');
    const R = o.net * SO.planGrowth(), cos = R ? (payroll + payYear + travel) / R : 0, gmRate = o.net ? o.gm / o.net : 0;
    return {
      dec: d, year: SO.planYear(), vis, pv, cap, Vplan, Vnow, theta, tau, per: per_, head: cap.head, fNow, fHire, neffNext, hAvail, gapFte, suggest: SO.planHireFor(gap0, d.hireM),
      util: hAvail ? cap.Hreq / hAvail : 0, rampLoss: d.hires > 0 ? SO.rampLoss(State.a('rampTau'), 13 - d.hireM) : 0,
      own, ev, muO, sdO, muH, sdH, q, dqMin: dq.length ? Math.min(...dq) : 0, dqMax: dq.length ? Math.max(...dq) : 0, nUp: dq.filter(x => x > .2).length, nDown: dq.filter(x => x < -.1).length,
      p, V: d.V, payYear, py, k100, kBelow, nAt: at.rows.length,
      fte: o.fte, hireFte, payroll, travel, R, R0: o.net, g: SO.planGrowth(), gm: R * gmRate, cos, cosNow: o.net ? (o.payroll + o.travel + (py.frac ? SO.payouts(null).pay / py.frac : 0)) / o.net : 0
    };
  };
  // evaluate a saved scenario without touching the live state: swap its assumptions in, compute, swap back
  SO.planScenario = function (s) {
    if (!s || s.preset !== P()) return null;
    const keep = State.assume; State.assume = Object.assign({}, s.assume || {}); SO.clear();
    let r = null; try { r = SO.planSummary(s.decisions || {}); } finally { State.assume = keep; SO.clear(); }
    return r;
  };

  SO.selfTest = function () {
    const res = [];
    const ok = (name, pass, detail) => res.push({ name, ok: !!pass, detail });
    const id = SO.identity();
    const prod = sum(id.factors.filter(x => !x.additive).map(x => x.v1)) && id.factors.filter(x => !x.additive).reduce((p, x) => p * x.v1, 1);
    if (!id.additive) {
      ok('identity: product of factors = R', Math.abs(prod / id.R1 - 1) < 1e-6, { prod, R1: id.R1 });
      ok('log decomposition = ln(R1/R0)', Math.abs(id.logSum - id.lnR) < 1e-9, { logSum: id.logSum, lnR: id.lnR });
    } else {
      const f = id.factors; ok('identity: N_won·Ā + R_svc = R', Math.abs((f[0].v1 * f[1].v1 + f[2].v1) / id.R1 - 1) < 1e-6, { R1: id.R1 });
      ok('log decomposition of bookings = ln(B1/B0)', Math.abs(f[0].log + f[1].log - Math.log(id.book1 / id.book0)) < 1e-9, {});
    }
    const p = SO.pvm();
    ok('PVM: R0 + P + V + M + new + lost = R1', Math.abs(p.R0 + p.P + p.V + p.M + p.newC + p.lostC - p.R1) / p.R1 < 1e-6, { gap: p.R0 + p.P + p.V + p.M + p.newC + p.lostC - p.R1 });
    const g = SO.gini(Array.from({ length: D.customers.length }, (_, c) => sumM(D.cube.custMonth, 24, 35, c, M)));
    ok('Gini ∈ [0, 1]', g.G >= 0 && g.G <= 1, { G: g.G });
    const vs = [SO.vStar({ a: 20000, b: .15, m: .4, c: 95 }), SO.vStar({ a: 500, b: .1, m: .3, c: 95 })];
    ok('v* ≥ 0 (and 0 when a·b·m < c)', vs[0] > 0 && vs[1] === 0, { vs });
    const o = SO.objective();
    ok('objective: profit = GM − C_sell', Math.abs(o.gm - o.csell - o.profit) < 1e-6 && o.csell > 0, { o: Math.round(o.profit) });
    const d = SO.did();
    if (d.applicable) ok('DiD finds the planted effect ±10 %', Math.abs(d.effect / d.truth - 1) <= .10, { effect: +d.effect.toFixed(4), truth: d.truth, n: d.n });
    else ok('DiD finds the planted effect ±10 %', false, d);
    const bk = SO.bucket();
    ok('bucket: N1 = N0 + new + returning − lost', bk.N0 + bk.nw + bk.ret - bk.lost === bk.N1, { N0: bk.N0, N1: bk.N1, nw: bk.nw, ret: bk.ret, lost: bk.lost });
    const br = SO.bridge(), bs = br.bars.filter(x => !x.tot).reduce((s, x) => s + x.v, 0);
    ok('bridge closes: start + steps = end (' + br.kind + ')', Math.abs(br.R0 + bs - br.R1) / br.R1 < 1e-6, { gap: br.R0 + bs - br.R1 });
    const tr = SO.revTree().root;
    ok('revenue tree: GM = R × m', Math.abs(tr.kids[0].v1 * tr.kids[1].v1 / tr.v1 - 1) < 1e-6, { GM: tr.v1 });
    ok('decision share ∈ [0, 1]', [SO.sdec(State.a('hFn')), SO.sdec([1, 1, 1, 1, 1, 1, 1, 1])].every(x => x >= 0 && x <= 1) && SO.sdec([1, 1, 1, 1, 1, 1, 1, 1]) === .5, {});
    const ab = SO.abc(); ok('ABC classes cover 80 / 15 / 5 % of revenue', Math.abs(ab.rev[0] / ab.tot - .8) < .02 && ab.n.every(x => x > 0), { A: +(ab.rev[0] / ab.tot).toFixed(3) });
    ok('CLV with many years → CLV without end', Math.abs(SO.clv(1000, .85, .08, 400) / SO.clv(1000, .85, .08, Infinity) - 1) < 1e-6, {});
    const rs = SO.response();
    if (rs.est) ok('visit response b recovered ±20 % (planted ' + rs.truthB.toFixed(3) + ')', Math.abs(rs.b / rs.truthB - 1) <= .2, { b: +rs.b.toFixed(3) });
    const tb = SO.terrBase(), e0 = SO.terrEval(tb.owner), e1 = SO.terrEval(SO.terrBalance(tb.owner).owner);
    ok('territory balancing lowers the spread and keeps disruption ≤ 1 − keep share', Math.max(e1.cvO, e1.cvH) <= Math.max(e0.cvO, e0.cvH) + 1e-9 && e1.D <= 1 - State.a('keepShare') + 1e-9, { before: +Math.max(e0.cvO, e0.cvH).toFixed(3), after: +Math.max(e1.cvO, e1.cvH).toFixed(3), D: +e1.D.toFixed(3) });
    const bt = SO.backtest(); ok('forecast backtest: MAPE finite and below 25 %', isFinite(bt.mape) && bt.mape < .25, { mape: +bt.mape.toFixed(4), bias: +bt.bias.toFixed(4) });
    const mg = SO.mgrAccuracy(); ok('managers’ planted forecast bias recovered ±2 points', mg.every(x => Math.abs(x.bias - x.truth) <= .02), mg.map(x => [+x.bias.toFixed(3), x.truth]));
    const mc = SO.multichannel();
    if (P() === 'distribution') ok('digital adoption before/after finds the planted +8 % (±4 points), far below the cross-sectional index', mc.ba.applicable && Math.abs(mc.ba.effect - (D.truth.digital.M - 1)) <= .04 && mc.raw[1] - 1 > 5 * mc.ba.effect, { ba: +mc.ba.effect.toFixed(3), raw2: +mc.raw[1].toFixed(2) });
    const dq0 = SO.dq(0), dq1 = SO.dq(); ok('data quality: 100 % on the clean copy, lower on the damaged copy', dq0.dq === 1 && dq1.dq < 1 && dq1.dq > 0, { dq: +dq1.dq.toFixed(3) });
    const km = SO.km(); ok('survival curve never rises', km.all.every((x, i) => i === 0 || x <= km.all[i - 1] + 1e-12), { s12: +km.s12.toFixed(3) });
    const nat = SO.naturalExperiments()[0], ex = SO.experiment(nat.k); ok('experiment designer: bootstrap interval contains the planted effect (' + nat.k + ')', ex.applicable && nat.truth != null && ex.lo <= nat.truth && ex.hi >= nat.truth, { effect: ex.applicable ? +ex.effect.toFixed(3) : null, lo: ex.lo, hi: ex.hi, truth: nat.truth });
    { const p0 = SO.planSummary({}), p1 = SO.planSummary({ hires: 3, hireM: 1 }); ok('annual plan: hires add capacity, quotas add up, cost of selling is positive', p1.hAvail > p0.hAvail && Math.abs(p0.q.sum - p0.q.pool * p0.dec.buffer) < 1 && p0.cos > 0 && p0.cos < 1, { cos: +p0.cos.toFixed(3), util: +p0.util.toFixed(3) }); }
    if (window.DM) { const dm = DM.check(); ok('data model: every formula mapped to existing tables', dm.ok, { miss: dm.miss.join(','), bad: dm.bad.join(',') }); }
    ok('budget covers 37 months', D.budget.total.length === 37 && D.budget.total[36] > 0, {});
    const qq = SO.quota(); ok('quota sum = total · buffer', Math.abs(qq.sum / (qq.pool * qq.buffer) - 1) < 1e-9 && qq.rows.every(x => x.Q >= 0), { sum: Math.round(qq.sum), target: Math.round(qq.pool * qq.buffer) });
    const pf = SO.payoutF; ok('payout curve: 0 below the threshold, 1 at target, increasing', pf(State.a('A0') - .01) === 0 && Math.abs(pf(1) - 1) < 1e-12 && pf(1.3) > pf(1.1) && pf(1.1) > pf(.9), {});
    const wf = SO.waterfall(); ok('price waterfall: list − leaks = pocket', Math.abs(wf.list - wf.steps.reduce((a, x) => a + x.v, 0) - wf.pocket) / wf.list < 1e-9 && wf.pocket > 0, { leak: +wf.leak.toFixed(3) });
    ok('break-even: 5 % discount at 40 % margin needs +14 %', Math.abs(SO.breakEven(.05, .4) - .142857) < 1e-5, {});
    return { preset: P(), ok: res.every(r => r.ok), results: res };
  };
})();
