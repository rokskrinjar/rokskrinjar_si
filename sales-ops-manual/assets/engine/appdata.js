/* Sales Ops Manual · engine of the Sales Ops App (Year 1): the same demo data D, read through one filter shared by every
   page of the App (region, segment, team). The manual keeps using SO.* on the whole company; the App reads AD.* so that
   every view answers for the slice the reader picked. Results are memoised per filter. Texts are in i18n (app.*). */
(function () {
  'use strict';
  const P = () => D.meta.preset, M = 36;
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const AD = window.AD = {};

  // ------------------------------------------------------------ the filter
  const EMPTY = { region: -1, seg: -1, team: -1 };
  const lsKey = () => 'appF.' + State.preset;
  // the stored filter, masked to the filters the current page offers (App.appFKeys, set by the App shell)
  AD.f = () => { const f = Object.assign({}, EMPTY, State.LS.get(lsKey()) || {}), on = App.appFKeys; if (on) Object.keys(EMPTY).forEach(k => { if (on.indexOf(k) < 0) f[k] = -1; }); return f; };
  AD.setF = patch => { const f = Object.assign({}, EMPTY, State.LS.get(lsKey()) || {}, patch); State.LS.set(lsKey(), f); };
  // clearing only clears the filters the page offers
  AD.clearF = () => { const on = App.appFKeys, f = Object.assign({}, EMPTY, State.LS.get(lsKey()) || {}); Object.keys(EMPTY).forEach(k => { if (!on || on.indexOf(k) >= 0) f[k] = -1; }); State.LS.set(lsKey(), f); };
  AD.fKey = () => { const f = AD.f(); return [P(), f.region, f.seg, f.team].join('|'); };
  AD.isF = () => { const f = AD.f(); return f.region >= 0 || f.seg >= 0 || f.team >= 0; };
  // teams = the managers of the customer-facing sellers
  AD.teams = () => SO._memo('adTeams', () => D.reps.filter(r => r.role === 'manager').map(r => ({ id: r.id, name: r.name })));
  const ownerTeam = c => { const o = D.reps[SO.ownerOf(c)]; return o ? (o.role === 'manager' ? o.id : o.manager) : null; };
  AD.match = (c, f) => (f.region < 0 || c.region === f.region) && (f.seg < 0 || c.segment === f.seg) && (f.team < 0 || ownerTeam(c) === f.team);
  const memo = (k, fn) => SO._memo('ad|' + k + '|' + AD.fKey(), fn);

  // ------------------------------------------------------------ customers: value now and a year ago, class, risk reasons
  // value: revenue of the last 12 months (SaaS: ARR at the last month end); a year ago: the 12 months before (SaaS: ARR then)
  AD.cust = function () {
    return memo('cust|' + State.a('kappa') + '|' + State.a('uRisk') + '|' + State.a('dropMin'), () => {
      const f = AD.f(), saas = P() === 'saas', v1 = SO.custValue(), v0 = saas ? SO.custRev(23, 23).map(x => x * 12) : SO.custRev(12, 23);
      const cls = SO.abc().cls, wal = new Map(SO.wallet().rows.map(r => [r.id, r]));
      const silent = new Set(SO.atRisk().rows.map(r => r.id));
      const leak = new Set((SO.todo().all || []).filter(x => x.type === 'leak').map(x => x.cust));
      // visits in the last quarter by customer
      const A = D.activities, vis = new Uint8Array(D.customers.length); for (let i = 0; i < A.n; i++) if (A.month[i] >= 33 && A.cust[i] !== 65535 && A.type[i] !== 1) vis[A.cust[i]] = 1;
      const drop = State.a('dropMin'), rows = [];
      D.customers.forEach(c => {
        if (!AD.match(c, f)) return; const a = v1[c.id], b = v0[c.id]; if (a <= 0 && b <= 0) return;
        const own = D.reps[SO.ownerOf(c)], k = cls[c.id];
        const why = [];
        // reasons are flagged for A and B customers: that is where the value is and where a call pays off
        if (a > 0 && k != null && k <= 1) {
          if (silent.has(c.id)) why.push('silent');
          // a fall counts for A and B customers; small customers swing too much from year to year to call it a decline
          if (b > 0 && a < b * (1 - drop)) why.push('declining');
          if (k === 0 && !vis[c.id] && !saas) why.push('noVisit');
          if (own && own.left !== null) why.push('vacant');
          if (leak.has(c.id)) why.push('price');
        }
        const w = wal.get(c.id);
        rows.push({ id: c.id, c, v: a, v0: b, d: a - b, g: b > 0 ? a / b - 1 : null, k: k == null ? -1 : k, gap: w ? w.gap : 0, W: w ? w.W : 0, why, risk: why.length > 0, owner: own || null, active: a > 0 });
      });
      return rows;
    });
  };
  // headline numbers of the slice
  AD.custSum = function () {
    return memo('custSum', () => {
      const R = AD.cust(), act = R.filter(r => r.active), was = R.filter(r => r.v0 > 0);
      const dn = act.filter(r => r.why.indexOf('declining') >= 0), rk = act.filter(r => r.risk);
      return { n1: act.length, n0: was.length, V1: sum(R, r => r.v), V0: sum(R, r => r.v0), nDown: dn.length, vDown: sum(dn, r => r.v0 - r.v), nRisk: rk.length, vRisk: sum(rk, r => r.v),
        aDown: dn.filter(r => r.k === 0).length };
    });
  };
  // where the change came from: by segment and by region (sum of value now − a year ago)
  AD.custMoves = function () {
    return memo('custMoves', () => {
      const R = AD.cust(), by = key => { const m = new Map(); R.forEach(r => { const k = r.c[key]; const x = m.get(k) || { k, d: 0, v: 0, v0: 0, n: 0 }; x.d += r.d; x.v += r.v; x.v0 += r.v0; x.n++; m.set(k, x); }); return [...m.values()].sort((a, b) => a.d - b.d); };
      return { seg: by('segment'), region: by('region') };
    });
  };

  // ------------------------------------------------------------ ABC and RFM, now and a year ago (migration)
  AD.rfm = function () {
    return memo('rfm', () => {
      if (P() === 'saas') return { applicable: false };
      const L = D.lines, R = AD.cust(), ids = new Set(R.map(r => r.id)), n = D.customers.length;
      const end1 = D.meta.months[35].start + 30, end0 = D.meta.months[24].start - 1;
      // last order day and orders in the 12 months before each cut-off
      const last1 = new Int32Array(n).fill(-1), last0 = new Int32Array(n).fill(-1), f1 = new Uint16Array(n), f0 = new Uint16Array(n), m1 = new Float64Array(n), m0 = new Float64Array(n);
      for (let i = 0; i < L.n; i++) { const c = L.cust[i], mo = L.month[i], d = L.day[i]; if (!ids.has(c)) continue;
        if (mo <= 35) { if (d > last1[c]) last1[c] = d; if (mo >= 24) { m1[c] += L.net[i]; if (L.first[i]) f1[c]++; } }
        if (mo <= 23) { if (d > last0[c]) last0[c] = d; if (mo >= 12) { m0[c] += L.net[i]; if (L.first[i]) f0[c]++; } } }
      const score = (last, fr, mon, end) => {
        const rows = []; ids.forEach(c => { if (last[c] < 0 || mon[c] <= 0) return; rows.push({ id: c, r: end - last[c], f: fr[c] || 1, m: mon[c] }); });
        const q = (key, asc) => { const s = rows.slice().sort((a, b) => asc ? a[key] - b[key] : b[key] - a[key]); s.forEach((x, i) => { x[key + 'q'] = 5 - Math.floor(i * 5 / s.length); }); };
        q('r', true); q('f', false); q('m', false);
        const map = new Map(); rows.forEach(x => { x.seg = x.rq >= 4 && x.fq >= 4 && x.mq >= 4 ? 'champ' : x.rq <= 2 && x.fq >= 4 && x.mq >= 4 ? 'slip' : x.rq >= 4 && x.fq <= 2 ? 'newc' : x.rq <= 2 && x.fq <= 2 ? 'sleep' : 'core'; map.set(x.id, x); });
        return { rows, map };
      };
      const now = score(last1, f1, m1, end1), then = score(last0, f0, m0, end0);
      const grid = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ n: 0, m: 0 })));
      now.rows.forEach(x => { const g = grid[5 - x.rq][x.fq - 1]; g.n++; g.m += x.m; });
      const SEG = ['champ', 'core', 'newc', 'slip', 'sleep'], mig = {}; SEG.concat(['none']).forEach(a => { mig[a] = {}; SEG.concat(['lost']).forEach(b => { mig[a][b] = 0; }); });
      ids.forEach(c => { const a = then.map.get(c), b = now.map.get(c); const fa = a ? a.seg : 'none', fb = b ? b.seg : 'lost'; if (fa === 'none' && fb === 'lost') return; mig[fa][fb]++; });
      const segs = {}; now.rows.forEach(x => { const s = segs[x.seg] = segs[x.seg] || { n: 0, m: 0 }; s.n++; s.m += x.m; });
      return { applicable: true, grid, mig, segs, SEG, n: now.rows.length };
    });
  };
  AD.abc = function () {
    return memo('abc', () => {
      const R = AD.cust().filter(r => r.active), by = [0, 1, 2].map(k => ({ k, n: 0, v: 0 }));
      R.forEach(r => { if (r.k >= 0) { by[r.k].n++; by[r.k].v += r.v; } });
      const N = sum(by, b => b.n), V = sum(by, b => b.v);
      // Lorenz curve of the slice
      const vals = R.map(r => r.v).sort((a, b) => b - a), pts = [[0, 0]]; let cum = 0; vals.forEach((x, i) => { cum += x; if (i % Math.max(1, Math.floor(vals.length / 60)) === 0 || i === vals.length - 1) pts.push([(i + 1) / vals.length, V ? cum / V : 0]); });
      const top20 = vals.slice(0, Math.ceil(vals.length * .2)).reduce((s, x) => s + x, 0);
      return { by, N, V, pts, top20: V ? top20 / V : 0, n20: Math.ceil(vals.length * .2) };
    });
  };

  // ------------------------------------------------------------ new and lost customers, causes, survival by cohort
  AD.flow = function () {
    return memo('flow', () => {
      const R = AD.cust(), saas = P() === 'saas', k = saas ? 1 : 1;
      const nw = R.filter(r => r.c.acquired >= 24 && r.v > 0), lost = R.filter(r => r.v0 > 0 && r.v <= 0), stay = R.filter(r => r.v0 > 0 && r.v > 0);
      const back = R.filter(r => r.v0 <= 0 && r.v > 0 && r.c.acquired < 24);
      const causes = {}; lost.forEach(r => { const cs = r.c.churnCause || 'silent'; const x = causes[cs] = causes[cs] || { n: 0, v: 0 }; x.n++; x.v += r.v0; });
      // survival by acquisition quarter: share of the cohort not churned k months after acquisition
      const C = [], cohort = R.map(r => r.c).filter(c => c.acquired >= 0 && c.acquired <= 32);
      for (let q = 0; q < 11; q++) { const cs = cohort.filter(c => Math.floor(c.acquired / 3) === q); if (!cs.length) continue; const row = []; for (let m = 0; m <= 33 - q * 3; m += 3) row.push(cs.filter(c => c.churned === null || c.churned - c.acquired > m).length / cs.length); C.push({ q, n: cs.length, row }); }
      return { nw, lost, stay, back, causes, cohorts: C, V0: sum(R, r => r.v0), Vnew: sum(nw, r => r.v), Vback: sum(back, r => r.v), Vlost: sum(lost, r => r.v0), Vstay: sum(stay, r => r.v - r.v0), k };
    });
  };

  // ------------------------------------------------------------ white space: who in the slice buys which group, against the segment
  AD.space = function () {
    return memo('space', () => {
      const L = D.lines, R = AD.cust().filter(r => r.active), ids = new Set(R.map(r => r.id)), saas = P() === 'saas';
      const grp = p => saas ? p : P() === 'distribution' ? D.products[p].cat : D.products[p].cat;
      const G = saas ? D.products.length : D.cats.length, bought = new Map();
      const a = saas ? 35 : 24; for (let i = D.monthStart[a]; i < D.monthStart[36]; i++) { const c = L.cust[i]; if (!ids.has(c)) continue; let s = bought.get(c); if (!s) { s = new Set(); bought.set(c, s); } s.add(grp(L.prod[i])); }
      const segs = D.segments.map((s, i) => i), pen = segs.map(() => new Array(G).fill(0)), nSeg = segs.map(() => 0);
      R.forEach(r => { const s = bought.get(r.id); nSeg[r.c.segment]++; if (s) s.forEach(g => pen[r.c.segment][g]++); });
      const share = pen.map((row, i) => row.map(x => nSeg[i] ? x / nSeg[i] : 0));
      // missing groups: bought by at least the bar share of the segment, not by this customer
      const bar = State.a('spaceMin'), top = R.map(r => { const s = bought.get(r.id) || new Set(); const miss = []; for (let g = 0; g < G; g++) if (!s.has(g) && share[r.c.segment][g] >= bar) miss.push(g); return { r, miss }; }).filter(x => x.miss.length).sort((x, y) => y.r.gap - x.r.gap);
      const gapSeg = segs.map(i => ({ k: i, gap: sum(R.filter(r => r.c.segment === i), r => r.gap), W: sum(R.filter(r => r.c.segment === i), r => r.W), v: sum(R.filter(r => r.c.segment === i), r => r.v) })).filter(x => x.W > 0).sort((x, y) => y.gap - x.gap);
      return { G, share, nSeg, top, gapSeg, gap: sum(R, r => r.gap), W: sum(R, r => r.W), V: sum(R, r => r.v), nMiss: top.length };
    });
  };

  // ------------------------------------------------------------ SaaS: renewals of the next twelve months by health
  AD.renewals = function () {
    return memo('renew|' + State.a('uRisk'), () => {
      if (P() !== 'saas') return null;
      const th = State.a('uRisk'), months = Array.from({ length: 12 }, (_, i) => ({ m: 36 + i, ok: 0, mid: 0, low: 0, n: 0 }));
      AD.cust().forEach(r => { const c = r.c; if (!r.active || c.renewalDate == null || c.renewalDate < 36 || c.renewalDate > 47) return; const u = c.usage ? (c.usage[33] + c.usage[34] + c.usage[35]) / 3 : null; const b = months[c.renewalDate - 36]; const k = u == null ? 'mid' : u < th ? 'low' : u < (1 + th) / 2 ? 'mid' : 'ok'; b[k] += r.v; b.n++; });
      return { months, low: sum(months, x => x.low), all: sum(months, x => x.ok + x.mid + x.low) };
    });
  };

  // ------------------------------------------------------------ sellers (A2): the customer-facing team in the slice
  const CAP = ['field', 'kam', 'csm', 'regional', 'inside'];
  const repTeam = r => r.role === 'manager' ? r.id : r.manager;
  AD.reps = function () {
    return memo('reps', () => { const f = AD.f(); return D.reps.filter(r => CAP.indexOf(r.role) >= 0 && r.left === null && r.hired <= 35 && (f.region < 0 || r.region === f.region) && (f.team < 0 || repTeam(r) === f.team)); });
  };
  // attainment this year against the seller budget, for the sellers of the slice
  AD.league = function () {
    return memo('league', () => {
      const ids = new Set(AD.reps().map(r => r.id)), at = SO.attainment(), rows = at.rows.filter(x => ids.has(x.rep)).map(x => Object.assign({ r: D.reps[x.rep] }, x)).sort((a, b) => b.A - a.A);
      const act = sum(rows, x => x.act), bud = sum(rows, x => x.bud), short = sum(rows, x => Math.max(0, x.bud - x.act));
      const vac = D.reps.filter(r => r.vacantFrom != null && (r.vacantTo == null || r.vacantTo >= 33) && (AD.f().region < 0 || r.region === AD.f().region)).length;
      return { rows, act, bud, A: bud ? act / bud : 0, k: rows.filter(x => x.A >= 1).length, n: rows.length, short, vac, A0: State.a('A0') };
    });
  };
  // why each seller's book moved against a year ago: lost customers, kept customers down or up, new customers
  AD.sellerVar = function () {
    return memo('sellerVar', () => {
      const by = new Map(); AD.reps().forEach(r => by.set(r.id, { r, lost: 0, down: 0, up: 0, nw: 0, nLost: 0, nNew: 0 }));
      AD.cust().forEach(x => { const o = by.get(SO.ownerOf(x.c)); if (!o) return;
        if (x.v0 > 0 && x.v <= 0) { o.lost -= x.v0; o.nLost++; } else if (x.v0 <= 0 && x.v > 0) { o.nw += x.v; o.nNew++; } else if (x.d < 0) o.down += x.d; else o.up += x.d; });
      const rows = [...by.values()].map(o => Object.assign(o, { d: o.lost + o.down + o.up + o.nw })).filter(o => o.lost || o.down || o.up || o.nw).sort((a, b) => a.d - b.d);
      return { rows, lost: sum(rows, o => o.lost), down: sum(rows, o => o.down), up: sum(rows, o => o.up), nw: sum(rows, o => o.nw) };
    });
  };
  // discount given by each seller on the last twelve months of lines, against the company
  AD.discounts = function () {
    return memo('disc', () => {
      const L = D.lines, ids = new Set(AD.reps().map(r => r.id)), n = new Float64Array(D.reps.length), l = new Float64Array(D.reps.length); let N = 0, Lt = 0;
      for (let i = D.monthStart[24]; i < D.monthStart[36]; i++) { N += L.net[i]; Lt += L.list[i]; const r = L.rep[i]; if (r === 255) continue; n[r] += L.net[i]; l[r] += L.list[i]; }
      const avg = Lt ? 1 - N / Lt : 0;
      const rows = [...ids].filter(r => l[r] > 0).map(r => ({ r: D.reps[r], d: 1 - n[r] / l[r], net: n[r], list: l[r] })).map(x => Object.assign(x, { x: x.d - avg, cost: (x.d - avg) * x.list })).sort((a, b) => b.x - a.x);
      return { rows, avg, N, L: Lt };
    });
  };
  // field work: visits by seller and month, and how often a visit is followed by an order in the same or the next month
  AD.visits = function () {
    return memo('visits', () => {
      const A = D.activities, ids = new Set(AD.reps().map(r => r.id)), cm = D.cube.custMonth, f = AD.f(), grid = new Map(), seen = new Set();
      let vis = 0, conv = 0;
      for (let i = 0; i < A.n; i++) { const m = A.month[i], c = A.cust[i], r = A.rep[i]; if (m < 24 || A.type[i] === 1 || c === 65535 || !ids.has(r) || !AD.match(D.customers[c], f)) continue;
        let g = grid.get(r); if (!g) { g = new Array(12).fill(0); grid.set(r, g); } g[m - 24] += A.n_[i];
        const k = c * 64 + m; if (seen.has(k)) continue; seen.add(k); vis++; if (cm[c * M + m] > 0 || (m < 35 && cm[c * M + m + 1] > 0)) conv++; }
      const vp = SO.visitPlan(), cls = SO.abc().cls, byK = [0, 1, 2].map(k => ({ k, n: 0, now: 0, opt: 0 }));
      vp.rows.forEach(x => { const c = D.customers[x.id]; if (!AD.match(c, f) || cls[x.id] < 0) return; const b = byK[cls[x.id]]; b.n++; b.now += x.v; b.opt += x.vs; });
      return { rows: [...grid.entries()].map(([r, g]) => ({ r: D.reps[r], g, t: sum(g) })).sort((a, b) => b.t - a.t), visits: vis, conv, rate: vis ? conv / vis : 0, byK };
    });
  };
  // the map: potential, value and owner of every cell of the territory grid
  AD.cells = function () {
    return memo('cells', () => {
      const f = AD.f(), T = SO.terrBase(), v = SO.custValue(), w = new Map(SO.wallet().rows.map(r => [r.id, r.W])), own = SO.terrSaved() || T.owner;
      const cells = D.geo.cells.map((g, k) => { const rep = own[k] >= 0 ? T.reps[own[k]] : null; const cs = D.customers.filter(c => c.cell === k && c.status !== 'lost' && AD.match(c, f));
        const W = sum(cs, c => w.get(c.id) || 0), V = sum(cs, c => v[c.id] > 0 ? v[c.id] : 0);
        const inSlice = (f.region < 0 || g.reg === f.region) && (f.team < 0 || (rep && repTeam(rep) === f.team));
        return { k, g, rep, n: cs.length, W, V, sow: W ? Math.min(1, V / W) : null, vacant: !!(rep && (rep.left !== null || rep.vacantFrom != null && (rep.vacantTo == null || rep.vacantTo >= 33))), inSlice }; });
      const act = cells.filter(c => c.inSlice);
      return { cells, W: sum(act, c => c.W), V: sum(act, c => c.V), nC: sum(act, c => c.n), white: act.filter(c => c.W > 0 && c.sow != null && c.sow < .7 * (sum(act, x => x.V) / (sum(act, x => x.W) || 1))).length, empty: act.filter(c => c.n === 0).length };
    });
  };
  // balance of potential and workload between the sellers of the main role in the slice
  AD.balance = function () {
    return memo('balance', () => {
      const T = SO.terrBase(), e = SO.terrEval(SO.terrSaved() || T.owner), ids = new Set(AD.reps().map(r => r.id));
      const rows = T.reps.map((r, i) => ({ r, Om: e.Om[i], H: e.H[i] })).filter(x => ids.has(x.r.id));
      const mO = rows.length ? sum(rows, x => x.Om) / rows.length : 0, mH = rows.length ? sum(rows, x => x.H) / rows.length : 0;
      rows.forEach(x => { x.o = mO ? x.Om / mO - 1 : 0; x.h = mH ? x.H / mH - 1 : 0; });
      const cv = (k, m) => { if (!rows.length || !m) return 0; return Math.sqrt(sum(rows, x => (x[k] - m) ** 2) / rows.length) / m; };
      return { rows: rows.sort((a, b) => b.o - a.o), cvO: cv('Om', mO), cvH: cv('H', mH), sdO: Math.sqrt(rows.length ? sum(rows, x => (x.Om - mO) ** 2) / rows.length : 0), mO, bar: State.a('cvTarget') };
    });
  };

  // ------------------------------------------------------------ A3 · the year against plan, findings, margin bridge, landing
  // monthly revenue and margin of the slice (region and segment filter; the plan exists by region only)
  AD.months = function () {
    return memo('months', () => {
      const f = AD.f(), L = D.lines, act = new Float64Array(37), gm = new Float64Array(37), all = !AD.isF();
      if (all) { for (let m = 0; m < 36; m++) { act[m] = D.cube.total[m]; gm[m] = D.cube.totalGM[m]; } }
      else for (let i = 0; i < L.n; i++) { const c = D.customers[L.cust[i]]; if (!AD.match(c, f)) continue; act[L.month[i]] += L.net[i]; gm[L.month[i]] += L.net[i] - L.cost[i]; }
      const B = D.budget, plan = new Float64Array(37), planOk = f.seg < 0 && f.team < 0;
      for (let m = 0; m < 37; m++) plan[m] = f.region >= 0 ? B.region[f.region * 37 + m] : B.total[m];
      // forecast of the company, scaled to the slice by its share of the last twelve months
      const fc = SO.forecast(), l12 = sum(Array.from(act.slice(24, 36))), share = fc.last12 ? l12 / fc.last12 : 0, fcm = new Float64Array(48);
      fc.rows.forEach(r => { if (r.fc != null) fcm[r.t] = r.fc * share; });
      const [a1, b1] = D.meta.periods.ytd, [a0, b0] = D.meta.periods.pytd, s = (arr, a, b) => { let x = 0; for (let m = a; m <= b; m++) x += arr[m]; return x; };
      const yEnd = a1 + 11, rest = s(fcm, b1 + 1, yEnd), ytd = s(act, a1, b1), py = s(act, a0, b0), pl = s(plan, a1, b1), plYear = s(plan, a1, Math.min(36, yEnd));
      return { act, gm, plan, planOk, fcm, a1, b1, a0, b0, yEnd, ytd, py, pl, gm1: s(gm, a1, b1), gm0: s(gm, a0, b0), land: ytd + rest, rest, plYear, share };
    });
  };
  // what moved revenue against last year, by member of each dimension, ranked by euros
  AD.findings = function () {
    return memo('findings', () => {
      const f = AD.f(), L = D.lines, [a1, b1] = D.meta.periods.ytd, [a0, b0] = D.meta.periods.pytd, P = D.meta.preset;
      const dims = { region: new Map(), segment: new Map(), channel: new Map(), category: new Map() };
      const put = (m, k, v, now) => { const x = m.get(k) || { k, v1: 0, v0: 0 }; if (now) x.v1 += v; else x.v0 += v; m.set(k, x); };
      for (let i = D.monthStart[a0]; i < D.monthStart[b1 + 1]; i++) { const mo = L.month[i]; const now = mo >= a1 && mo <= b1, then = mo >= a0 && mo <= b0; if (!now && !then) continue;
        const c = D.customers[L.cust[i]]; if (!AD.match(c, f)) continue; const v = L.net[i];
        put(dims.region, c.region, v, now); put(dims.segment, c.segment, v, now); put(dims.channel, L.chan[i], v, now); put(dims.category, P === 'saas' ? L.prod[i] : D.products[L.prod[i]].cat, v, now); }
      const out = []; Object.keys(dims).forEach(d => dims[d].forEach(x => out.push({ dim: d, k: x.k, d: x.v1 - x.v0, v1: x.v1, v0: x.v0 })));
      return out.filter(x => x.v0 > 0 || x.v1 > 0).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    });
  };
  // gross margin this year against last year: volume, mix, list price, discount, purchase cost, new and lost products
  AD.marginBridge = function () {
    return memo('mbridge', () => {
      const f = AD.f(), L = D.lines, [a1, b1] = D.meta.periods.ytd, [a0, b0] = D.meta.periods.pytd, n = D.products.length;
      const q = [new Float64Array(n), new Float64Array(n)], net = [new Float64Array(n), new Float64Array(n)], lst = [new Float64Array(n), new Float64Array(n)], cost = [new Float64Array(n), new Float64Array(n)];
      for (let i = D.monthStart[a0]; i < D.monthStart[b1 + 1]; i++) { const mo = L.month[i], w = mo >= a1 && mo <= b1 ? 1 : mo >= a0 && mo <= b0 ? 0 : -1; if (w < 0) continue; if (!AD.match(D.customers[L.cust[i]], f)) continue;
        const p = L.prod[i], qq = Math.max(1e-9, L.qty[i]); q[w][p] += qq; net[w][p] += L.net[i]; lst[w][p] += L.list[i]; cost[w][p] += L.cost[i]; }
      let GM0 = 0, GM1 = 0, Q0 = 0, Q1 = 0, G0c = 0, sq1g0 = 0, list = 0, disc = 0, cst = 0, nw = 0, lost = 0;
      for (let p = 0; p < n; p++) { const g0 = net[0][p] - cost[0][p], g1 = net[1][p] - cost[1][p]; GM0 += g0; GM1 += g1;
        if (q[0][p] > 0 && q[1][p] > 0) { const u = x => x / q[0][p], v = x => x / q[1][p]; Q0 += q[0][p]; Q1 += q[1][p]; G0c += g0; sq1g0 += q[1][p] * u(g0);
          list += q[1][p] * (v(lst[1][p]) - u(lst[0][p])); disc += q[1][p] * ((v(net[1][p]) - v(lst[1][p])) - (u(net[0][p]) - u(lst[0][p]))); cst -= q[1][p] * (v(cost[1][p]) - u(cost[0][p])); }
        else if (q[1][p] > 0) nw += g1; else if (q[0][p] > 0) lost -= g0; }
      const g0bar = Q0 ? G0c / Q0 : 0, vol = (Q1 - Q0) * g0bar, mix = sq1g0 - Q1 * g0bar;
      const R1 = sum(Array.from(net[1])), R0 = sum(Array.from(net[0]));
      return { GM0, GM1, vol, mix, list, disc, cost: cst, nw, lost, R0, R1, m0: R0 ? GM0 / R0 : 0, m1: R1 ? GM1 / R1 : 0, gap: GM1 - (GM0 + vol + mix + list + disc + cst + nw + lost) };
    });
  };

  // ------------------------------------------------------------ A4 · deals: funnel, ageing, won and lost, speed
  const STAGES = ['lead', 'qualification', 'qualified', 'discovery', 'demo', 'proposal', 'negotiation', 'decision'];
  AD.deals = function () {
    return memo('deals', () => {
      const f = AD.f(), today = D.meta.today, inF = o => { const c = o.cust != null ? D.customers[o.cust] : null; if (c && !AD.match(c, f)) return false; if (!c && (f.region >= 0 || f.seg >= 0)) return false; if (f.team >= 0) { const r = D.reps[o.rep]; if (!r || repTeam(r) !== f.team) return false; } return true; };
      const all = D.opps.filter(inF), open = all.filter(o => o.status === 'open'), closed = all.filter(o => o.status !== 'open' && o.closed >= 24), won = closed.filter(o => o.status === 'won'), lost = closed.filter(o => o.status === 'lost');
      const st = STAGES.map(k => { const xs = open.filter(o => (o.stage || 'lead') === k); return { k, n: xs.length, v: sum(xs, o => o.value), wv: sum(xs, o => o.value * (o.prob || 0)) }; }).filter(x => x.n);
      // value won per quarter of last year as the run rate the pipeline must cover over the next quarter
      const Aw = won.length ? sum(won, o => o.value) / won.length : 0, w = closed.length ? won.length / closed.length : 0, G = sum(won, o => o.value) / 4 * SO.planGrowth();
      const inQ = open.filter(o => o.expClose <= 38), pv = sum(inQ, o => o.value), need = w ? G / w : 0;
      const age = o => today - o.createdDay, cyc = won.map(o => Math.max(1, (D.meta.months[Math.min(35, o.closed)].start + 15) - o.createdDay)).sort((a, b) => a - b);
      const reasons = {}; lost.forEach(o => { const k = o.lostReason || 'other'; const x = reasons[k] = reasons[k] || { k, n: 0, v: 0 }; x.n++; x.v += o.value; });
      const by = key => { const m = new Map(); closed.forEach(o => { const k = key(o); if (k == null) return; const x = m.get(k) || { k, won: 0, lost: 0, vw: 0 }; if (o.status === 'won') { x.won++; x.vw += o.value; } else x.lost++; m.set(k, x); }); return [...m.values()].map(x => Object.assign(x, { w: x.won / (x.won + x.lost), n: x.won + x.lost })).filter(x => x.n >= 3).sort((a, b) => b.w - a.w); };
      const qs = [0, 1, 2, 3].map(q => { const xs = all.filter(o => o.status !== 'open' && o.closed >= 24 + q * 3 && o.closed <= 26 + q * 3); const wn = xs.filter(o => o.status === 'won').length; return { q, n: xs.length, w: xs.length ? wn / xs.length : null }; });
      const avgDisc = xs => { const v = xs.filter(o => o.discount != null); return v.length ? sum(v, o => o.discount) / v.length : null; };
      return { all, open, closed, won, lost, st, w, Aw, G, need, pv, cov: need ? pv / need : 0, inQ: inQ.length, cyc, cycMed: cyc.length ? cyc[Math.floor(cyc.length / 2)] : 0,
        vel: cyc.length ? open.length * w * Aw / cyc[Math.floor(cyc.length / 2)] : 0, overdue: open.filter(o => o.expClose < 36), age,
        reasons: Object.values(reasons).sort((a, b) => b.v - a.v), bySeg: by(o => o.cust != null ? D.customers[o.cust].segment : null), byRep: by(o => o.rep), bySize: by(o => o.value < Aw * .5 ? 0 : o.value < Aw * 1.5 ? 1 : 2), qs,
        discWon: avgDisc(won), discLost: avgDisc(lost), pvAll: sum(open, o => o.value), wvAll: sum(open, o => o.value * (o.prob || 0)) };
    });
  };

  // ------------------------------------------------------------ A5 · prices, channels and one customer
  // discount and promotions by month (last 24 months) for the slice
  AD.prices = function () {
    return memo('prices', () => {
      const f = AD.f(), L = D.lines, lst = new Float64Array(36), net = new Float64Array(36), pro = new Float64Array(36), proL = new Float64Array(36);
      for (let i = D.monthStart[12]; i < D.monthStart[36]; i++) { if (!AD.match(D.customers[L.cust[i]], f) || L.list[i] <= 0) continue; const m = L.month[i]; lst[m] += L.list[i]; net[m] += L.net[i]; if (L.promo[i]) { pro[m] += L.net[i]; proL[m] += L.list[i]; } }
      const s = (a, x, y) => { let v = 0; for (let m = x; m <= y; m++) v += a[m]; return v; };
      const d1 = 1 - s(net, 24, 35) / (s(lst, 24, 35) || 1), d0 = 1 - s(net, 12, 23) / (s(lst, 12, 23) || 1);
      const disc = Array.from({ length: 36 }, (_, m) => lst[m] ? 1 - net[m] / lst[m] : null);
      const leaks = (SO.todo().all || []).filter(x => x.type === 'leak' && AD.match(D.customers[x.cust], f)).sort((a, b) => b.money - a.money);
      const C = SO.corridors(), l12 = SO.l12net();
      return { disc, d1, d0, net1: s(net, 24, 35), lst1: s(lst, 24, 35), pro1: s(pro, 24, 35), pro0: s(pro, 12, 23), net0: s(net, 12, 23), proD1: 1 - s(pro, 24, 35) / (s(proL, 24, 35) || 1), leaks, leakV: sum(leaks, x => x.money), corrLeak: C.leak, corrShare: l12 ? C.leak / l12 : 0, leakMax: State.a('leakMax') };
    });
  };
  // channel mix by month, each customer's main channel last year and this year, and the value of customers by number of channels
  AD.chan = function () {
    return memo('chan', () => {
      const f = AD.f(), L = D.lines, nC = D.channels.length, by = Array.from({ length: nC }, () => new Float64Array(36)), n = D.customers.length;
      const main = [new Float64Array(n * nC), new Float64Array(n * nC)];
      for (let i = D.monthStart[12]; i < D.monthStart[36]; i++) { const c = L.cust[i]; if (!AD.match(D.customers[c], f)) continue; const m = L.month[i], ch = L.chan[i]; by[ch][m] += L.net[i]; main[m >= 24 ? 1 : 0][c * nC + ch] += L.net[i]; }
      const mainOf = (w, c) => { let b = -1, bv = 0; for (let k = 0; k < nC; k++) { const v = main[w][c * nC + k]; if (v > bv) { bv = v; b = k; } } return b; };
      const flow = Array.from({ length: nC + 1 }, () => new Array(nC + 1).fill(0)); // last index = none / lost
      const multi = [0, 0, 0, 0].map(() => ({ n: 0, v: 0 }));
      for (let c = 0; c < n; c++) { const a = mainOf(0, c), b = mainOf(1, c); if (a < 0 && b < 0) continue; flow[a < 0 ? nC : a][b < 0 ? nC : b]++;
        if (b >= 0) { let k = 0, v = 0; for (let ch = 0; ch < nC; ch++) if (main[1][c * nC + ch] > 0) { k++; v += main[1][c * nC + ch]; } const x = multi[Math.min(3, k)]; x.n++; x.v += v; } }
      const tot = m => { let v = 0; for (let k = 0; k < nC; k++) v += by[k][m]; return v; };
      const share = (k, a, b) => { let x = 0, t_ = 0; for (let m = a; m <= b; m++) { x += by[k][m]; t_ += tot(m); } return t_ ? x / t_ : 0; };
      const digi = D.channels.map((k, i) => ['eshop', 'app', 'edi', 'autoRepl', 'portal', 'selfServe'].indexOf(k) >= 0 ? i : -1).filter(i => i >= 0);
      const dShare = (a, b) => sum(digi, k => share(k, a, b));
      return { by, tot, share, flow, multi, digi, d1: dShare(24, 35), d0: dShare(12, 23), nC };
    });
  };
  // one customer: the profile the seller reads before a visit
  AD.c360 = function (id) {
    return SO._memo('c360|' + id, () => {
      const c = D.customers[id]; if (!c) return null; const L = D.lines, nC = D.channels.length, P_ = D.meta.preset;
      const mon = new Float64Array(36), grp = new Map(), ch = new Float64Array(nC);
      for (let i = 0; i < L.n; i++) { if (L.cust[i] !== id) continue; const m = L.month[i]; mon[m] += L.net[i]; if (m >= 24) { const g = P_ === 'saas' ? L.prod[i] : D.products[L.prod[i]].cat; grp.set(g, (grp.get(g) || 0) + L.net[i]); ch[L.chan[i]] += L.net[i]; } }
      const A = D.activities, vis = new Array(36).fill(0); for (let i = 0; i < A.n; i++) if (A.cust[i] === id && A.type[i] !== 1) vis[A.month[i]] += A.n_[i];
      const deals = D.opps.filter(o => o.cust === id).sort((a, b) => b.created - a.created);
      const sp = AD.space(), rowSp = sp.top.find(x => x.r.id === id), r = AD.cust().find(x => x.id === id);
      return { c, mon, grp: [...grp.entries()].sort((a, b) => b[1] - a[1]), ch: Array.from(ch).map((v, k) => ({ k, v })).filter(x => x.v > 0).sort((a, b) => b.v - a.v), vis, deals, miss: rowSp ? rowSp.miss : [], r };
    });
  };

  // ------------------------------------------------------------ A6 · the plan for next year, bottom up: from today's base to the target
  // base (last 12 months) − customers we will lose + growth of kept customers + price + white space we win + new customers = projection;
  // the target is the base × the planned growth; the rest is the gap the levers must close
  AD.growth = function () {
    return memo('growth|' + State.a('planPrice') + '|' + State.a('gapWin'), () => {
      const Fl = AD.flow(), S = AD.space(), R0 = AD.custSum().V1, V0 = Fl.V0 || 1;
      const lost = -R0 * (Fl.Vlost / V0), keep = R0 * (Fl.Vstay / V0), price = R0 * State.a('planPrice'), cross = S.gap * State.a('gapWin'), nw = R0 * ((Fl.Vnew + Fl.Vback) / V0);
      const proj = R0 + lost + keep + price + cross + nw, target = R0 * SO.planGrowth();
      return { R0, lost, keep, price, cross, nw, proj, target, gap: target - proj, g: SO.planGrowth() };
    });
  };

  // ------------------------------------------------------------ self-test
  const base = SO.selfTest;
  SO.selfTest = function () {
    const r = base.apply(this, arguments), ok = (name, cond, detail) => r.results.push({ name, ok: !!cond, detail });
    const keep = State.LS.get(lsKey()); State.LS.set(lsKey(), Object.assign({}, EMPTY));
    try {
      const R = AD.cust(), s = AD.custSum();
      ok('app: unfiltered customers add up to the company (last 12 months)', Math.abs(s.V1 - SO.custValue().reduce((a, x) => a + (x > 0 ? x : 0), 0)) < 1 + s.V1 * 1e-9, { V1: Math.round(s.V1) });
      const mv = AD.custMoves(); ok('app: change by segment adds up to the total change', Math.abs(sum(mv.seg, x => x.d) - (s.V1 - s.V0)) < 1, {});
      const fl = AD.flow(); ok('app: customer flow is consistent (stay + new + back + lost)', fl.stay.length + fl.nw.length + fl.back.length + fl.lost.length <= R.length, {});
      const mb = AD.marginBridge(); ok('app: margin bridge closes (last year + effects = this year)', Math.abs(mb.gap) < 1 + Math.abs(mb.GM1) * 1e-6, { gap: Math.round(mb.gap) });
    } finally { State.LS.set(lsKey(), keep || Object.assign({}, EMPTY)); }
    r.ok = r.results.every(x => x.ok);
    return r;
  };
})();
