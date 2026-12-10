/* Sales Ops Manual · data operations for Part II (chapters 16, 18, 19): systems of record, matching customers between the
   ERP and the CRM, owner history, a simulated nightly pipeline, quality in six dimensions, lineage and the metrics catalogue.
   Everything is derived from the demo data D and the assumptions in ⚙; random choices use a fixed hash, so every reader
   sees the same result. Texts are in i18n (dops.*). */
(function () {
  'use strict';
  const P = () => D.meta.preset;
  const memo = (k, fn) => SO._memo(k, fn);
  // deterministic pseudo-random number in [0, 1) from two integers
  const hsh = (a, b) => { let x = (a * 2654435761 ^ b * 40503 ^ 0x5bd1e995) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489909) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; };

  // ------------------------------------------------------------ systems and systems of record
  const SYSTEMS = ['erp', 'billing', 'crm', 'web', 'price', 'hr', 'fin'];
  const sysOn = s => s === 'web' ? P() === 'distribution' : s === 'billing' ? P() === 'saas' : true;
  const core = () => P() === 'saas' ? 'billing' : 'erp';
  // entity → system of record and the systems that keep a copy
  const ENTITIES = () => [
    { k: 'customer', sor: core(), copies: ['crm', 'web', 'fin'] },
    { k: 'product', sor: core(), copies: ['web', 'price', 'crm'] },
    { k: 'price', sor: 'price', copies: [core(), 'web', 'crm'] },
    { k: 'employee', sor: 'hr', copies: ['crm', core()] },
    { k: 'territory', sor: 'crm', copies: ['hr'] },
    { k: 'sale', sor: core(), copies: ['fin'] },
    { k: 'opportunity', sor: 'crm', copies: [] },
    { k: 'activity', sor: 'crm', copies: [] },
    { k: 'target', sor: 'fin', copies: ['crm'] }
  ].concat(P() === 'projects' ? [{ k: 'installed', sor: 'erp', copies: ['crm'] }] : []).map(e => Object.assign(e, { copies: e.copies.filter(s => s !== e.sor && sysOn(s)) }));
  // model table → source system (for lineage)
  const TABLE_SYS = t => ({ calendar: null, customer: core(), customer_owner: 'crm', product: core(), price_list: 'price', employee: 'hr', territory: 'crm', branch: 'erp', channel: core(),
    sales_line: core(), activity: 'crm', opportunity: 'crm', opportunity_history: 'crm', target: 'fin', event_log: P() === 'saas' ? 'billing' : 'web', programme_membership: core(), subscription_month: 'billing', installed_unit: 'erp' })[t];
  // which role owns a formula, by the function its chapter belongs to
  const CH_OWNER = { 1: 'ops', 2: 'ops', 3: 'ops', 4: 'ops', 5: 'ops', 6: 'dir', 7: 'fin', 8: 'ops', 9: 'ops', 10: 'mkt', 11: 'ops', 12: 'ops', 13: 'ops', 14: 'ops', 15: 'ops', 16: 'ops', 18: 'it', 19: 'ops', 20: 'ops', 21: 'dir', 22: 'ops' };
  const DOPS = window.DOPS = { SYSTEMS, sysOn, ENTITIES, TABLE_SYS, CH_OWNER, hsh,
    STEPS: ['extract', 'crm', 'stage', 'match', 'model', 'snapshot', 'tests', 'metrics', 'publish'],
    QDIMS: ['completeness', 'validity', 'uniqueness', 'consistency', 'timeliness', 'accuracy'],
    ROLES: ['dir', 'ops', 'fin', 'it', 'mkt', 'hr'], GENT: ['customer', 'product', 'price', 'employee', 'territory', 'sale', 'opportunity', 'target'] };

  // ------------------------------------------------------------ matching customers between the core system and the CRM
  // The CRM holds every customer once more, some twice (a duplicate typed again), and some without the core system's code.
  // Rule 1: the same code. Rule 2: the same normalised name and region. What is left goes to a review queue.
  const LEGAL = /\b(ltd|inc|llc|plc|gmbh)\.?$/i;
  DOPS.norm = s => String(s).toLowerCase().replace(LEGAL, '').replace(/[^a-z0-9čšž]+/g, ' ').trim();
  DOPS.variant = (name, kind, seed) => {
    if (kind === 0) return name.toUpperCase();
    if (kind === 1) return name + ' Ltd';
    if (kind === 2) return name.replace(/ /g, ' - ').replace(/(\w)$/, '$1.');
    let i = 1 + Math.floor(hsh(seed, 77) * Math.max(1, name.length - 2)); while (i < name.length - 1 && !/[A-Za-z]/.test(name[i])) i++;
    return name.slice(0, i) + name[i] + name.slice(i);   // a doubled letter: a typo
  };
  SO.sources = function () {
    const dup = State.a('dupRate'), miss = State.a('codeMiss');
    return memo('src|' + dup + '|' + miss, () => {
      const C = D.customers, val = SO.custValue(), n = C.length;
      let exact = 0, byName = 0, review = 0, dups = 0, noCode = 0, revTwice = 0, rv = 0, ownerDiff = 0;
      const examples = [];
      C.forEach(c => {
        rv += val[c.id];
        // the customer's own CRM record: carries the code unless it was never entered
        if (hsh(c.id, 1) < miss) { noCode++; byName++; } else exact++;
        // a duplicate record, typed again with a variant of the name
        if (hsh(c.id, 2) < dup) {
          dups++;
          const kind = Math.floor(hsh(c.id, 3) * 4), name = DOPS.variant(c.name, kind, c.id), other = hsh(c.id, 4) < .5;
          const merged = DOPS.norm(name) === DOPS.norm(c.name);
          if (merged) byName++; else review++;
          if (other) { ownerDiff++; revTwice += val[c.id]; }
          if (examples.length < 6 && (examples.length < 4 || !merged)) examples.push({ id: c.id, a: c.name, b: name, rule: merged ? 'name' : 'review', other });
        }
      });
      const crm = n + dups;
      return { erp: n, crm, exact, byName, review, dups, noCode, golden: n, dupShare: crm ? dups / crm : 0, matchRate: crm ? (exact + byName) / crm : 0,
        validity: crm ? (crm - noCode) / crm : 0, ownerDiff, consistency: n ? 1 - ownerDiff / n : 0, revTwice, rv, examples };
    });
  };
  // revenue on lines whose seller of record is no longer the customer's owner: what overwriting the owner would credit wrongly
  SO.ownerHist = () => memo('ownHist', () => {
    const L = D.lines, a = D.monthStart[24], b = D.monthStart[36], seen = new Uint8Array(D.customers.length); let all = 0, moved = 0, changed = 0;
    for (let i = a; i < b; i++) {
      const r = L.rep[i]; if (r === 255) continue; all += L.net[i]; const c = D.customers[L.cust[i]];
      if (c.rep !== r && c.csm !== r) { moved += L.net[i]; if (!seen[c.id]) { seen[c.id] = 1; changed++; } }   // SaaS: seller or customer success both count as today's owner
    }
    return { all, moved, share: all ? moved / all : 0, changed, n: D.customers.length };
  });

  // ------------------------------------------------------------ the nightly pipeline over the last 90 days
  const DAY0 = Date.UTC(2023, 11, 1);
  DOPS.dayDate = d => new Date(DAY0 + d * 864e5);
  SO.pipeRuns = function () {
    const key = ['runs', State.a('failRate'), State.a('lateRate'), State.a('loadRate'), State.a('runStart'), State.a('slaHour'), State.a('freshMin')].join('|');
    return memo(key, () => {
      const nDays = D.meta.nDays, last = nDays - 1, N = 90, rate = State.a('loadRate'), t0 = State.a('runStart'), sla = State.a('slaHour');
      const monthOf = d => { const ms = D.meta.months; for (let m = Math.min(35, ms.length - 1); m >= 0; m--) if (d >= ms[m].start) return m; return 0; };
      const open = D.opps.filter(o => o.status === 'open').length, risk = SO.atRisk().rows.length, nF = F.list.filter(f => f.presets.indexOf(P()) >= 0).length;
      const days = [], ps = 1 + ['distribution', 'saas', 'projects'].indexOf(P()) * 7919;   // each industry has its own nights
      for (let d = last - N + 1; d <= last; d++) {
        const dt = DOPS.dayDate(d), wd = dt.getUTCDay(), work = wd > 0 && wd < 6, m = monthOf(d), mo = D.meta.months[m];
        const lines = work ? (D.monthStart[m + 1] - D.monthStart[m]) / mo.workdays : 0;
        const acts = work ? D.activities.n / D.meta.months.reduce((a, x) => a + x.workdays, 0) : 0;
        const rows = { extract: lines, crm: acts, stage: lines + acts, match: lines, model: lines + acts, snapshot: open, tests: lines + acts, metrics: nF, publish: risk };
        const fail = hsh(d * ps, 11) < State.a('failRate'), late = !fail && hsh(d * ps, 12) < State.a('lateRate');
        const failAt = fail ? 1 + Math.floor(hsh(d * ps, 13) * (DOPS.STEPS.length - 1)) : -1;
        let mins = 0;
        const steps = DOPS.STEPS.map((k, i) => {
          const r = Math.round(rows[k]), st = failAt < 0 ? 'ok' : i < failAt ? 'ok' : i === failAt ? 'failed' : 'skipped', min = st === 'skipped' ? 0 : r / rate;
          mins += min; return { k, rows: r, min, st };
        });
        const delay = late ? (sla - t0) * 60 + 30 + hsh(d * ps, 14) * 150 : 0;   // waited for a source system: finishes after the deadline
        const end = t0 + (mins + delay) / 60;
        const status = fail ? 'failed' : end > sla ? 'late' : 'ok';
        days.push({ d, date: dt, work, steps, rows: Math.round(rows.stage), mins, end, status, failAt });
      }
      const onTime = days.filter(x => x.status === 'ok').length;
      // full reload against the nightly increment
      const fullRows = D.lines.n + D.activities.n, incRows = days.filter(x => x.work).reduce((a, x) => a + x.rows, 0) / Math.max(1, days.filter(x => x.work).length);
      return { days, N, onTime, fresh: onTime / N, failed: days.filter(x => x.status === 'failed').length, late: days.filter(x => x.status === 'late').length,
        fullRows, incRows, fullMin: fullRows / rate, incMin: incRows / rate, open, risk, nF, rate };
    });
  };

  // ------------------------------------------------------------ data quality in six dimensions
  SO.dqDims = function () {
    const s = SO.sources(), q = SO.dq(), r = SO.pipeRuns();
    return [
      { k: 'completeness', v: q.dq, fid: 'dq', inputs: { v: q.valid, F: q.F, N: q.N } },
      { k: 'validity', v: s.validity, fid: 'qShare', inputs: { x: s.crm - s.noCode, n: s.crm } },
      { k: 'uniqueness', v: 1 - s.dupShare, fid: 'qShare', inputs: { x: s.crm - s.dups, n: s.crm } },
      { k: 'consistency', v: s.consistency, fid: 'qShare', inputs: { x: s.erp - s.ownerDiff, n: s.erp } },
      { k: 'timeliness', v: r.fresh, fid: 'freshness', inputs: { k: r.onTime, n: r.N } },
      { k: 'accuracy', v: null }
    ].map(x => Object.assign(x, { pass: x.v == null ? null : x.v >= State.a('dqMin') }));
  };
  SO.dqScore = function () { const m = SO.dqDims().filter(x => x.v != null); return { n: m.length, sum: m.reduce((a, x) => a + x.v, 0), score: m.reduce((a, x) => a + x.v, 0) / m.length }; };

  // ------------------------------------------------------------ lineage and the metrics catalogue
  SO.lineage = function (fid) {
    const tabs = (DM.FM[fid] || []).filter(t => DM.get(t) && DM.get(t).presets.indexOf(P()) >= 0);
    const sys = [...new Set(tabs.map(TABLE_SYS).filter(Boolean))];
    return { fid, tabs, sys };
  };
  SO.catalog = function () {
    return F.list.filter(f => f.presets.indexOf(P()) >= 0).map(f => {
      const L = SO.lineage(f.id);
      return { id: f.id, ch: f.chapter, name: I18N.p(f.name), plain: I18N.p(f.plain), tabs: L.tabs, sys: L.sys, owner: CH_OWNER[f.chapter] || 'ops', data: L.tabs.length > 0 };
    }).sort((a, b) => a.ch - b.ch);
  };

  // ------------------------------------------------------------ self-tests
  const base = SO.selfTest;
  SO.selfTest = function () {
    const r = base.apply(this, arguments), ok = (name, cond, detail) => r.results.push({ name, ok: !!cond, detail });
    const s = SO.sources();
    ok('sources: every CRM record is matched or queued (exact + by name + review = CRM rows)', s.exact + s.byName + s.review === s.crm, { crm: s.crm, exact: s.exact, byName: s.byName, review: s.review });
    ok('sources: name normalisation merges case, legal form and punctuation, not typos', DOPS.norm(DOPS.variant('Brusor Roofing', 0, 1)) === DOPS.norm('Brusor Roofing') && DOPS.norm(DOPS.variant('Brusor Roofing', 1, 1)) === DOPS.norm('Brusor Roofing') && DOPS.norm(DOPS.variant('Brusor Roofing', 2, 1)) === DOPS.norm('Brusor Roofing') && DOPS.norm(DOPS.variant('Brusor Roofing', 3, 1)) !== DOPS.norm('Brusor Roofing'), {});
    const p = SO.pipeRuns();
    ok('pipeline: ' + p.N + ' nights, on time + late + failed add up, a failed step skips the rest', p.onTime + p.late + p.failed === p.N && p.days.every(d => d.failAt < 0 || d.steps.slice(d.failAt + 1).every(x => x.st === 'skipped')), { on: p.onTime, late: p.late, failed: p.failed });
    ok('pipeline: the nightly increment is far smaller than a full reload', p.incRows < p.fullRows / 50, { inc: Math.round(p.incRows), full: p.fullRows });
    const oh = SO.ownerHist(); ok('owner history: revenue moved to a new owner is a share between 0 and 1', oh.share >= 0 && oh.share < 1, { share: +oh.share.toFixed(4), changed: oh.changed });
    const dd = SO.dqDims(); ok('quality: five measured dimensions between 0 and 1', dd.filter(x => x.v != null).length === 5 && dd.every(x => x.v == null || (x.v >= 0 && x.v <= 1)), dd.map(x => x.k + ':' + (x.v == null ? '-' : x.v.toFixed(3))));
    r.ok = r.results.every(x => x.ok);
    return r;
  };
})();
