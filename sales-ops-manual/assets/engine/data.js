/* Sales Ops Manual · deterministic, causal demo-data generator (worker-safe).
   SODataEngine.generate({preset, seed, scale}) → raw object (typed arrays + plain objects, transferable).
   SODataEngine.hydrate(raw) adds helper methods (agg, cust, rep, prod …) on the main thread.
   Causes (visits, vacancies, price rises, digital adoption, replenishment, supply issues …) create effects that the
   analyses later find. True effect sizes are kept in D.truth for self-tests only. Needs names.js and geo.js. */
(function (G) {
  'use strict';
  const NM = G.SONames, GEO = G.SOGeo;

  // ---------- random ----------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(...p) { let h = 2166136261; const s = p.join('|'); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mkR(seed) {
    const f = mulberry32(seed);
    let spare = null;
    f.n = () => { if (spare !== null) { const s = spare; spare = null; return s; } let u = 0, v = 0; while (u === 0) u = f(); v = f(); const m = Math.sqrt(-2 * Math.log(u)); spare = m * Math.sin(2 * Math.PI * v); return m * Math.cos(2 * Math.PI * v); };
    f.ln = (med, s) => med * Math.exp(s * f.n());
    f.pois = lam => { if (lam <= 0) return 0; if (lam > 40) return Math.max(0, Math.round(lam + Math.sqrt(lam) * f.n())); const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= f(); } while (p > L); return k - 1; };
    f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
    f.pick = a => a[Math.floor(f() * a.length)];
    f.wpick = w => { let s = 0; for (let i = 0; i < w.length; i++) s += w[i]; let x = f() * s; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; };
    f.chance = p => f() < p;
    f.u = (a, b) => a + (b - a) * f();
    return f;
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sigmoid = x => 1 / (1 + Math.exp(-x));

  // ---------- calendar: Dec 2023 … Nov 2026 (+ Dec 2026 for plan only) ----------
  const HOL = ['01-01', '01-02', '05-01', '06-25', '08-15', '11-01', '12-25', '12-26', '2024-04-01', '2025-04-21', '2026-04-06'];
  function calendar() {
    const months = []; let d = 0;
    for (let i = 0; i <= 36; i++) {
      const y = 2023 + Math.floor((11 + i) / 12), mo = (11 + i) % 12;
      const days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      let wd = 0; const wdl = [];
      for (let k = 1; k <= days; k++) {
        const dow = new Date(Date.UTC(y, mo, k)).getUTCDay();
        const md = String(mo + 1).padStart(2, '0') + '-' + String(k).padStart(2, '0');
        if (dow !== 0 && dow !== 6 && HOL.indexOf(md) < 0 && HOL.indexOf(y + '-' + md) < 0) { wd++; wdl.push(d + k - 1); }
      }
      months.push({ i, y, m: mo, start: d, days, workdays: wd, wdl });
      d += days;
    }
    const avgWd = months.slice(0, 36).reduce((s, x) => s + x.workdays, 0) / 36;
    return {
      months, nDays: months[35].start + months[35].days, today: months[35].start + months[35].days - 1, avgWd,
      periods: { ytd: [25, 35], pytd: [13, 23], l12: [24, 35], p12: [12, 23], y1: [1, 12], y2: [13, 24], all: [0, 35] }
    };
  }

  // ---------- columnar line store ----------
  const LCOLS = { day: Uint16Array, month: Uint8Array, cust: Uint16Array, prod: Uint16Array, qty: Float32Array, net: Float32Array, cost: Float32Array, list: Float32Array, chan: Uint8Array, rep: Uint8Array, branch: Uint8Array, ord: Uint32Array, promo: Uint8Array, first: Uint8Array, kind: Uint8Array };
  function Lines(cap) { this.n = 0; this.cap = cap; for (const k in LCOLS) this[k] = new LCOLS[k](cap); }
  Lines.prototype.grow = function () { this.cap *= 2; for (const k in LCOLS) { const a = new LCOLS[k](this.cap); a.set(this[k]); this[k] = a; } };
  Lines.prototype.push = function (day, month, cust, prod, qty, net, cost, list, chan, rep, branch, ord, promo, first, kind) {
    if (this.n === this.cap) this.grow();
    const i = this.n++;
    this.day[i] = day; this.month[i] = month; this.cust[i] = cust; this.prod[i] = prod; this.qty[i] = qty; this.net[i] = net; this.cost[i] = cost; this.list[i] = list;
    this.chan[i] = chan; this.rep[i] = rep; this.branch[i] = branch; this.ord[i] = ord; this.promo[i] = promo; this.first[i] = first; this.kind[i] = kind;
  };
  Lines.prototype.finish = function () { const o = { n: this.n }; for (const k in LCOLS) o[k] = this[k].slice(0, this.n); return o; };

  // activities (month, cust, rep, type, n); cust 65535 = prospect / not a customer
  function Acts(cap) { this.n = 0; this.cap = cap; this.month = new Uint8Array(cap); this.cust = new Uint16Array(cap); this.rep = new Uint8Array(cap); this.type = new Uint8Array(cap); this.cnt = new Uint16Array(cap); }
  Acts.prototype.push = function (m, c, r, t, n) {
    if (!n) return;
    if (this.n === this.cap) { this.cap *= 2; for (const k of ['month', 'cust', 'rep', 'type', 'cnt']) { const a = new this[k].constructor(this.cap); a.set(this[k]); this[k] = a; } }
    const i = this.n++; this.month[i] = m; this.cust[i] = c; this.rep[i] = r; this.type[i] = t; this.cnt[i] = n;
  };
  Acts.prototype.finish = function () { return { n: this.n, month: this.month.slice(0, this.n), cust: this.cust.slice(0, this.n), rep: this.rep.slice(0, this.n), type: this.type.slice(0, this.n), n_: this.cnt.slice(0, this.n) }; };

  // ---------- shared helpers ----------
  function cumW(arr) { const c = new Float64Array(arr.length); let s = 0; for (let i = 0; i < arr.length; i++) { s += arr[i]; c[i] = s; } return c; }
  function pickCum(r, c) { const x = r() * c[c.length - 1]; let lo = 0, hi = c.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (c[mid] > x) hi = mid; else lo = mid + 1; } return lo; }
  function normSeason(a) { const m = a.reduce((s, x) => s + x, 0) / 12; return a.map(x => x / m); }
  function ramp(t, tau) { return t < 0 ? 0 : 1 - Math.exp(-(t + .5) / tau); }
  function territories(r, geo, custCount, k, eligible) {
    // weighted Lloyd's on cells: returns owner index per cell (0..k-1) and seed cell per territory
    const cells = geo.cells.filter((c, i) => eligible ? eligible(i) : true);
    const w = cells.map(c => custCount[c.id] + .2);
    const cw = cumW(w);
    let seeds = [];
    for (let g = 0; seeds.length < k && g < 5000; g++) { const c = cells[pickCum(r, cw)]; if (seeds.every(s => Math.hypot(s.x - c.x, s.y - c.y) > 14 - g / 400)) seeds.push({ x: c.x, y: c.y }); }
    while (seeds.length < k) seeds.push({ x: cells[seeds.length % cells.length].x, y: cells[seeds.length % cells.length].y });
    const own = new Int16Array(geo.cells.length).fill(-1);
    for (let it = 0; it < 7; it++) {
      cells.forEach(c => { let b = 0, bd = 1e9; seeds.forEach((s, i) => { const d = Math.hypot(s.x - c.x, s.y - c.y); if (d < bd) { bd = d; b = i; } }); own[c.id] = b; });
      const sx = new Float64Array(k), sy = new Float64Array(k), sw = new Float64Array(k);
      cells.forEach((c, j) => { const o = own[c.id]; sx[o] += c.x * w[j]; sy[o] += c.y * w[j]; sw[o] += w[j]; });
      seeds = seeds.map((s, i) => sw[i] ? { x: sx[i] / sw[i], y: sy[i] / sw[i] } : s);
    }
    const home = seeds.map(s => { let b = 0, bd = 1e9; cells.forEach(c => { const d = Math.hypot(s.x - c.x, s.y - c.y); if (d < bd) { bd = d; b = c.id; } }); return b; });
    return { own, home };
  }
  function makeRep(id, namer, role, extra) {
    return Object.assign({ id, name: namer.person(), role, team: null, manager: null, region: 0, home: 0, hired: -24, left: null, vacantFrom: null, vacantTo: null, replaces: null, replacedBy: null, visitRate: 1, discBias: 0, skill: 1 }, extra || {});
  }

  // cubes + budget + synthetic manager forecasts, identical for every preset
  function buildCubes(D) {
    const L = D.lines, nC = D.customers.length, nR = D.reps.length, nCat = D.cats.length, nCh = D.channels.length, nReg = D.regions.length;
    const M = 36;
    const cube = {
      custMonth: new Float32Array(nC * M), custMonthGM: new Float32Array(nC * M), custMonthOrders: new Uint16Array(nC * M), custMonthLines: new Uint16Array(nC * M),
      repMonth: new Float32Array(nR * M), catMonth: new Float32Array(nCat * M), chanMonth: new Float32Array(nCh * M), chanMonthOrders: new Float32Array(nCh * M), regionMonth: new Float32Array(nReg * M),
      total: new Float64Array(M), totalGM: new Float64Array(M), totalOrders: new Float64Array(M), totalLines: new Float64Array(M), totalList: new Float64Array(M), activeCust: new Uint16Array(M),
      kindMonth: new Float64Array(4 * M)
    };
    const prodCat = new Uint8Array(D.products.length); D.products.forEach(p => prodCat[p.id] = p.cat);
    const custReg = new Uint8Array(nC); D.customers.forEach(c => custReg[c.id] = c.region);
    for (let i = 0; i < L.n; i++) {
      const m = L.month[i], c = L.cust[i], net = L.net[i], gm = net - L.cost[i];
      cube.custMonth[c * M + m] += net; cube.custMonthGM[c * M + m] += gm; cube.custMonthLines[c * M + m]++;
      if (L.first[i]) { cube.custMonthOrders[c * M + m]++; cube.totalOrders[m]++; cube.chanMonthOrders[L.chan[i] * M + m]++; }
      if (L.rep[i] !== 255) cube.repMonth[L.rep[i] * M + m] += net;
      cube.catMonth[prodCat[L.prod[i]] * M + m] += net; cube.chanMonth[L.chan[i] * M + m] += net; cube.regionMonth[custReg[c] * M + m] += net;
      cube.total[m] += net; cube.totalGM[m] += gm; cube.totalLines[m]++; cube.totalList[m] += L.list[i]; cube.kindMonth[L.kind[i] * M + m] += net;
    }
    for (let c = 0; c < nC; c++) for (let m = 0; m < M; m++) if (cube.custMonthLines[c * M + m]) cube.activeCust[m]++;
    D.cube = cube;
    D.monthStart = new Uint32Array(37); { let m = 0; for (let i = 0; i < L.n; i++) { while (m <= L.month[i]) D.monthStart[m++] = i; } while (m <= 36) D.monthStart[m++] = L.n; }
  }
  function buildBudget(D, r, growth) {
    const cube = D.cube, M = 36, nC = D.customers.length;
    const total = new Float32Array(37);
    for (let m = 0; m <= 36; m++) {
      if (m <= 12) total[m] = cube.total[m] * (1 + r.n() * .015);
      else { const g = m <= 24 ? growth[0] : growth[1]; total[m] = cube.total[m - 12] * g; }
    }
    // shares from the same month last year (own month for the first year)
    function dimBudget(arr, n) {
      const out = new Float32Array(n * 37);
      for (let m = 0; m <= 36; m++) {
        const src = m <= 12 ? Math.min(m, 35) : m - 12; let s = 0;
        for (let k = 0; k < n; k++) s += arr[k * M + src];
        for (let k = 0; k < n; k++) out[k * 37 + m] = s ? total[m] * arr[k * M + src] / s : 0;
      }
      return out;
    }
    // rep budget: customers' last-year revenue credited to their rep of record at month m
    const rep = new Float32Array(D.reps.length * 37);
    const repAt = D._repAtMonth;
    for (let m = 0; m <= 36; m++) {
      const src = m <= 12 ? Math.min(m, 35) : m - 12; let s = cube.total[src] || 1;
      // SaaS: renewals are credited to the success manager and new business to the account executive, so the budget follows last year's credited revenue
      if (D.meta.preset === 'saas') { for (let r = 0; r < D.reps.length; r++) { const v = cube.repMonth[r * M + src]; if (v) rep[r * 37 + m] += total[m] * v / s; } continue; }
      for (let c = 0; c < nC; c++) {
        const v = cube.custMonth[c * M + src]; if (!v) continue;
        const rr = repAt(c, Math.min(m, 35)); if (rr === 255) continue;
        rep[rr * 37 + m] += total[m] * v / s;
      }
    }
    D.budget = { months: 37, total, rep, region: dimBudget(cube.regionMonth, D.regions.length), cat: dimBudget(cube.catMonth, D.cats.length), chan: dimBudget(cube.chanMonth, D.channels.length), growth };
  }
  function buildMgrForecast(D, r) {
    const mgrs = D.reps.filter(x => x.role === 'manager'), M = 36;
    const bias = [-.06, .05, .0, .012, -.02, .03];
    const f = new Float32Array(mgrs.length * M), a = new Float32Array(mgrs.length * M);
    mgrs.forEach((g, gi) => {
      const team = D.reps.filter(x => x.manager === g.id).map(x => x.id);
      for (let m = 0; m < M; m++) {
        let act = 0; team.forEach(t => act += D.cube.repMonth[t * M + m]);
        a[gi * M + m] = act;
        f[gi * M + m] = act * (1 + bias[gi % bias.length] + r.n() * .035);
      }
      g.fcBias = bias[gi % bias.length];
    });
    D.mgrForecast = { synthetic: true, managers: mgrs.map(g => g.id), forecast: f, actual: a };
  }
  function finishCustomers(D) {
    const cal = D.meta, M = 36, L = D.lines;
    const last = new Int32Array(D.customers.length).fill(-1), first = new Int32Array(D.customers.length).fill(-1);
    const gaps = D.customers.map(() => []);
    const prevOrderDay = new Int32Array(D.customers.length).fill(-1);
    const chans = D.customers.map(() => new Set());
    const l12 = D.meta.months[24].start;
    for (let i = 0; i < L.n; i++) {
      const c = L.cust[i], d = L.day[i];
      if (first[c] < 0 || d < first[c]) first[c] = d;
      if (d > last[c]) last[c] = d;
      if (L.first[i] && L.kind[i] !== 2) { if (d >= l12 && prevOrderDay[c] >= 0 && d > prevOrderDay[c]) gaps[c].push(d - prevOrderDay[c]); if (d > prevOrderDay[c]) prevOrderDay[c] = d; }
      if (d >= l12) chans[c].add(L.chan[i]);
    }
    D.customers.forEach(c => {
      c.firstOrderDay = first[c.id]; c.lastOrderDay = last[c.id];
      c.daysSince = last[c.id] >= 0 ? cal.today - last[c.id] : null;
      const g = gaps[c.id].sort((a, b) => a - b);
      c.orders12 = g.length + (g.length ? 1 : 0);
      if (c.cadence !== null) { c.cadence = g.length >= 2 ? g[g.length >> 1] : (g.length ? g[0] : c.cadence0); c.overdue = c.daysSince !== null && c.cadence ? +(c.daysSince / c.cadence).toFixed(2) : null; }
      c.channels = [...chans[c.id]].sort();
      let r12 = 0, p12 = 0; for (let m = 24; m < 36; m++) r12 += D.cube.custMonth[c.id * M + m]; for (let m = 12; m < 24; m++) p12 += D.cube.custMonth[c.id * M + m];
      c.rev12 = Math.round(r12); c.revPrev12 = Math.round(p12);
      c.status = c.churned !== null && c.churned <= 35 ? 'lost' : (c.acquired >= 24 ? 'new' : 'active');
    });
  }

  // =====================================================================================
  // DISTRIBUTION · B2B repeat purchase
  // =====================================================================================
  function genDistribution(ctx) {
    const { cal, geo, namer, R, scale } = ctx;
    const r0 = R('setup');
    const SEG = ['auto', 'metal', 'wood', 'construction', 'installers', 'industry', 'fleet'];
    const SEGW = [.22, .16, .12, .2, .14, .08, .08];
    const DRIVER = ['bays', 'employees', 'employees', 'employees', 'employees', 'employees', 'vehicles'];
    const BETA = [2400, 260, 300, 220, 520, 140, 380];
    const SUF = [['Auto', 'Garage', 'Motors', 'Car Service'], ['Metal', 'Steelworks', 'Fabrication', 'Engineering'], ['Joinery', 'Woodworks', 'Interiors', 'Carpentry'], ['Build', 'Construction', 'Builders', 'Roofing'], ['Installations', 'Electric', 'Heating', 'Plumbing'], ['Industries', 'Manufacturing', 'Components', 'Plant'], ['Logistics', 'Transport', 'Fleet', 'Haulage']];
    const CATS = ['fasteners', 'anchors', 'chemicals', 'handtools', 'powertools', 'abrasives', 'ppe', 'workshop', 'electrical', 'storage'];
    const SUBS = [['screws', 0, 14, 1], ['bolts', 0, 18, 1], ['nuts', 0, 9, 1], ['washers', 0, 7, 1], ['chemanchor', 1, 22, 1], ['plugs', 1, 11, 1], ['frames', 1, 28, 0], ['lubricants', 2, 12, 1], ['cleaners', 2, 9, 1], ['adhesives', 2, 15, 1], ['sealants', 2, 11, 1],
      ['spanners', 3, 35, 0], ['screwdrivers', 3, 22, 0], ['pliers', 3, 28, 0], ['measuring', 3, 40, 0], ['drills', 4, 260, 0], ['grinders', 4, 210, 0], ['batteries', 4, 120, 0], ['bits', 4, 16, 1], ['discs', 5, 6, 1], ['sandpaper', 5, 9, 1], ['brushes', 5, 14, 1],
      ['gloves', 6, 8, 1], ['eyewear', 6, 12, 0], ['workwear', 6, 45, 0], ['hearing', 6, 6, 1], ['lifting', 7, 380, 0], ['trolleys', 7, 290, 0], ['compressors', 7, 520, 0], ['cables', 8, 24, 1], ['connectors', 8, 10, 1], ['lighting', 8, 55, 0], ['boxes', 9, 30, 0], ['shelving', 9, 240, 0]];
    const PREF = [[3, 1, 4, 3, 2, 3, 2, 3, 2, 1], [4, 2, 3, 3, 3, 4, 3, 2, 1, 2], [5, 3, 3, 3, 3, 4, 2, 1, 1, 1], [4, 5, 3, 3, 3, 2, 3, 1, 2, 1], [3, 4, 2, 3, 2, 1, 2, 1, 5, 1], [4, 2, 3, 3, 2, 3, 4, 2, 2, 3], [3, 1, 4, 3, 1, 1, 2, 3, 2, 2]];
    const SEASON = SEG.map(s => normSeason(s === 'construction' ? [.72, .8, 1, 1.1, 1.15, 1.15, 1.1, .85, 1.12, 1.08, .95, .7] : s === 'auto' ? [.9, .9, 1.12, 1.15, 1, .95, .95, .8, 1, 1.18, 1.2, .85] : [.92, .95, 1.05, 1.05, 1.05, 1.02, .98, .82, 1.05, 1.08, 1.05, .82]));
    const CH = ['field', 'phone', 'branch', 'eshop', 'app', 'edi', 'autoRepl'];
    const SIZE = ['S', 'M', 'L', 'KA'];
    const WBAND = [[800, 4000], [4000, 12000], [12000, 40000], [40000, 160000]];
    const CAD = [[80, 150], [35, 65], [14, 28], [7, 14]];
    const LPO = [2, 2.7, 3.5, 4.2];
    const VREF = [3, 8, 16, 24];
    const RHO = [.2, .27, .32, .35];
    const HAZ = [.009, .0055, .0035, .0018];
    const truth = { b: SEG.map((s, i) => +(0.10 + .03 * i % .15 + .05).toFixed(3)), digital: { F: 1.12, Lmult: .92, M: 1.08 }, autoRepl: { F: 1.25, M: 1.18 }, did: { field: 'autoReplenishSince', effect: .18, label: 'autoRepl' } };

    // products
    const rp = R('products');
    const products = [], subs = SUBS.map((s, i) => ({ id: i, key: s[0], cat: s[1], consumable: !!s[3], products: [] }));
    const nProd = Math.round(800 * Math.min(1.2, Math.max(.6, scale)));
    const perSub = SUBS.map(() => 15 + rp() * 17); const ps = perSub.reduce((a, b) => a + b, 0);
    SUBS.forEach((s, si) => {
      const k = Math.max(6, Math.round(perSub[si] / ps * nProd));
      const prices = [];
      for (let j = 0; j < k; j++) prices.push(+(s[2] * Math.exp(.55 * rp.n())).toFixed(2));
      const sorted = prices.slice().sort((a, b) => a - b);
      prices.forEach((pr, j) => {
        const id = products.length, tier = pr <= sorted[Math.floor(k / 3)] ? 0 : pr <= sorted[Math.floor(2 * k / 3)] ? 1 : 2;
        const code = String.fromCharCode(65 + (si % 26)) + String.fromCharCode(65 + Math.floor(rp() * 26)) + '-' + rp.int(100, 999);
        const launch = rp() < .05 ? rp.int(3, 30) : null;
        products.push({ id, name: code, sub: si, cat: s[1], list: Math.max(.5, pr), cost: +(pr * (1 - rp.u(.45, .62))).toFixed(2), consumable: !!s[3], tier, launch, pop: Math.pow(rp(), 1.6) + .05 });
        subs[si].products.push(id);
      });
    });
    const subCum = subs.map(s => cumW(s.products.map(p => products[p].pop)));
    const prodList = new Float32Array(products.length), prodCost = new Float32Array(products.length);
    products.forEach(p => { prodList[p.id] = p.list; prodCost[p.id] = p.cost; });

    // geography: customers per cell
    const cellCum = cumW(geo.cells.map(c => c.w));
    const branchRegs = geo.regions.slice().sort((a, b) => b.businesses - a.businesses).slice(0, 6);
    const branches = branchRegs.map((g, i) => ({ id: i, name: g.name, region: g.id, cell: g.cap, x: g.x, y: g.y }));

    // customers
    const rc = R('customers');
    const customers = [];
    function newCustomer(acqM, extra) {
      const id = customers.length;
      let seg = rc.wpick(SEGW);
      const szW = seg === 5 ? [.35, .35, .2, .1] : [.62, .25, .1, .03];
      const sz = rc.wpick(szW);
      const W = Math.exp(rc.u(Math.log(WBAND[sz][0]), Math.log(WBAND[sz][1])));
      const cell = pickCum(rc, cellCum), C = geo.cells[cell];
      let br = 0, bk = 1e9; branches.forEach(b => { const d = Math.hypot(b.x - C.x, b.y - C.y); if (d < bk) { bk = d; br = b.id; } });
      const k = [4, 6, 9, 13][sz] + rc.int(-1, 2);
      const fp = []; const catW = PREF[seg].slice();
      for (let t = 0; t < 60 && fp.length < k; t++) { const cat = rc.wpick(catW); const cand = subs.filter(s => s.cat === cat); const s = rc.pick(cand).id; if (fp.indexOf(s) < 0) fp.push(s); }
      const c = {
        id, code: 'C' + String(id + 10001), name: namer.company(SUF[seg].concat([''])), segment: seg, size: SIZE[sz], sz,
        driver: DRIVER[seg], X: Math.max(1, Math.round(W / BETA[seg])), potential: Math.round(W),
        region: C.reg, cell, x: +(C.x + rc.u(-3, 3)).toFixed(1), y: +(C.y + rc.u(-3, 3)).toFixed(1), branch: br, branchKm: +bk.toFixed(1),
        rep: 255, rep0: 255, acquired: acqM, churned: null, churnCause: null, reactivated: [],
        cadence0: Math.round(Math.exp(rc.u(Math.log(CAD[sz][0]), Math.log(CAD[sz][1])))), cadence: 0, lpo: LPO[sz] * rc.ln(1, .15),
        priceSens: +clamp(rc.ln(sz === 0 ? 1.2 : 1, .35), .4, 2.5).toFixed(2), discBase: [.08, .12, .16, .22][sz] + rc.n() * .02,
        digitalSince: null, autoReplenishSince: null, freeDelivery: rc() < [.2, .45, .7, .9][sz], payDays: [30, 45, 60, 75][sz] + rc.int(-10, 15), rebate: +([0, .005, .015, .025][sz] * rc.u(.5, 1.5)).toFixed(4),
        fp, drift: null, contract: sz >= 2 && rc() < .4
      };
      c.cadence = c.cadence0;
      // hidden (truth) state
      c._sow = clamp(.45 + rc.n() * .17 + (sz === 3 ? .1 : 0), .1, .9);
      c._b = truth.b[seg] * rc.ln(1, .2); c._rho = RHO[sz]; c._vref = VREF[sz];
      c._vh = [VREF[sz] / 12, VREF[sz] / 12, VREF[sz] / 12];
      c._decl = -1; c._lost = false;
      Object.assign(c, extra || {});
      customers.push(c);
      return c;
    }
    const n0 = Math.round(5000 * scale);
    for (let i = 0; i < n0; i++) {
      const c = newCustomer(-1 - Math.floor(Math.pow(rc(), .8) * 120));
      if (rc() < [.08, .15, .25, .35][c.sz]) c.digitalSince = -1 - rc.int(0, 30);
    }
    // prior replenishment systems
    const eligAR = c => c.sz >= 1 && [0, 1, 3, 5, 6].indexOf(c.segment) >= 0;
    { const el = customers.filter(eligAR); for (let k = 0; k < Math.round(40 * scale) && el.length; k++) { const j = Math.floor(rc() * el.length); if (el[j].autoReplenishSince === null) el[j].autoReplenishSince = -1 - rc.int(0, 20); } }
    // frequency drift (part of purchases moves to a competitor during 2026)
    customers.forEach(c => { const p = .15 * ((c.segment === 3 || c.segment === 0) ? 1.5 : .7); if (rc() < p) c.drift = { from: rc.int(22, 27), f: rc.u(.75, .9) }; });

    // reps and territories
    const rr = R('reps');
    const custCount = new Float64Array(geo.cells.length); customers.forEach(c => { if (c.sz < 3) custCount[c.cell]++; });
    const nF = Math.max(12, Math.round(50 * scale));
    const terr = territories(rr, geo, custCount, nF);
    const reps = [];
    // managers by region groups (west → east)
    const regOrder = geo.regions.slice().sort((a, b) => a.x - b.x).map(g => g.id);
    const mgrOfReg = new Int16Array(12); regOrder.forEach((g, i) => mgrOfReg[g] = Math.floor(i / 3));
    for (let g = 0; g < 4; g++) reps.push(makeRep(reps.length, namer, 'manager', { hired: -60, region: regOrder[g * 3] }));
    const field0 = [];
    for (let k = 0; k < nF; k++) {
      const home = terr.home[k];
      const rep = makeRep(reps.length, namer, 'field', { home, region: geo.cells[home].reg, hired: -rr.int(8, 140), visitRate: +rr.u(.82, 1.18).toFixed(2), discBias: +rr.u(-.03, .06).toFixed(3), skill: +rr.u(.85, 1.15).toFixed(2) });
      rep.manager = reps[mgrOfReg[rep.region]].id; rep.team = rep.manager; reps.push(rep); field0.push(rep.id);
    }
    const nInside = Math.max(2, Math.round(6 * scale));
    for (let k = 0; k < nInside; k++) reps.push(makeRep(reps.length, namer, 'inside', { region: regOrder[(k * 2) % 12], manager: reps[k % 4].id, team: reps[k % 4].id, hired: -rr.int(6, 80) }));
    const kam = [];
    for (let k = 0; k < 3; k++) { const rep = makeRep(reps.length, namer, 'kam', { region: regOrder[k * 4], home: geo.regions[regOrder[k * 4]].cap, manager: reps[k].id, team: reps[k].id, hired: -rr.int(20, 120), visitRate: rr.u(.9, 1.1), discBias: rr.u(0, .05), skill: rr.u(.95, 1.15) }); reps.push(rep); kam.push(rep.id); }
    // cell owner timeline
    const cellRep = new Int16Array(geo.cells.length); geo.cells.forEach(c => cellRep[c.id] = field0[terr.own[c.id]] ?? field0[0]);
    const timeline = []; // {m, apply()}
    const events = [];
    // 3 departures with vacancies, then replacements
    const leavers = []; const usedReg = new Set();
    for (const rid of field0.slice().sort(() => rr() - .5)) { const rg = reps[rid].region; if (!usedReg.has(rg)) { usedReg.add(rg); leavers.push(rid); } if (leavers.length === 3) break; }
    [[13, 3], [18, 2], [26, 4]].forEach(([m, vac], i) => {
      const old = reps[leavers[i]]; old.left = m; old.vacantFrom = m; old.vacantTo = m + vac - 1;
      const nr = makeRep(reps.length, namer, 'field', { home: old.home, region: old.region, manager: old.manager, team: old.team, hired: m + vac, replaces: old.id, visitRate: +rr.u(.9, 1.15).toFixed(2), discBias: +rr.u(-.02, .05).toFixed(3), skill: +rr.u(.85, 1.1).toFixed(2) });
      old.replacedBy = nr.id; reps.push(nr);
      timeline.push({ m, f: () => { for (let c = 0; c < cellRep.length; c++) if (cellRep[c] === old.id) cellRep[c] = -1 - old.id; } });
      timeline.push({ m: m + vac, f: () => { for (let c = 0; c < cellRep.length; c++) if (cellRep[c] === -1 - old.id) cellRep[c] = nr.id; } });
      events.push({ month: m, type: 'repLeft', key: 'ev.repLeft', vars: { rep: old.id, months: vac } });
      events.push({ month: m + vac, type: 'repHired', key: 'ev.repReplaced', vars: { rep: nr.id } });
    });
    // 4 new hires split the busiest territories
    [20, 22, 25, 27].forEach(m => {
      const nr = makeRep(reps.length, namer, 'field', { hired: m, visitRate: +rr.u(.9, 1.15).toFixed(2), discBias: +rr.u(-.02, .05).toFixed(3), skill: +rr.u(.85, 1.1).toFixed(2) });
      reps.push(nr);
      timeline.push({ m, f: () => {
        const load = new Map(); for (let c = 0; c < cellRep.length; c++) if (cellRep[c] >= 0) load.set(cellRep[c], (load.get(cellRep[c]) || 0) + custCount[c]);
        let big = -1, bl = -1; load.forEach((v, k) => { if (v > bl) { bl = v; big = k; } });
        const B = reps[big]; nr.region = B.region; nr.manager = B.manager; nr.team = B.team;
        const H = geo.cells[B.home];
        const cells = []; for (let c = 0; c < cellRep.length; c++) if (cellRep[c] === big) cells.push(c);
        cells.sort((a, b) => Math.hypot(geo.cells[b].x - H.x, geo.cells[b].y - H.y) - Math.hypot(geo.cells[a].x - H.x, geo.cells[a].y - H.y));
        const take = cells.slice(0, Math.max(1, Math.floor(cells.length / 2)));
        take.forEach(c => cellRep[c] = nr.id); nr.home = take[take.length >> 1];
        nr.splitFrom = big;
      } });
      events.push({ month: m, type: 'repHired', key: 'ev.repNew', vars: { rep: nr.id } });
    });
    events.push({ month: 6, type: 'launch', key: 'ev.webshop' });
    events.push({ month: 13, type: 'price', key: 'ev.priceUp', vars: { pct: 3.5 } });
    events.push({ month: 25, type: 'price', key: 'ev.priceUp', vars: { pct: 2.9 } });
    events.push({ month: 22, type: 'supply', key: 'ev.supply', vars: { months: 3 } });
    events.push({ month: 6, type: 'program', key: 'ev.autoRepl' });
    timeline.sort((a, b) => a.m - b.m);
    const priceIdx = m => m < 13 ? 1 : m < 25 ? 1.035 : 1.035 * 1.029;
    const costIdx = m => Math.pow(1.0016, m);

    const kamOf = c => kam[mgrOfReg[c.region] % 3];
    function repOf(c) { if (c.sz === 3) return kamOf(c); const o = cellRep[c.cell]; return o; }
    // per-rep capacity factor (recomputed after territory changes)
    let capF = new Float64Array(reps.length + 8).fill(1);
    function recomputeCap(m) {
      const need = new Float64Array(reps.length + 8);
      customers.forEach(c => { if (c._lost || c.acquired > m) return; const o = repOf(c); if (o < 0) return; need[o] += c._vref * (.75 + .25 + c._theta) ; });
      capF = new Float64Array(reps.length + 8).fill(1);
      for (let i = 0; i < reps.length; i++) { const avail = 1700 * .45; if (need[i] > avail) capF[i] = avail / need[i]; }
    }
    customers.forEach(c => { c._theta = .25 + .35 * GEO.driveH(geo, c.cell, reps[c.sz === 3 ? kamOf(c) : (cellRep[c.cell] >= 0 ? cellRep[c.cell] : field0[0])].home); });

    // promotions: 12 products per month
    const rpr = R('promo');
    const promo = []; for (let m = 0; m < 36; m++) { const set = new Set(); while (set.size < 12) set.add(rpr.int(0, products.length - 1)); promo.push([...set]); }
    const promoBySub = promo.map(list => { const mp = new Map(); list.forEach(p => { const s = products[p].sub; if (!mp.has(s)) mp.set(s, p); }); return mp; });

    // simulation
    const L = new Lines(Math.round(360000 * scale) + 1000), A = new Acts(Math.round(90000 * scale) + 1000);
    const rs = R('sim'), ra = R('acq'), rd = R('digital'), rq = R('lines');
    let ord = 0;
    const insideIds = reps.filter(x => x.role === 'inside').map(x => x.id);
    let ti = 0;
    for (let m = 0; m < 36; m++) {
      const mo = cal.months[m];
      while (ti < timeline.length && timeline[ti].m <= m) { timeline[ti].f(); ti++; if (ti === timeline.length || timeline[ti].m > m) recomputeCap(m); }
      if (m === 0) recomputeCap(0);
      const wdF = mo.workdays / cal.avgWd;
      // acquisitions
      let hiresBoost = 0; reps.forEach(x => { if (x.role === 'field' && x.hired >= 0 && m - x.hired >= 0 && m - x.hired < 12) hiresBoost += .07; });
      const nNew = ra.pois(32 * scale * (1 + hiresBoost) * (mo.m === 7 || mo.m === 11 ? .7 : 1));
      for (let k = 0; k < nNew; k++) { const c = newCustomer(m); c._theta = .25 + .35 * GEO.driveH(geo, c.cell, reps[c.sz === 3 ? kamOf(c) : (cellRep[c.cell] >= 0 ? cellRep[c.cell] : field0[0])].home); c._sow *= .75; if (c.drift === null && rc() < .1) c.drift = { from: rc.int(22, 27), f: rc.u(.78, .9) }; }
      // replenishment installs
      if (m >= 6 && m <= 33) {
        const k = ra.pois(5 * scale);
        const el = customers.filter(c => eligAR(c) && !c._lost && c.acquired < m - 2 && c.autoReplenishSince === null);
        const cw = cumW(el.map(c => c.potential));
        for (let j = 0; j < k && el.length; j++) { const c = el[pickCum(ra, cw)]; if (c.autoReplenishSince === null) c.autoReplenishSince = m; }
      }
      const supply = m >= 22 && m <= 24;
      for (let ci = 0; ci < customers.length; ci++) {
        const c = customers[ci];
        if (c.acquired > m) continue;
        if (c._lost) { // reactivation
          if (m - c.churned >= 6 && rs() < .01) { c._lost = false; c._decl = -1; c.reactivated.push(m); c._sow *= .7; c.churned = null; c.churnCause = null; }
          else continue;
        }
        const own = repOf(c), vacant = own < 0, repId = vacant ? 255 : own;
        const R_ = vacant ? null : reps[own];
        // visits this month
        let v = 0;
        if (!vacant) {
          const rampF = ramp(m - R_.hired, 5.5);
          v = rs.pois(c._vref / 12 * R_.visitRate * rampF * capF[own]);
          A.push(m, c.id, repId, 0, v);
        }
        if (c.sz === 0 && rs() < .17) A.push(m, c.id, insideIds[c.region % insideIds.length], 1, 1);
        c._vh.shift(); c._vh.push(v);
        const vbar = (c._vh[0] + c._vh[1] + c._vh[2]) * 4;
        const resp = (1 - c._rho) + c._rho * (1 - Math.exp(-c._b * vbar)) / (1 - Math.exp(-c._b * c._vref)) * (R_ ? R_.skill : 1);
        // digital adoption
        if (c.digitalSince === null && m >= 1) { const p = (.004 + .02 * sigmoid((m - 14) / 4) * (m >= 6 ? 1.3 : 1)) * [.6, 1, 1.3, 1.5][c.sz]; if (rd() < p) c.digitalSince = m; }
        const dig = c.digitalSince !== null && c.digitalSince < m, ar = c.autoReplenishSince !== null && c.autoReplenishSince < m;
        // churn
        if (c._decl < 0) {
          let h = HAZ[c.sz];
          const vacRecent = vacant || (R_ && R_.hired >= 0 && m - R_.hired < 2 && R_.replaces !== null);
          if (vacRecent) h *= 2.2; if (supply) h *= 1.6; if (ar) h *= .5; if (dig) h *= .8;
          if ((m >= 13 && m <= 15) || (m >= 25 && m <= 27)) h *= 1 + .3 * (c.priceSens - 1);
          if (resp < .85) h *= 1.3; if (m - c.acquired < 12 && c.acquired >= 0) h *= 1.5;
          if (rs() < h) { c._decl = m; c.churnCause = vacRecent ? 'vacancy' : supply ? 'supply' : ((m >= 13 && m <= 15) || (m >= 25 && m <= 27)) && c.priceSens > 1.2 ? 'price' : rs.pick(['competitor', 'closure', 'relationship', 'competitor']); }
        }
        if (c._decl >= 0 && m >= c._decl + 2) { c._lost = true; c.churned = m; continue; }
        const decl = c._decl >= 0 ? .5 : 1;
        // multipliers
        const life = c.acquired >= 0 ? .45 + .55 * Math.min(1, (m - c.acquired) / 6) : 1;
        const seas = SEASON[c.segment][mo.m];
        const driftOn = c.drift && m >= c.drift.from;
        const pd = Math.pow(priceIdx(m), -.6 * c.priceSens);
        const Mrev = seas * wdF * resp * (dig ? truth.digital.M : 1) * (ar ? truth.autoRepl.M : 1) * (driftOn ? Math.pow(c.drift.f, .6) : 1) * (supply ? .94 : 1) * life * pd * decl;
        const F = Math.pow(seas, .7) * wdF * Math.pow(resp, .7) * (dig ? truth.digital.F : 1) * (ar ? truth.autoRepl.F : 1) * (driftOn ? c.drift.f : 1) * (supply ? .95 : 1) * Math.sqrt(life) * (decl < 1 ? .45 : 1);
        const Lm = dig ? truth.digital.Lmult : 1;
        const lam = mo.days / c.cadence0 * F;
        const nOrd = rq.pois(lam);
        if (!nOrd) continue;
        const baseMonth = c.potential * c._sow / 12;
        const lineTarget = baseMonth * Mrev / (Math.max(lam, .15) * c.lpo * Lm);
        // channel weights
        const cw = [vacant ? 0 : .55 + (v > 0 ? .35 : 0), .25, c.branchKm < 20 ? .3 : .03, dig ? .3 * Math.min(1.6, 1 + (m - c.digitalSince) / 12) : 0, dig ? .2 * Math.min(1.6, 1 + (m - c.digitalSince) / 12) : 0, (c.sz === 3 && c.segment === 5) ? .4 : 0, ar ? .6 : 0];
        const pmap = promoBySub[m];
        for (let o = 0; o < nOrd; o++) {
          const ch = rq.wpick(cw);
          const digCh = ch === 3 || ch === 4 || ch === 6;
          let day = digCh && rq() < .1 ? mo.start + rq.int(0, mo.days - 1) : mo.wdl[rq.int(0, mo.wdl.length - 1)];
          const nl = 1 + rq.pois(Math.max(0, c.lpo * Lm - 1));
          ord++;
          for (let l = 0; l < nl; l++) {
            const s = c.fp[rq.int(0, c.fp.length - 1)];
            let p, pr = 0;
            const pp = pmap.get(s);
            if (pp !== undefined && rq() < .3) { p = pp; pr = 1; }
            else { p = subs[s].products[pickCum(rq, subCum[s])]; if (products[p].launch !== null && products[p].launch > m) p = subs[s].products[0]; }
            let target = lineTarget * Math.exp(.6 * rq.n()) * (pr ? 1.3 : 1);
            if (prodList[p] > 4 * target) { const p2 = subs[s].products[pickCum(rq, subCum[s])]; if (prodList[p2] < prodList[p]) p = p2; }
            const qty = Math.max(1, Math.round(target / prodList[p]));
            const lp = prodList[p] * priceIdx(m);
            const disc = clamp(c.discBase + (R_ ? R_.discBias : .02) + rq.n() * .02 + (pr ? .08 : 0) + (ch >= 3 && ch <= 4 ? -.02 : 0), 0, .45);
            L.push(day, m, c.id, p, qty, qty * lp * (1 - disc), qty * prodCost[p] * costIdx(m), qty * lp, ch, repId, ch === 2 ? c.branch : 255, ord, pr, l === 0 ? 1 : 0, 0);
          }
        }
      }
    }
    // project opportunities (engine 2)
    const ro = R('opps');
    const opps = [];
    const projSubs = [26, 27, 28, 32, 33, 15, 16];
    for (let m = 0; m < 36; m++) {
      const n = ro.pois(25 * scale * (cal.months[m].m === 7 ? .6 : 1));
      const el = customers.filter(c => c.sz >= 1 && c.acquired <= m && !(c.churned !== null && c.churned <= m));
      if (!el.length) continue;
      const cw = cumW(el.map(c => c.potential * (c.segment === 5 ? 2 : 1)));
      for (let k = 0; k < n; k++) {
        const c = el[pickCum(ro, cw)];
        const type = ['fitout', 'project', 'tender'][ro.wpick([.4, .4, .2])];
        const value = Math.round(ro.ln(18000, .7) * (type === 'tender' ? 1.5 : 1));
        const cycle = ro.int(1, 5), slip = ro() < .3 ? ro.int(1, 2) : 0;
        const own = c.sz === 3 ? kamOf(c) : cellRep[c.cell];
        const repId = own < 0 ? 255 : own;
        const pWin = (type === 'tender' ? .25 : .38) * (repId === 255 ? .6 : reps[repId].skill);
        const closeM = m + cycle + slip, expClose = m + cycle;
        const disc = +ro.u(.05, .2).toFixed(3);
        const o = { id: opps.length, cust: c.id, rep: repId, type, value, created: m, createdDay: cal.months[m].wdl[ro.int(0, cal.months[m].wdl.length - 1)], stage: null, prob: null, expClose, status: 'open', closed: null, lostReason: null, discount: disc };
        if (closeM <= 35) {
          o.closed = closeM; o.status = ro() < pWin ? 'won' : 'lost';
          if (o.status === 'lost') o.lostReason = ro.pick(['price', 'competitor', 'timing', 'noDecision', 'spec']);
        } else {
          const prog = (35 - m) / Math.max(1, cycle + slip);
          const st = prog < .25 ? 0 : prog < .5 ? 1 : prog < .8 ? 2 : 3;
          o.stage = ['qualification', 'proposal', 'negotiation', 'decision'][st]; o.prob = [.1, .3, .5, .7][st];
        }
        opps.push(o);
      }
    }
    // won projects become order lines (kind 1); lines appended then re-sorted by month
    opps.forEach(o => {
      if (o.status !== 'won') return;
      const m = o.closed, mo = cal.months[m]; ord++;
      const nl = ro.int(2, 5); const day = mo.wdl[ro.int(0, mo.wdl.length - 1)];
      for (let l = 0; l < nl; l++) {
        const s = projSubs[ro.int(0, projSubs.length - 1)], p = subs[s].products[pickCum(ro, subCum[s])];
        const share = o.value / nl / (1 - o.discount);
        const lp = prodList[p] * priceIdx(m); const qty = Math.max(1, Math.round(share / lp));
        L.push(day, m, o.cust, p, qty, qty * lp * (1 - o.discount), qty * prodCost[p] * costIdx(m), qty * lp, 0, o.rep, 255, ord, 0, l === 0 ? 1 : 0, 1);
      }
    });
    const lines = sortLinesByMonth(L.finish());
    // finalize customers' current rep
    customers.forEach(c => { const o = repOf(c); c.rep = o < 0 ? 255 : o; c.rep0 = c.sz === 3 ? kamOf(c) : (field0[terr.own[c.cell]] ?? 255); c.travel = +c._theta.toFixed(2); });
    return {
      segments: SEG, segDriver: DRIVER, beta: BETA, cats: CATS.map((k, i) => ({ id: i, key: k })), subs: subs.map(s => ({ id: s.id, key: s.key, cat: s.cat, consumable: s.consumable })),
      products: products.map(p => ({ id: p.id, name: p.name, sub: p.sub, cat: p.cat, list: p.list, cost: p.cost, consumable: p.consumable, tier: p.tier, launch: p.launch })),
      channels: CH, branches, customers, reps, lines, activities: A.finish(), opps, events, promo,
      truth, priceIndex: Array.from({ length: 37 }, (_, m) => +priceIdx(m).toFixed(4)), costIndex: Array.from({ length: 37 }, (_, m) => +costIdx(m).toFixed(4)),
      _cellRepFinal: Array.from(cellRep), _kam: kam, _mgrOfReg: Array.from(mgrOfReg)
    };
  }
  function sortLinesByMonth(o) {
    // stable counting sort by month so D.monthStart can index month ranges
    const n = o.n, cnt = new Uint32Array(38);
    for (let i = 0; i < n; i++) cnt[o.month[i] + 1]++;
    for (let m = 1; m < 38; m++) cnt[m] += cnt[m - 1];
    const idx = new Uint32Array(n); const pos = cnt.slice();
    for (let i = 0; i < n; i++) idx[pos[o.month[i]]++] = i;
    const out = { n };
    for (const k in o) { if (k === 'n') continue; const a = o[k], b = new a.constructor(n); for (let i = 0; i < n; i++) b[i] = a[idx[i]]; out[k] = b; }
    return out;
  }

  // =====================================================================================
  // SAAS · subscriptions
  // =====================================================================================
  function genSaaS(ctx) {
    const { cal, geo, namer, R, scale } = ctx;
    const SEG = ['software', 'services', 'retail', 'manufacturing', 'healthcare', 'education'];
    const SEGW = [.22, .2, .16, .18, .12, .12];
    const SUF = [['Labs', 'Soft', 'Digital', 'Apps'], ['Consulting', 'Partners', 'Advisory', 'Group'], ['Stores', 'Retail', 'Market', 'Shop'], ['Industries', 'Manufacturing', 'Works', 'Components'], ['Clinic', 'Health', 'Care', 'Medical'], ['Academy', 'School', 'Institute', 'College']];
    const BETA = [.9, .75, .55, .5, .65, .6];
    const SIZE = ['S', 'M', 'L', 'KA'];
    const EMP = [[10, 50], [50, 250], [250, 1000], [1000, 8000]];
    const PLANS = [['starter', 15], ['team', 29], ['business', 49], ['enterprise', 79]];
    const ADDONS = [['analytics', 6], ['sso', 4], ['support', 0]];
    const CH = ['salesLed', 'selfServe', 'partner'];
    const seasNew = normSeason([.9, .95, 1.25, .95, .95, 1.25, .75, .75, 1.25, 1, 1.05, 1.45]);
    const truth = { csmTouch: .8, did: { field: 'digitalSince', effect: .12, label: 'selfServe' }, priceRise: { m: 18, pct: 8 } };
    const products = PLANS.map((p, i) => ({ id: i, name: p[0], sub: i, cat: 0, list: p[1], cost: +(p[1] * .18).toFixed(2), consumable: true, tier: Math.min(2, i), launch: null }))
      .concat(ADDONS.map((a, j) => ({ id: 4 + j, name: a[0], sub: 4 + j, cat: 1, list: a[1], cost: +(a[1] * .2).toFixed(2), consumable: true, tier: 1, launch: null })));
    const cellCum = cumW(geo.cells.map(c => c.w));
    const rc = R('customers'), rr = R('reps'), rs = R('sim'), ro = R('opps');
    const customers = [];
    const listAt = (plan, m) => PLANS[plan][1] * (m >= 18 ? 1.08 : 1);
    function newCustomer(acqM, sz, chan, extra) {
      const id = customers.length, seg = rc.wpick(SEGW);
      if (sz === undefined) sz = rc.wpick([.5, .3, .15, .05]);
      const emp = Math.round(Math.exp(rc.u(Math.log(EMP[sz][0]), Math.log(EMP[sz][1]))));
      const plan = sz === 0 ? (rc() < .6 ? 0 : 1) : sz === 1 ? (rc() < .5 ? 1 : 2) : sz === 2 ? 2 : 3;
      const seats = Math.max(3, Math.round(emp * rc.u(.08, .3) * (sz === 3 ? .4 : 1)));
      const cell = pickCum(rc, cellCum), C = geo.cells[cell];
      const c = {
        id, code: 'A' + String(id + 10001), name: namer.company(SUF[seg].concat([''])), segment: seg, size: SIZE[sz], sz, driver: 'employees', X: emp,
        potential: Math.round(emp * BETA[seg] * listAt(Math.min(3, plan + 1), Math.max(0, acqM)) * 12),
        region: C.reg, cell, x: +(C.x + rc.u(-3, 3)).toFixed(1), y: +(C.y + rc.u(-3, 3)).toFixed(1), branch: 255, branchKm: null,
        rep: 255, rep0: 255, csm: 255, acquired: acqM, churned: null, churnCause: null, reactivated: [], cadence: null, cadence0: null,
        priceSens: +clamp(rc.ln(sz === 0 ? 1.25 : 1, .3), .4, 2.5).toFixed(2), chan: chan || 0,
        plan, seats, addons: [], disc: clamp([0, .08, .15, .25][sz] + rc.n() * .04, 0, .4), billing: rc() < [.45, .65, .85, .95][sz] ? 'annual' : 'monthly',
        renewM: (11 + ((acqM % 12) + 12) % 12) % 12, digitalSince: null, autoReplenishSince: null, arr: 0, renewalDate: null, priceUpdated: false
      };
      c._h = .9 + rc() * .2; c._u = .75; c._uh = [.75, .75, .75];
      Object.assign(c, extra || {});
      customers.push(c);
      return c;
    }
    const n0 = Math.round(1050 * scale);
    for (let i = 0; i < n0; i++) { const c = newCustomer(-1 - rc.int(0, 47)); if (rc() < .25) c.addons.push(0); if (c.sz >= 2 && rc() < .5) c.addons.push(1); }
    // reps
    const reps = [];
    const regOrder = geo.regions.slice().sort((a, b) => a.x - b.x).map(g => g.id);
    for (let g = 0; g < 3; g++) reps.push(makeRep(reps.length, namer, 'manager', { hired: -60, region: regOrder[g * 4] }));
    const nAE = Math.max(6, Math.round(18 * scale)), nSDR = Math.max(4, Math.round(12 * scale)), nCSM = Math.max(4, Math.round(10 * scale));
    const ae = [], sdr = [], csm = [];
    for (let k = 0; k < nAE; k++) { const r = makeRep(reps.length, namer, 'ae', { region: regOrder[k % 12], manager: 0, team: 0, hired: -rr.int(6, 60), discBias: +rr.u(-.03, .07).toFixed(3), skill: +rr.u(.8, 1.2).toFixed(2) }); reps.push(r); ae.push(r.id); }
    for (let k = 0; k < nSDR; k++) { const r = makeRep(reps.length, namer, 'sdr', { region: regOrder[k % 12], manager: 1, team: 1, hired: -rr.int(3, 30), skill: +rr.u(.8, 1.2).toFixed(2) }); reps.push(r); sdr.push(r.id); }
    for (let k = 0; k < nCSM; k++) { const r = makeRep(reps.length, namer, 'csm', { region: regOrder[k % 12], manager: 2, team: 2, hired: -rr.int(6, 60), visitRate: +rr.u(.85, 1.15).toFixed(2), skill: +rr.u(.85, 1.15).toFixed(2) }); reps.push(r); csm.push(r.id); }
    // AE ownership by region (round-robin), CSM book by load
    const aeOfReg = new Int16Array(12); regOrder.forEach((g, i) => aeOfReg[g] = ae[i % ae.length]);
    const csmLoad = new Float64Array(reps.length);
    function assign(c) {
      c.rep = aeOfReg[c.region]; c.rep0 = c.rep;
      if (c.sz >= 1) { let best = csm[0]; csm.forEach(id => { if (reps[id].left === null && csmLoad[id] < csmLoad[best]) best = id; }); c.csm = best; csmLoad[best] += [0, 1, 2.5, 4][c.sz]; }
    }
    customers.forEach(assign);
    const events = [];
    // departures / hires
    const csmLeaver = csm[1 % csm.length]; reps[csmLeaver].left = 16; reps[csmLeaver].vacantFrom = 16; reps[csmLeaver].vacantTo = 19;
    const csmNew = makeRep(reps.length, namer, 'csm', { region: reps[csmLeaver].region, manager: 2, team: 2, hired: 20, replaces: csmLeaver, skill: +rr.u(.85, 1.05).toFixed(2), visitRate: 1 });
    reps.push(csmNew); reps[csmLeaver].replacedBy = csmNew.id; csm.push(csmNew.id);
    events.push({ month: 16, type: 'repLeft', key: 'ev.repLeft', vars: { rep: csmLeaver, months: 4 } }, { month: 20, type: 'repHired', key: 'ev.repReplaced', vars: { rep: csmNew.id } });
    const aeLeavers = [ae[2 % ae.length], ae[7 % ae.length]];
    [[11, 3], [24, 2]].forEach(([m, vac], i) => {
      const old = reps[aeLeavers[i]]; old.left = m; old.vacantFrom = m; old.vacantTo = m + vac - 1;
      const nr = makeRep(reps.length, namer, 'ae', { region: old.region, manager: 0, team: 0, hired: m + vac, replaces: old.id, discBias: +rr.u(-.02, .06).toFixed(3), skill: +rr.u(.8, 1.1).toFixed(2) });
      reps.push(nr); old.replacedBy = nr.id; ae.push(nr.id);
      events.push({ month: m, type: 'repLeft', key: 'ev.repLeft', vars: { rep: old.id, months: vac } }, { month: m + vac, type: 'repHired', key: 'ev.repReplaced', vars: { rep: nr.id } });
    });
    [13, 21, 26].forEach(m => { const nr = makeRep(reps.length, namer, 'ae', { region: regOrder[rr.int(0, 11)], manager: 0, team: 0, hired: m, discBias: +rr.u(-.02, .06).toFixed(3), skill: +rr.u(.8, 1.1).toFixed(2) }); reps.push(nr); ae.push(nr.id); events.push({ month: m, type: 'repHired', key: 'ev.repNew', vars: { rep: nr.id } }); });
    events.push({ month: 12, type: 'launch', key: 'ev.plg' }, { month: 18, type: 'price', key: 'ev.priceUp', vars: { pct: 8 } });

    const L = new Lines(Math.round(70000 * scale) + 1000), A = new Acts(Math.round(60000 * scale) + 1000);
    const arrMoves = [], opps = [];
    const pendingNew = []; for (let m = 0; m < 48; m++) pendingNew.push([]);
    const pendingExp = []; for (let m = 0; m < 48; m++) pendingExp.push([]);
    let inv = 0;
    const mrrOf = (c, m) => { const base = c.seats * c._price * (1 - c.disc); let a = 0; c.addons.forEach(k => a += k === 2 ? base * .1 : c.seats * ADDONS[k][1] * (1 - c.disc)); return base + a; };
    customers.forEach(c => { c._price = PLANS[c.plan][1]; c.arr = Math.round(mrrOf(c) * 12); c.arr0 = c.arr; });
    const aeActive = (id, m) => { const r = reps[id]; return r.hired <= m && (r.left === null || r.left > m); };
    const ownerAE = (c, m) => { let id = aeOfReg[c.region]; const r = reps[id]; if (r.left !== null && r.left <= m) { if (r.replacedBy !== null && reps[r.replacedBy].hired <= m) return r.replacedBy; return 255; } return id; };
    for (let m = 0; m < 36; m++) {
      const mo = cal.months[m];
      // new-business opportunities
      ae.forEach(id => {
        const r = reps[id]; if (!aeActive(id, m)) return;
        const rp = ramp(m - r.hired, 4);
        const n = ro.pois(2.6 * rp * seasNew[mo.m]);
        for (let k = 0; k < n; k++) {
          const sz = ro.wpick([.42, .33, .18, .07]);
          const cyc = [ro.int(1, 2), ro.int(1, 3), ro.int(2, 4), ro.int(3, 5)][sz];
          let close = m + cyc; const qEnd = [2, 5, 8, 11].indexOf(cal.months[Math.min(close, 36)].m) >= 0;
          const slip = ro() < (qEnd ? .2 : .3) ? ro.int(1, 2) : 0;
          const seats = Math.max(3, Math.round(Math.exp(ro.u(Math.log(EMP[sz][0]), Math.log(EMP[sz][1]))) * ro.u(.08, .28) * (sz === 3 ? .4 : 1)));
          const plan = sz === 0 ? 1 : sz === 1 ? 2 : sz === 2 ? 2 : 3;
          const qEndClose = [2, 5, 8, 11].indexOf(cal.months[Math.min(close + slip, 36)].m) >= 0;
          const disc = clamp([0, .08, .15, .25][sz] + r.discBias + (qEndClose ? .05 : 0) + ro.n() * .03, 0, .45);
          const value = Math.round(seats * listAt(plan, close) * 12 * (1 - disc));
          const o = { id: opps.length, cust: null, rep: id, type: 'new', value, created: m, createdDay: mo.wdl[ro.int(0, mo.wdl.length - 1)], stage: null, prob: null, expClose: close, status: 'open', closed: null, lostReason: null, discount: +disc.toFixed(3), size: SIZE[sz], seats, plan, sdr: ro() < .6 ? sdr[ro.int(0, sdr.length - 1)] : null, partner: ro() < .1 };
          close += slip;
          if (close <= 35) {
            o.closed = close;
            const rClose = reps[id]; const ok = rClose.left === null || rClose.left > close;
            const pWin = .26 * r.skill * (ok ? 1 : .5) * (close >= 18 ? .95 : 1);
            o.status = ro() < pWin ? 'won' : 'lost';
            if (o.status === 'lost') o.lostReason = ro.pick(['price', 'competitor', 'noDecision', 'features', 'timing']);
            else pendingNew[close].push(o);
          } else { const prog = (35 - m) / Math.max(1, cyc + slip); const st = prog < .3 ? 0 : prog < .6 ? 1 : prog < .85 ? 2 : 3; o.stage = ['discovery', 'demo', 'proposal', 'negotiation'][st]; o.prob = [.1, .25, .45, .65][st]; }
          opps.push(o);
        }
      });
      // SDR activity (calls to prospects)
      sdr.forEach(id => A.push(m, 65535, id, 1, rs.pois(210 * Math.min(1, ramp(m - reps[id].hired, 2)))));
      // won deals → new customers
      pendingNew[m].forEach(o => {
        const c = newCustomer(m, SIZE.indexOf(o.size), o.partner ? 2 : 0, { seats: o.seats, plan: o.plan });
        c.disc = o.discount; c._price = listAt(c.plan, m); c.priceUpdated = m >= 18; assign(c); c.rep = o.rep; o.cust = c.id; c.arr0 = 0;
        c.arr = Math.round(mrrOf(c) * 12); arrMoves.push({ month: m, cust: c.id, type: 'new', arr: c.arr });
      });
      // self-serve signups (PLG) from m12
      if (m >= 12) { const n = rs.pois(9 * scale * seasNew[mo.m] * Math.min(1, (m - 11) / 4)); for (let k = 0; k < n; k++) { const c = newCustomer(m, 0, 1); c.plan = rs() < .7 ? 0 : 1; c.seats = rs.int(2, 15); c.disc = 0; c.billing = 'monthly'; c._price = listAt(c.plan, m); c.priceUpdated = true; c.rep = 255; c.rep0 = 255; c.arr0 = 0; c.arr = Math.round(mrrOf(c) * 12); arrMoves.push({ month: m, cust: c.id, type: 'new', arr: c.arr }); } }
      // existing customers
      for (let ci = 0; ci < customers.length; ci++) {
        const c = customers[ci];
        if (c.acquired > m || c.churned !== null) continue;
        if (c.acquired === m && c.arr) { /* starts billing this month */ }
        // CSM touches
        let touch = 0;
        if (c.csm !== 255) {
          const r = reps[c.csm]; const vac = r.left !== null && r.left <= m && !(r.replacedBy !== null && reps[r.replacedBy].hired <= m);
          if (vac) touch = 0;
          else { const cid = (r.left !== null && r.left <= m) ? r.replacedBy : c.csm; touch = rs.pois([0, .7, 1.6, 2.4][c.sz] * reps[cid].visitRate * ramp(m - reps[cid].hired, 3)); A.push(m, c.id, cid, 2, touch); }
          c._vac = vac;
        }
        // health and usage
        if (rs() < .028) c._h -= rs.u(.2, .5);
        c._h += .18 * (1.02 - c._h) * (1 + truth.csmTouch * Math.min(2, touch));
        c._h = clamp(c._h, .05, 1.15);
        c._u = clamp(.18 + .62 * c._h + rs.n() * .05, .03, 1.2);
        c._uh.shift(); c._uh.push(c._u);
        if (!c._uhist) c._uhist = new Array(36).fill(null);
        c._uhist[m] = +c._u.toFixed(3);
        const u3 = (c._uh[0] + c._uh[1] + c._uh[2]) / 3;
        const before = Math.round(mrrOf(c) * 12);
        // expansion from usage
        if (c._u > .88 && rs() < .22) { c.seats += Math.max(1, Math.round(c.seats * rs.u(.06, .22))); }
        if (rs() < .008 && c.addons.indexOf(0) < 0) c.addons.push(0);
        if (c._u < .6 && c.seats > 5 && rs() < .05) c.seats = Math.max(3, Math.round(c.seats * rs.u(.8, .92)));
        // self-serve admin adoption (truth effect: +12% seats one month later)
        if (m >= 12 && c.digitalSince === null && c.chan === 0 && c.sz >= 1 && rs() < .022) c.digitalSince = m;
        if (c.digitalSince !== null && c.digitalSince === m - 1) c.seats = Math.round(c.seats * (1 + truth.did.effect));
        // renewal / churn
        const isRenewal = c.billing === 'annual' ? (mo.m === c.renewM && m > c.acquired) : true;
        const priceF = m >= 18 && !c.priceUpdated && c.priceSens > 1.2 ? 1.6 : 1;
        let pAnn = sigmoid(-1.4 + 7 * (.62 - u3)) * [1.3, 1, .8, .6][c.sz] * priceF * (c._vac ? 1.7 : 1) * (c.digitalSince !== null ? .8 : 1) * (c.chan === 1 ? 1.5 : 1);
        const p = c.billing === 'annual' ? pAnn : 1 - Math.pow(1 - pAnn, 1 / 12);
        if (isRenewal && m > c.acquired && rs() < p) {
          c.churned = m; c.churnCause = u3 < .5 ? 'lowUsage' : priceF > 1 ? 'price' : c._vac ? 'noCsm' : rs.pick(['budget', 'competitor', 'merger']);
          arrMoves.push({ month: m, cust: c.id, type: 'churn', arr: -before });
          continue;
        }
        if (isRenewal && c.billing === 'annual' && m > c.acquired) {
          if (u3 < .55 && rs() < .5) c.seats = Math.max(2, Math.round(c.seats * rs.u(.7, .9)));
          if (m >= 18 && !c.priceUpdated) { c._price = listAt(c.plan, m); c.priceUpdated = true; }
        }
        if (c.billing === 'monthly' && m >= 18 && !c.priceUpdated && mo.m === 6) { c._price = listAt(c.plan, m); c.priceUpdated = true; }
        const after = Math.round(mrrOf(c) * 12);
        if (after > before && c.acquired !== m) arrMoves.push({ month: m, cust: c.id, type: 'expansion', arr: after - before });
        else if (after < before) arrMoves.push({ month: m, cust: c.id, type: 'contraction', arr: after - before });
        c.arr = after;
        // recognized revenue lines (one invoice id per customer-month)
        inv++;
        const base = c.seats * c._price * (1 - c.disc), lp = c.seats * c._price;
        const rep = c.csm !== 255 && !c._vac ? (reps[c.csm].left !== null && reps[c.csm].left <= m ? reps[c.csm].replacedBy : c.csm) : ownerAE(c, m);
        const day = mo.start;
        L.push(day, m, c.id, c.plan, c.seats, base, base * .18, lp, c.chan, rep === null ? 255 : rep, 255, inv, 0, 1, 0);
        c.addons.forEach(k => { const net = k === 2 ? base * .1 : c.seats * ADDONS[k][1] * (1 - c.disc); L.push(day, m, c.id, 4 + k, c.seats, net, net * .2, k === 2 ? lp * .1 : c.seats * ADDONS[k][1], c.chan, rep === null ? 255 : rep, 255, inv, 0, 0, 0); });
      }
    }
    customers.forEach(c => {
      c.usage = c._uhist || new Array(36).fill(null); c.renewalDate = c.billing === 'annual' ? (() => { for (let m = 36; m < 48; m++) if ((11 + m) % 12 === c.renewM) return m; return 36; })() : null;
      if (c.rep === null) c.rep = 255;
    });
    // usage history (re-simulated values are kept per customer as the last 36 months)
    return {
      segments: SEG, segDriver: SEG.map(() => 'employees'), beta: BETA, cats: [{ id: 0, key: 'plans' }, { id: 1, key: 'addons' }],
      subs: products.map(p => ({ id: p.id, key: p.name, cat: p.cat, consumable: true })), products, plans: PLANS.map(p => p[0]), addons: ADDONS.map(a => a[0]),
      channels: CH, branches: [], customers, reps, lines: L.finish(), activities: A.finish(), opps, arrMoves, events, promo: null, truth,
      priceIndex: Array.from({ length: 37 }, (_, m) => m >= 18 ? 1.08 : 1), costIndex: Array.from({ length: 37 }, () => 1),
      _aeOfReg: Array.from(aeOfReg)
    };
  }

  // =====================================================================================
  // PROJECTS · large deals, tenders, installed base
  // =====================================================================================
  function genProjects(ctx) {
    const { cal, geo, namer, R, scale } = ctx;
    const SEG = ['food', 'autoSupplier', 'packaging', 'pharma', 'utilities', 'public'];
    const SEGW = [.22, .2, .18, .14, .14, .12];
    const SUF = [['Foods', 'Dairy', 'Bakeries', 'Beverages'], ['Components', 'Parts', 'Precision', 'Castings'], ['Packaging', 'Pack', 'Containers', 'Films'], ['Pharma', 'Labs', 'Biotech', 'Health'], ['Utilities', 'Water', 'Energy', 'Grid'], ['Municipality', 'Agency', 'Services', 'Works']];
    const SIZE = ['S', 'M', 'L', 'KA'];
    const FAM = ['mixers', 'fillers', 'conveyors', 'presses', 'dryers', 'controls', 'nextgen'];
    const products = [];
    const rp = R('products');
    FAM.forEach((f, fi) => { for (let k = 0; k < 4; k++) { const list = Math.round(rp.ln([140000, 220000, 90000, 320000, 180000, 60000, 260000][fi], .35) / 1000) * 1000; products.push({ id: products.length, name: f.slice(0, 3).toUpperCase() + '-' + (100 + k * 100), sub: fi, cat: 0, list, cost: Math.round(list * .62), consumable: false, tier: Math.min(2, Math.floor(k / 1.5)), launch: fi === 6 ? 15 : null }); } });
    const SVC = ['maintenance', 'repair', 'monitoring'];
    SVC.forEach((s, k) => products.push({ id: products.length, name: s, sub: 7 + k, cat: 1, list: [650, 1200, 180][k], cost: Math.round([650, 1200, 180][k] * .55), consumable: true, tier: 1, launch: null }));
    const PG = ['seals', 'bearings', 'drives', 'sensors', 'valves', 'belts', 'filters', 'electronics'];
    const partStart = products.length;
    PG.forEach((g, gi) => { const n = Math.round(50 * Math.min(1.2, Math.max(.6, scale))); for (let k = 0; k < n; k++) { const list = +rp.ln([45, 180, 900, 260, 320, 70, 55, 1400][gi], .6).toFixed(2); products.push({ id: products.length, name: g.slice(0, 2).toUpperCase() + '-' + rp.int(1000, 9999), sub: 10 + gi, cat: 2, list, cost: +(list * .45).toFixed(2), consumable: true, tier: 1, launch: null }); } });
    const partIds = products.slice(partStart).map(p => p.id);
    const partCum = cumW(partIds.map(() => Math.pow(rp(), 1.5) + .05));
    const subs = FAM.map((k, i) => ({ id: i, key: k, cat: 0 })).concat(SVC.map((k, i) => ({ id: 7 + i, key: k, cat: 1 }))).concat(PG.map((k, i) => ({ id: 10 + i, key: k, cat: 2 })));
    const CH = ['direct', 'partner', 'portal'];
    const cellCum = cumW(geo.cells.map(c => c.w));
    const rc = R('customers'), rr = R('reps'), rs = R('sim'), ro = R('opps');
    const customers = [], base = [];
    const partnerReg = geo.regions.filter(g => !g.metro).sort((a, b) => b.cells - a.cells)[0].id;
    function newCustomer(acqM, sz) {
      const id = customers.length, seg = rc.wpick(SEGW);
      if (sz === undefined) sz = rc.wpick([.3, .35, .25, .1]);
      const cell = pickCum(rc, cellCum), C = geo.cells[cell];
      const c = {
        id, code: 'K' + String(id + 10001), name: namer.company(SUF[seg].concat([''])), segment: seg, size: SIZE[sz], sz, driver: 'units', X: 0,
        potential: 0, region: C.reg, cell, x: +(C.x + rc.u(-3, 3)).toFixed(1), y: +(C.y + rc.u(-3, 3)).toFixed(1), branch: 255, branchKm: null,
        rep: 255, rep0: 255, acquired: acqM, churned: null, churnCause: null, reactivated: [], cadence0: Math.round(rc.ln([150, 110, 80, 45][sz], .25)), cadence: 0,
        priceSens: +clamp(rc.ln(seg === 5 || seg === 4 ? 1.3 : 1, .3), .4, 2.5).toFixed(2), service: rc() < .75, contractSince: null, digitalSince: null, autoReplenishSince: null, units: 0
      };
      c.cadence = c.cadence0;
      customers.push(c); return c;
    }
    function addUnits(c, n, m, fam) {
      for (let k = 0; k < n; k++) { const f = fam !== undefined ? fam : rc.int(0, 5); base.push({ cust: c.id, prod: f * 4 + rc.int(0, 3), installed: m, hours: Math.round(rc.u(2500, 7000)) }); c.units++; c._inst = (c._inst || 0) + m; }
    }
    const n0 = Math.round(600 * scale);
    for (let i = 0; i < n0; i++) { const c = newCustomer(-1 - rc.int(0, 160)); const n = [rc.int(1, 3), rc.int(2, 6), rc.int(4, 12), rc.int(10, 30)][c.sz]; for (let k = 0; k < n; k++) addUnits(c, 1, -1 - rc.int(0, 180)); }
    // reps
    const reps = []; const regOrder = geo.regions.slice().sort((a, b) => a.x - b.x).map(g => g.id);
    for (let g = 0; g < 3; g++) reps.push(makeRep(reps.length, namer, 'manager', { hired: -80, region: regOrder[g * 4] }));
    const nK = Math.max(5, Math.round(14 * scale)), nRg = Math.max(3, Math.round(8 * scale)), nSv = Math.max(2, Math.round(6 * scale));
    const kam = [], reg = [], svc = [];
    for (let k = 0; k < nK; k++) { const r = makeRep(reps.length, namer, 'kam', { region: regOrder[k % 12], manager: k % 2, team: k % 2, hired: -rr.int(12, 120), skill: +rr.u(.85, 1.15).toFixed(2), discBias: +rr.u(-.02, .05).toFixed(3), visitRate: +rr.u(.85, 1.15).toFixed(2) }); reps.push(r); kam.push(r.id); }
    for (let k = 0; k < nRg; k++) { const r = makeRep(reps.length, namer, 'regional', { region: regOrder[Math.floor(k * 12 / nRg)], manager: 1, team: 1, hired: -rr.int(6, 90), skill: +rr.u(.85, 1.15).toFixed(2), discBias: +rr.u(-.02, .06).toFixed(3), visitRate: +rr.u(.85, 1.15).toFixed(2) }); reps.push(r); reg.push(r.id); }
    for (let k = 0; k < nSv; k++) { const r = makeRep(reps.length, namer, 'service', { region: regOrder[k * 2 % 12], manager: 2, team: 2, hired: -rr.int(6, 90) }); reps.push(r); svc.push(r.id); }
    const partner = makeRep(reps.length, namer, 'partner', { region: partnerReg, manager: 1, team: 1, hired: 10, skill: 1 }); reps.push(partner);
    const regOf = new Int16Array(12); regOrder.forEach((g, i) => regOf[g] = reg[Math.floor(i * nRg / 12)]);
    const kamLoad = new Float64Array(reps.length);
    function assign(c) { if (c.sz >= 2) { let b = kam[0]; kam.forEach(id => { if (kamLoad[id] < kamLoad[b]) b = id; }); c.rep = b; kamLoad[b] += c.sz === 3 ? 3 : 1; } else c.rep = regOf[c.region]; c.rep0 = c.rep; }
    customers.forEach(assign);
    const events = [];
    const kamLeaver = kam[0]; reps[kamLeaver].left = 9; reps[kamLeaver].vacantFrom = 9; reps[kamLeaver].vacantTo = 11;
    const kamNew = makeRep(reps.length, namer, 'kam', { region: reps[kamLeaver].region, manager: 0, team: 0, hired: 12, replaces: kamLeaver, skill: +rr.u(.85, 1.05).toFixed(2), visitRate: 1, discBias: .02 }); reps.push(kamNew); reps[kamLeaver].replacedBy = kamNew.id;
    events.push({ month: 9, type: 'repLeft', key: 'ev.repLeft', vars: { rep: kamLeaver, months: 3 } }, { month: 12, type: 'repHired', key: 'ev.repReplaced', vars: { rep: kamNew.id } });
    events.push({ month: 10, type: 'partner', key: 'ev.partner', vars: { region: partnerReg } }, { month: 14, type: 'cost', key: 'ev.costUp', vars: { pct: 8 } }, { month: 15, type: 'launch', key: 'ev.newProduct' }, { month: 18, type: 'price', key: 'ev.priceUp', vars: { pct: 4 } }, { month: 18, type: 'program', key: 'ev.serviceContract' });
    const costIdx = m => m < 14 ? 1 : m <= 20 ? 1 + .08 * (m - 13) / 7 : 1.08;
    const priceIdx = m => m >= 18 ? 1.04 : 1;
    const repAt = (c, m) => { const r = reps[c.rep]; if (r.left !== null && r.left <= m) { if (r.replacedBy !== null && reps[r.replacedBy].hired <= m) return r.replacedBy; return 255; } return c.rep; };
    // service-contract pilot
    const pilot = new Set(); { const el = customers.filter(c => c.sz >= 1 && c.sz <= 2 && c.service); for (let k = 0; k < Math.round(40 * scale) && el.length; k++) { const c = el.splice(Math.floor(rs() * el.length), 1)[0]; pilot.add(c.id); c.contractSince = 18; } }
    const L = new Lines(Math.round(90000 * scale) + 1000), A = new Acts(Math.round(40000 * scale) + 1000);
    const opps = []; const deliveries = []; for (let m = 0; m < 48; m++) deliveries.push([]);
    let ord = 0;
    const seasO = normSeason([.85, .95, 1.05, 1, 1.05, 1.05, .85, .7, 1.05, 1.15, 1.15, 1.1]);
    function createOpps(m) {
      const calM = ((11 + m) % 12 + 12) % 12, mo = m >= 0 ? cal.months[m] : null;
      const nO = ro.pois(55 * scale * seasO[calM]);
      const act = customers.filter(c => c.acquired <= m && c.churned === null);
      const cw = cumW(act.map(c => 1 + c.units));
      for (let k = 0; k < nO; k++) {
        let c, isNew = m >= 0 && ro() < .2;
        if (isNew) { c = newCustomer(9999, ro.wpick([.4, .35, .2, .05])); assign(c); } else c = act[pickCum(ro, cw)];
        const viaPartner = c.region === partnerReg && m >= 10 && c.sz <= 1 && ro() < .6;
        const type = ['newline', 'retrofit', 'tender'][ro.wpick(c.segment >= 4 ? [.3, .2, .5] : [.5, .35, .15])];
        const fam = m >= 15 && type !== 'retrofit' && ro() < .3 ? 6 : ro.int(0, 5);
        let value = Math.round(ro.ln({ newline: 260000, retrofit: 90000, tender: 420000 }[type], .55) * (viaPartner ? .35 : 1) / 100) * 100;
        let cyc = type === 'tender' ? ro.int(6, 12) : ro.int(3, 10); if (viaPartner) cyc = Math.max(2, Math.round(cyc * .6));
        const slip = ro() < .35 ? ro.int(1, 3) : 0;
        const disc = clamp((type === 'tender' ? .12 : .07) + ro.n() * .03 + (viaPartner ? .06 : 0) + (m >= 14 && m <= 20 ? -.01 : 0), 0, .35);
        const repId = viaPartner ? partner.id : repAt(c, m);
        const o = { id: 0, cust: c.id, rep: repId === null ? 255 : repId, type, family: fam, value, created: m, createdDay: mo ? mo.wdl[ro.int(0, mo.wdl.length - 1)] : null, stage: null, prob: null, expClose: m + cyc, status: 'open', closed: null, lostReason: null, discount: +disc.toFixed(3), partner: viaPartner, newCustomer: isNew };
        const close = m + cyc + slip;
        if (close <= 35) {
          o.closed = close;
          const kamOk = repAt(c, close) !== 255;
          const pWin = ({ newline: .34, retrofit: .45, tender: .2 })[type] * (viaPartner ? 1.15 : (kamOk ? reps[o.rep === 255 ? kamLeaver : o.rep].skill : .5));
          o.status = ro() < pWin ? 'won' : 'lost';
          if (o.status === 'won') {
            if (isNew) { c.acquired = close; }
            const lag = ro.int(1, 4), lag2 = lag + ro.int(1, 2);
            if (close + lag >= 0) deliveries[close + lag].push({ o, share: .6, c, fam, units: 0 });
            if (close + lag2 >= 0) deliveries[close + lag2].push({ o, share: .4, c, fam, units: type === 'retrofit' ? 0 : Math.max(1, Math.round(value / 250000)) });
          } else { o.lostReason = ro.pick(['price', 'competitor', 'budget', 'spec', 'timing']); if (isNew) c.acquired = 9999; }
        } else {
          const prog = (35 - m) / Math.max(1, cyc + slip); const st = prog < .25 ? 0 : prog < .5 ? 1 : prog < .8 ? 2 : 3;
          o.stage = ['lead', 'qualified', 'proposal', 'negotiation'][st]; o.prob = [.1, .25, .45, .65][st];
          if (isNew) c.acquired = 9999;
        }
        if (o.closed === null || o.closed >= 0) opps.push(o);
      }
    }
    for (let m = -24; m < 0; m++) createOpps(m);
    for (let m = 0; m < 36; m++) {
      const mo = cal.months[m];
      createOpps(m);
      // project deliveries (kind 1)
      deliveries[m].forEach(dl => {
        const c = dl.c; ord++;
        const fp = dl.fam * 4 + Math.min(3, Math.floor(dl.o.value / 300000));
        const net = dl.o.value * dl.share, list = net / (1 - dl.o.discount);
        L.push(mo.wdl[rs.int(0, mo.wdl.length - 1)], m, c.id, fp, dl.share, net, list * .62 * costIdx(m), list, dl.o.partner ? 1 : 0, dl.o.rep, 255, ord, 0, 1, 1);
        if (dl.units) addUnits(c, dl.units, m, dl.fam);
        if (c.acquired > m) c.acquired = m;
      });
      // service and parts for active customers
      for (let ci = 0; ci < customers.length; ci++) {
        const c = customers[ci];
        if (c.acquired > m || c.churned !== null || !c.units) continue;
        const rep = repAt(c, m), vac = rep === 255;
        // activities
        if (!vac) A.push(m, c.id, rep, c.sz >= 2 ? 2 : 0, rs.pois((c.sz >= 2 ? 1.2 : .4) * reps[rep].visitRate));
        A.push(m, c.id, svc[c.region % svc.length], 0, rs.pois(c.units * .12));
        // churn
        let h = [.006, .0035, .002, .001][c.sz] * (vac ? 2.2 : 1) * (c.contractSince !== null && c.contractSince < m ? .5 : 1);
        if (rs() < h) { c.churned = m; c.churnCause = vac ? 'vacancy' : rs.pick(['competitor', 'plantClosed', 'inhouse', 'price']); continue; }
        // digital parts portal
        if (c.digitalSince === null && m >= 8 && rs() < .015 * (c.sz + 1)) c.digitalSince = m;
        const contract = c.contractSince !== null && c.contractSince < m;
        if (c.service) {
          // service value from installed units: older bases need more service
          const ageY = Math.max(0, (m - c._inst / c.units) / 12);
          const svcNet = c.units * 260 * (1 + .06 * ageY) * (vac ? .85 : 1) * (contract ? 1.2 : 1) * rs.ln(1, .08);
          ord++;
          L.push(mo.start, m, c.id, partStart - 3, c.units, svcNet, svcNet * .55, svcNet, c.region === partnerReg && m >= 10 ? 1 : 0, rep, 255, ord, 0, 1, 2);
        }
        const lamP = mo.days / c.cadence0 * (contract ? 1.15 : 1) * (vac ? .8 : 1);
        const nP = rs.pois(lamP);
        for (let k = 0; k < nP; k++) {
          ord++; const nl = 1 + rs.pois(1.2 + c.sz * .5);
          const ch = c.digitalSince !== null && c.digitalSince < m && rs() < .65 ? 2 : (c.region === partnerReg && m >= 10 && rs() < .4 ? 1 : 0);
          const day = mo.wdl[rs.int(0, mo.wdl.length - 1)];
          for (let l = 0; l < nl; l++) {
            const p = partIds[pickCum(rs, partCum)]; const lp = products[p].list * priceIdx(m); const qty = Math.max(1, rs.pois(1 + c.sz));
            const disc = clamp(.05 + c.sz * .03 + rs.n() * .02, 0, .3);
            L.push(day, m, c.id, p, qty, qty * lp * (1 - disc), qty * products[p].cost * costIdx(m), qty * lp, ch, rep, 255, ord, 0, l === 0 ? 1 : 0, 3);
          }
        }
      }
    }
    // potential (wallet) and size driver from installed base
    const unitsOf = new Map(); base.forEach(u => unitsOf.set(u.cust, (unitsOf.get(u.cust) || 0) + 1));
    customers.forEach(c => { c.X = unitsOf.get(c.id) || 0; c.potential = Math.round(c.X * (3120 + 2600) * 1.4 + [40000, 90000, 200000, 450000][c.sz]); if (c.rep === null) c.rep = 255; });
    const keep = customers.filter(c => c.acquired !== 9999);
    // remap ids (drop prospects that never became customers)
    const idMap = new Map(); keep.forEach((c, i) => { idMap.set(c.id, i); c.id = i; c.code = 'K' + String(i + 10001); });
    const lines = L.finish(); for (let i = 0; i < lines.n; i++) lines.cust[i] = idMap.get(lines.cust[i]);
    const acts = A.finish(); for (let i = 0; i < acts.n; i++) if (acts.cust[i] !== 65535) acts.cust[i] = idMap.has(acts.cust[i]) ? idMap.get(acts.cust[i]) : 65535;
    opps.forEach((o, i) => { o.id = i; o.cust = idMap.has(o.cust) ? idMap.get(o.cust) : null; });
    const base2 = base.filter(u => idMap.has(u.cust)).map(u => ({ cust: idMap.get(u.cust), prod: u.prod, installed: u.installed, hours: u.hours }));
    return {
      segments: SEG, segDriver: SEG.map(() => 'units'), beta: null, cats: [{ id: 0, key: 'equipment' }, { id: 1, key: 'service' }, { id: 2, key: 'parts' }], subs, products, channels: CH, branches: [],
      customers: keep, reps, lines: sortLinesByMonth(lines), activities: acts, opps, base: base2, events, promo: null,
      truth: { did: { field: 'contractSince', effect: .2, label: 'serviceContract', kind: 2 }, partnerRegion: partnerReg },
      priceIndex: Array.from({ length: 37 }, (_, m) => priceIdx(m)), costIndex: Array.from({ length: 37 }, (_, m) => +costIdx(m).toFixed(4)), partnerRegion: partnerReg
    };
  }

  // =====================================================================================
  function generate(opts) {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const preset = opts.preset || 'distribution', seed = opts.seed >>> 0 || 20261130, scale = Math.max(.5, Math.min(2, +opts.scale || 1));
    const R = name => mkR(hash(seed, preset, name));
    const cal = calendar();
    const namer = NM.makeNamer(mkR(hash(seed, 'names', preset)));
    const geo = GEO.build(mkR(hash(seed, 'geo')), NM.makeNamer(mkR(hash(seed, 'places'))));
    const ctx = { cal, geo, namer, R, scale, preset };
    const g = preset === 'saas' ? genSaaS(ctx) : preset === 'projects' ? genProjects(ctx) : genDistribution(ctx);
    const D = Object.assign({ v: 1 }, g);
    D.meta = { preset, seed, scale, currency: 'EUR', months: cal.months.map(({ wdl, ...m }) => m), nDays: cal.nDays, today: cal.today, periods: cal.periods, avgWd: cal.avgWd };
    D.geo = geo; D.regions = geo.regions.map(r => ({ id: r.id, name: r.name, x: r.x, y: r.y, businesses: r.businesses, terrain: r.terrain, metro: r.metro, cells: r.cells }));
    // rep of record at month (for budgets), using each customer's current owner and rep departure dates
    D._repAtMonth = (c, m) => {
      const cu = D.customers[c]; let id = cu.rep; if (id === 255 || id == null) return 255;
      const r = D.reps[id];
      if (r.hired > m) { if (r.replaces !== null && r.replaces !== undefined) { const o = D.reps[r.replaces]; return o.left !== null && o.left <= m ? 255 : o.id; } if (r.splitFrom !== undefined) return r.splitFrom; return 255; }
      return id;
    };
    buildCubes(D);
    buildBudget(D, R('budget'), preset === 'saas' ? [1.12, 1.18] : preset === 'projects' ? [1.05, 1.09] : [1.05, 1.08]);
    buildMgrForecast(D, R('mgr'));
    finishCustomers(D);
    // strip hidden simulation state
    D.customers.forEach(c => { for (const k in c) if (k.charAt(0) === '_') delete c[k]; });
    delete D._repAtMonth;
    D.costToServe = preset === 'saas' ? { order: { salesLed: 25, selfServe: 2, partner: 12 } } : preset === 'projects' ? { order: { direct: 120, partner: 60, portal: 15 } } : { order: { field: 8, phone: 12, branch: 9, eshop: 2.5, app: 2, edi: 3, autoRepl: 1.2 } };
    D.meta.genMs = Math.round((typeof performance !== 'undefined' ? performance : Date).now() - t0);
    D.meta.counts = { customers: D.customers.length, reps: D.reps.length, products: D.products.length, lines: D.lines.n, opps: D.opps.length };
    return D;
  }

  function transferables(D) {
    const t = [];
    const add = o => { for (const k in o) { const v = o[k]; if (v && v.buffer instanceof ArrayBuffer && t.indexOf(v.buffer) < 0) t.push(v.buffer); } };
    add(D.lines); add(D.activities); add(D.cube); add(D.budget); add(D.mgrForecast); if (D.monthStart) t.push(D.monthStart.buffer);
    return t;
  }

  // ---------- main-thread helpers ----------
  const DIMS = {
    month: (L, i) => L.month[i], cust: (L, i) => L.cust[i], prod: (L, i) => L.prod[i], chan: (L, i) => L.chan[i], rep: (L, i) => L.rep[i], branch: (L, i) => L.branch[i], promo: (L, i) => L.promo[i], kind: (L, i) => L.kind[i]
  };
  function hydrate(D) {
    const L = D.lines, M = 36;
    const prodCat = new Uint8Array(D.products.length), prodSub = new Uint16Array(D.products.length);
    D.products.forEach(p => { prodCat[p.id] = p.cat; prodSub[p.id] = p.sub; });
    const cSeg = new Uint8Array(D.customers.length), cSize = new Uint8Array(D.customers.length), cReg = new Uint8Array(D.customers.length);
    D.customers.forEach(c => { cSeg[c.id] = c.segment; cSize[c.id] = ['S', 'M', 'L', 'KA'].indexOf(c.size); cReg[c.id] = c.region; });
    const year = m => D.meta.months[m].y;
    const getters = Object.assign({}, DIMS, {
      cat: (L, i) => prodCat[L.prod[i]], sub: (L, i) => prodSub[L.prod[i]], seg: (L, i) => cSeg[L.cust[i]], size: (L, i) => cSize[L.cust[i]], region: (L, i) => cReg[L.cust[i]], year: (L, i) => year(L.month[i])
    });
    D.agg = function ({ by = [], from = 0, to = 35, filter = null, where = null } = {}) {
      const gs = by.map(b => getters[b]);
      const fl = filter ? Object.keys(filter).map(k => { const v = filter[k]; const g = getters[k]; const set = Array.isArray(v) ? new Set(v) : null; return set ? (L, i) => set.has(g(L, i)) : (L, i) => g(L, i) === v; }) : [];
      const map = new Map();
      const i0 = D.monthStart[from], i1 = D.monthStart[to + 1];
      for (let i = i0; i < i1; i++) {
        let ok = true; for (let k = 0; k < fl.length; k++) if (!fl[k](L, i)) { ok = false; break; }
        if (!ok || (where && !where(i, L))) continue;
        let key = ''; for (let k = 0; k < gs.length; k++) key += (k ? '|' : '') + gs[k](L, i);
        let a = map.get(key);
        if (!a) { a = { net: 0, cost: 0, list: 0, qty: 0, lines: 0, orders: 0, _c: new Set() }; gs.forEach((g, k) => a[by[k]] = g(L, i)); map.set(key, a); }
        a.net += L.net[i]; a.cost += L.cost[i]; a.list += L.list[i]; a.qty += L.qty[i]; a.lines++; if (L.first[i]) a.orders++; a._c.add(L.cust[i]);
      }
      const out = [];
      map.forEach(a => { a.customers = a._c.size; delete a._c; a.gm = a.net - a.cost; a.gmPct = a.net ? a.gm / a.net : 0; a.disc = a.list - a.net; a.discPct = a.list ? 1 - a.net / a.list : 0; a.aov = a.orders ? a.net / a.orders : 0; out.push(a); });
      return out;
    };
    D.total = opts => D.agg(Object.assign({}, opts, { by: [] }))[0] || { net: 0, cost: 0, gm: 0, list: 0, qty: 0, lines: 0, orders: 0, customers: 0 };
    D.cust = id => D.customers[id]; D.rep = id => id === 255 || id == null ? null : D.reps[id]; D.prod = id => D.products[id];
    D.custSeries = (id, k = 'net') => { const src = k === 'gm' ? D.cube.custMonthGM : k === 'orders' ? D.cube.custMonthOrders : D.cube.custMonth; return Array.from(src.subarray(id * M, id * M + M)); };
    D.sumMonths = (arr, from, to, stride, idx) => { let s = 0; for (let m = from; m <= to; m++) s += arr[(idx || 0) * (stride || 0) + m]; return s; };
    return D;
  }

  G.SODataEngine = { generate, hydrate, transferables, calendar, mkR, hash, version: 1 };
})(typeof self !== 'undefined' ? self : this);
