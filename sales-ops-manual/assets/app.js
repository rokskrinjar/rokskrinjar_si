/* Sales Ops Manual · page shell shared by the cover and every chapter.
   Text renders immediately from i18n; widgets show a skeleton and fill once the demo data is generated (Web Worker,
   falling back to the main thread). Any change of language, industry, tone, theme or assumptions re-renders the page. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const t = (k, v) => I18N.t(k, v);

  // Part I (1–12) explains what Sales Ops is, Part II (13–22) builds it step by step, Part III is the appendix.
  // The appendix has the internal number 23 and is shown as "A". Chapters that are not written yet are listed but not linked.
  const READY = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]);
  const CH = [
    [1, '01-what-is-sales-ops'], [2, '02-where-it-sits'], [3, '03-functions'], [4, '04-revenue-algebra'], [5, '05-customers'], [6, '06-coverage-capacity'], [7, '07-targets-incentives'],
    [8, '08-pricing-margin'], [9, '09-forecasting'], [10, '10-omnichannel'], [11, '11-kpis-rhythm-tools'], [12, '12-ideas-other-industries'],
    [13, '13-maturity-model', 2], [14, '14-roadmap', 2], [15, '15-first-90-days', 2], [16, '16-data-sources', 2], [17, '17-data-model', 2], [18, '18-data-pipelines', 2],
    [19, '19-data-governance', 2], [20, '20-reports-to-decisions', 2], [21, '21-levers-in-order', 2], [22, '22-advanced', 2],
    [23, 'appendix-a-cheat-sheet', 3, 'A']
  ].map(([n, slug, part, label]) => ({ n, slug, part: part || 1, label: label || String(n), ready: READY.has(n) }));
  const N_CHAPTERS = CH.filter(c => c.part < 3).length;
  // chapters with a header illustration (assets/images/chNN.webp, transparent, square; see PLAN-SLIKE.md)
  const CH_IMG = new Set([]);

  const App = window.App = {
    CH, chapters: {}, studioReady: true, esc,
    root: document.body.dataset.root || './',
    page: document.body.dataset.page || 'cover',
    chapter: +document.body.dataset.chapter || 0,
    q(extra) { const q = new URLSearchParams({ lang: State.lang, preset: State.preset, tone: State.tone }); if (State.theme === 'dark') q.set('theme', 'dark'); for (const k in extra || {}) q.set(k, extra[k]); return '?' + q.toString(); },
    chapterInfo: n => CH.find(c => c.n === n),
    chLabel: n => { const c = CH.find(x => x.n === n); return c ? c.label : String(n); },
    chKicker: n => { const c = CH.find(x => x.n === n); return c && c.part === 3 ? t('ui.appendixN', { n: c.label }) : t('ui.chapterN', { n }); },
    chRead: n => { const c = CH.find(x => x.n === n); return c && c.part === 3 ? t('ui.readAppendix', { n: c.label }) : t('ui.readChapter', { n }); },
    chapterHref(n, hash) { const c = CH.find(x => x.n === n); return App.root + 'chapters/' + c.slug + '.html' + App.q() + (hash ? '#' + hash : ''); },
    coverHref() { return App.root + 'index.html' + App.q(); },
    studioHref(mod) { return App.root + 'studio/index.html' + App.q() + (mod ? '#' + mod : ''); },
    appHref(pg) { return App.root + 'app/index.html' + App.q() + (pg ? '#' + pg : ''); },
    // inline markup in i18n strings: **bold**, *italic*, {var} → provided HTML
    md(key, vars) {
      let s = esc(t(key)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
      if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? vars[k] : m);
      return s;
    }
  };

  // Studio modules; a module is linked only once it is built (no dead links)
  App.MODULES = ['home', 'functions', 'revenue', 'customers', 'coverage', 'targets', 'pricing', 'forecast', 'channels', 'kpis', 'lab', 'path', 'data', 'formulas'].map(k => ({ k, ready: true }));

  // ------------------------------------------------------------ widgets registry (used by diagrams and widgets)
  const W = window.W = { reg: {} };
  W.register = (name, def) => { W.reg[name] = def; };

  // ------------------------------------------------------------ data
  const memo = {};
  const D0 = window.D = { generate };
  function generate(opts) {
    const o = Object.assign({ preset: State.preset, seed: 20261130, scale: 1 }, opts || {});
    const key = o.preset + '|' + o.seed + '|' + o.scale;
    if (memo[key]) return Promise.resolve(install(memo[key]));
    return new Promise((res, rej) => {
      let done = false;
      const fallback = () => { if (done) return; done = true; setTimeout(() => { try { const raw = SODataEngine.generate(o); memo[key] = raw; res(install(raw)); } catch (e) { rej(e); } }, 30); };
      try {
        const wk = new Worker(App.root + 'assets/engine/worker.js');
        wk.onmessage = e => { if (done) return; done = true; wk.terminate(); if (e.data.ok) { memo[key] = e.data.D; res(install(e.data.D)); } else rej(new Error(e.data.error)); };
        wk.onerror = ev => { ev.preventDefault && ev.preventDefault(); wk.terminate(); fallback(); };
        wk.postMessage(o);
      } catch (e) { fallback(); }
    });
  }
  function install(raw) {
    for (const k in window.D) if (k !== 'generate') delete window.D[k];
    SODataEngine.hydrate(raw);
    Object.assign(window.D, raw, { generate, fmt: Fmt });
    SO.clear();
    return window.D;
  }
  App.dataReady = false;

  // ------------------------------------------------------------ drawer, toast
  let lastFocus = null;
  App.drawer = {
    open({ kicker, title, html, foot, opener, cls }) {
      const dr = $('#drawer');
      dr.className = 'drawer' + (cls ? ' ' + cls : '');
      dr.innerHTML = `<div class="dr-h"><div><div class="kicker">${esc(kicker || '')}</div><h2 id="dr-title">${esc(title || '')}</h2></div><button type="button" class="ib x" data-close aria-label="${esc(t('ui.close'))}">✕</button></div><div class="dr-b">${html || ''}</div><div class="dr-f">${foot || ''}</div>`;
      lastFocus = opener || document.activeElement;
      document.body.classList.add('dr-open');
      dr.setAttribute('aria-hidden', 'false');
      setTimeout(() => { const x = dr.querySelector('[data-close]'); x && x.focus(); }, 30);
    },
    close() { if (!document.body.classList.contains('dr-open')) return; document.body.classList.remove('dr-open'); $('#drawer').setAttribute('aria-hidden', 'true'); if (lastFocus && lastFocus.isConnected) lastFocus.focus(); },
    isOpen: () => document.body.classList.contains('dr-open')
  };
  App.toast = function (msg, ms) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(App._tt); App._tt = setTimeout(() => el.classList.remove('on'), ms || 4200);
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') App.drawer.close();
    if (e.key === 'Tab' && App.drawer.isOpen()) {
      const f = $$('#drawer button, #drawer a[href], #drawer input, #drawer select').filter(x => !x.disabled && x.offsetParent !== null);
      if (!f.length) return; const a = f[0], b = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
    }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) App.drawer.close(); });

  // ------------------------------------------------------------ one profile drawer for customers, sellers and deals
  const Mo = 36;
  App.profLink = (kind, id, text) => `<button type="button" class="plink" data-prof="${kind}:${id}">${esc(text)}</button>`;
  App.spark = function (vals, { hiFrom = 24, h = 54 } = {}) {
    const n = vals.length, w = 360, bw = w / n, mx = Math.max(...vals, 1e-9);
    let s = `<svg class="ch spark" viewBox="0 0 ${w} ${h + 14}" role="img" aria-label="${esc(t('prof.sparkAria'))}">`;
    vals.forEach((v, i) => { const bh = Math.max(v > 0 ? 1 : 0, v / mx * h); s += `<rect x="${(i * bw + .6).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${(bw - 1.2).toFixed(1)}" height="${bh.toFixed(1)}" style="fill:var(${i >= hiFrom ? '--ac' : '--py'})"/>`; });
    [0, 12, 24].forEach(m => { s += `<text x="${m * bw}" y="${h + 12}" class="sm">${esc(String(D.meta.months[m].y))}</text>`; });
    return s + '</svg>';
  };
  const row = (k, v) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`;
  App.profile = function (kind, id, opener) {
    if (!App.dataReady) return;
    const P = D.meta.preset, sum = (a, b, arr, idx, st) => D.sumMonths(arr, a, b, st, idx);
    if (kind === 'cust') {
      const c = D.customers[id]; if (!c) return;
      const ser = D.custSeries(id), r12 = ser.slice(24).reduce((x, y) => x + y, 0), p12 = ser.slice(12, 24).reduce((x, y) => x + y, 0);
      const g12 = D.custSeries(id, 'gm').slice(24).reduce((x, y) => x + y, 0);
      const rep = D.reps[c.rep];
      const opps = D.opps.filter(o => o.cust === id && o.status === 'open');
      let rows = row(t('prof.segment'), esc(t('seg.' + P + '.' + D.segments[c.segment]))) + row(t('prof.size'), esc(t('size.' + c.size))) + row(t('prof.region'), esc(D.regions[c.region].name)) +
        row(t('prof.seller'), rep ? App.profLink('rep', rep.id, rep.name) + ` <span class="mut">· ${esc(t('role.' + rep.role))}</span>` : '–') +
        row(t('prof.status'), esc(t('status.' + c.status)) + (c.churnCause && c.status === 'lost' ? ` · ${esc(t('cause.' + c.churnCause))}` : '')) +
        row(t('prof.since'), esc(c.acquired < 0 ? t('prof.before', { m: Fmt.month(0) }) : Fmt.month(c.acquired)));
      if (P === 'saas') rows += row(t('prof.plan'), esc(t('plan.' + (D.plans[c.plan] || 'starter')))) + row(t('prof.seats'), Fmt.int(c.seats)) + row('ARR', Fmt.eur(c.arr)) + (c.renewalDate != null && c.churned === null ? row(t('prof.renewal'), esc(t('cu.inMonths', { n: (() => { let m = c.renewalDate; while (m <= 35) m += 12; return m - 35; })() }))) : '') +
        (c.usage ? row(t('prof.usage'), Fmt.pct(c.usage[c.usage.length - 1], 0) + ` <span class="mut">(${esc(t('prof.usageWas', { v: Fmt.pct(c.usage[Math.max(0, c.usage.length - 7)], 0) }))})</span>`) : '');
      else if (c.cadence) rows += row(t('prof.rhythm'), esc(t('prof.rhythmV', { d: Fmt.int(c.cadence), s: Fmt.int(c.daysSince) }))) + row(t('prof.overdue'), F.num('share', { x: c.daysSince, n: c.cadence }, Fmt.num(c.overdue, 1) + '×'));
      if (window.SO && SO.abc) { const k = SO.abc().cls[id], w = SO.wallet().rows.find(r => r.id === id); if (k >= 0) rows += row(t('prof.abc'), ['A', 'B', 'C'][k]); if (w) rows += row(t('cu.sow'), F.num('sow', { R: w.R, W: w.W })) + row(t('cu.gap'), F.num('gap', { W: w.W, R: w.R })); }
      if (c.channels && c.channels.length) rows += row(t('prof.channels'), esc(c.channels.map(k => t('chan.' + P + '.' + D.channels[k])).join(', ')));
      if (opps.length) rows += row(t('prof.openDeals'), esc(t('prof.openDealsV', { n: opps.length, v: Fmt.eurK(opps.reduce((x, o) => x + o.value, 0)) })));
      // in the Sales Ops App: open the full customer page
      if (App.app360) rows += row('', `<button type="button" class="ib" data-to360="${id}">${esc(t('c3.open'))}</button>`);
      const html = `<div class="dr-s"><div class="dr-t">${esc(t(P === 'saas' ? 'prof.revSaas' : 'prof.rev'))}</div>${App.spark(ser)}
        <table class="dr-tab">${row(t('prof.r12'), F.num('growth', { x1: r12, x0: p12 }, Fmt.eurK(r12)))}${row(t('prof.p12'), Fmt.eurK(p12))}${row(t('prof.d12'), p12 > 0 ? `<span class="${r12 >= p12 ? 'pos' : 'neg'}">${Fmt.delta(r12 / p12 - 1)}</span>` : '–')}${r12 > 0 ? row(t('prof.gm12'), F.num('gmPct', { GM: g12, R: r12 })) : ''}</table></div>
        <div class="dr-s"><div class="dr-t">${esc(t('prof.facts'))}</div><table class="dr-tab">${rows}</table></div>`;
      App.drawer.open({ kicker: t('prof.customer') + ' · ' + c.code, title: c.name, html, opener });
      return;
    }
    if (kind === 'rep') {
      const r = D.reps[id]; if (!r) return;
      const [a, b] = D.meta.periods.ytd;
      const ser = Array.from(D.cube.repMonth.subarray(id * Mo, id * Mo + Mo));
      let act = 0, bud = 0; for (let m = a; m <= b; m++) { act += D.cube.repMonth[id * Mo + m]; bud += D.budget.rep[id * 37 + m]; }
      const own = D.customers.filter(c => c.rep === id && c.status !== 'lost');
      const mgr = r.manager != null ? D.reps[r.manager] : null;
      let rows = row(t('prof.role'), esc(t('role.' + r.role))) + row(t('prof.region'), esc(D.regions[r.region] ? D.regions[r.region].name : '–')) + (mgr ? row(t('prof.manager'), App.profLink('rep', mgr.id, mgr.name)) : '') +
        row(t('prof.hired'), esc(r.hired < 0 ? t('prof.before', { m: Fmt.month(0) }) : Fmt.month(r.hired))) + (r.left != null ? row(t('prof.left'), esc(Fmt.month(r.left)) + (r.replacedBy != null ? ' · ' + App.profLink('rep', r.replacedBy, D.reps[r.replacedBy].name) : '')) : '') +
        row(t('prof.ownCust'), Fmt.int(own.length));
      const top = own.slice().sort((x, y) => y.rev12 - x.rev12).slice(0, 6);
      const html = `<div class="dr-s"><div class="dr-t">${esc(t('prof.repRev'))}</div>${App.spark(ser)}
        <table class="dr-tab">${row(t('prof.ytd'), Fmt.eurK(act))}${bud > 0 ? row(t('prof.plan2'), Fmt.eurK(bud)) + row(t('prof.attain'), F.num('attain', { R: act, Q: bud })) : ''}</table></div>
        <div class="dr-s"><div class="dr-t">${esc(t('prof.facts'))}</div><table class="dr-tab">${rows}</table></div>
        ${top.length ? `<div class="dr-s"><div class="dr-t">${esc(t('prof.topCust'))}</div><table class="dr-tab">${top.map(c => `<tr><td>${App.profLink('cust', c.id, c.name)}</td><td>${Fmt.eurK(c.rev12)}</td></tr>`).join('')}</table></div>` : ''}`;
      App.drawer.open({ kicker: t('prof.seller2'), title: r.name, html, opener });
      return;
    }
    if (kind === 'opp') {
      const o = D.opps[id]; if (!o) return;
      const c = o.cust != null ? D.customers[o.cust] : null, r = D.reps[o.rep];
      const rows = row(t('prof.value'), Fmt.eurK(o.value)) + (o.prob != null ? row(t('prof.prob'), Fmt.pct(o.prob, 0)) : '') + (o.stage ? row(t('prof.stage'), esc(t('stage.' + o.stage))) : '') +
        row(t('prof.expClose'), esc(Fmt.month(Math.min(36, o.expClose)))) + row(t('prof.created'), esc(Fmt.month(Math.max(0, o.created)))) +
        (c ? row(t('prof.customer'), App.profLink('cust', c.id, c.name)) : row(t('prof.customer'), esc(t('prof.prospect')))) + (r ? row(t('prof.seller'), App.profLink('rep', r.id, r.name)) : '');
      App.drawer.open({ kicker: t('prof.opp'), title: t('opp.' + o.type) + ' · ' + Fmt.eurK(o.value), html: `<div class="dr-s"><table class="dr-tab">${rows}</table></div>`, opener });
    }
  };
  document.addEventListener('click', e => { const g = e.target.closest('[data-to360]'); if (g && App.app360) { const dr = document.querySelector('.drawer'); App.app360(+g.dataset.to360); const x = document.querySelector('.drawer [data-act="close"], .drawer .dr-h .x'); if (x) x.click(); return; } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-prof]'); if (!b) return; const [k, i] = b.dataset.prof.split(':'); App.profile(k, +i, b); });

  // ------------------------------------------------------------ assumptions panel
  const unitLabel = u => ({ h: 'h', pct: '%', eur: '€', x: '×', dec: '', days: t('ui.unit.days'), months: t('ui.unit.months'), rpm: t('ui.unit.rpm') })[u] || '';
  App.openAssumptions = function (opener) {
    const used = App.page === 'chapter' && App.chapters[App.chapter] ? (App.chapters[App.chapter].uses || []) : App.page === 'studio' && App.studioUses ? App.studioUses() : App.page === 'app' && App.appUses ? App.appUses() : [];
    const groups = {};
    State.A_DEFS.forEach(a => { if (a.only && a.only.indexOf(State.preset) < 0) return; (groups[a.ch] = groups[a.ch] || []).push(a); });
    const row = a => {
      const v = State.a(a.id), ch = State.isChanged(a.id);
      const lab = `<label for="as-${a.id}">${esc(t('as.' + a.id))}${used.indexOf(a.id) >= 0 ? ` <span class="chip">${esc(t('ui.usedHere'))}</span>` : ''}</label>`;
      const reset = `<button type="button" class="rs" data-reset="${a.id}" ${ch ? '' : 'hidden'}>${esc(t('ui.reset'))}</button>`;
      if (a.unit === 'eurMap' || a.unit === 'hList' || a.unit === 'lvlList' || a.unit === 'moList') {
        const m = v, u = a.unit;
        const lk = k => u === 'hList' ? t('fn.' + (+k + 1) + '.name') : u === 'lvlList' ? MAT.DIMS[k].code + ' · ' + t('mat.dim.' + MAT.DIMS[k].k) : u === 'moList' ? t('path.' + MAT.PHASES[k].k + '.name') : t('chan.' + State.preset + '.' + k);
        const step = u === 'hList' || u === 'moList' ? 0.5 : u === 'lvlList' ? 1 : 0.1, unitS = u === 'hList' ? t('ui.unit.hWeek') : u === 'lvlList' ? t('mat.lvlUnit') : u === 'moList' ? t('ui.unit.months') : '€';
        return `<div class="as-r${ch ? ' ch' : ''}" data-as="${a.id}">${lab}${reset}<div class="as-map">${Object.keys(m).map(k => `<label for="as-${a.id}-${k}">${esc(lk(k))}</label><span class="ctl"><input id="as-${a.id}-${k}" type="number" step="${step}" min="${u === 'lvlList' ? 1 : 0}"${u === 'lvlList' ? ' max="5"' : ''} value="${m[k]}" data-asmap="${a.id}" data-k="${k}"><span class="u">${esc(unitS)}</span></span>`).join('')}</div><div class="src">${esc(t(a.src))}</div></div>`;
      }
      const shown = a.unit === 'pct' ? +(v * 100).toFixed(2) : v;
      const step = a.unit === 'pct' ? +(a.step * 100).toFixed(2) : a.step;
      const mn = a.unit === 'pct' ? a.min * 100 : a.min, mx = a.unit === 'pct' ? a.max * 100 : a.max;
      return `<div class="as-r${ch ? ' ch' : ''}" data-as="${a.id}">${lab}<span class="ctl"><input id="as-${a.id}" type="number" step="${step}" min="${mn}" max="${mx}" value="${shown}" data-asid="${a.id}" data-unit="${a.unit}"><span class="u">${esc(unitLabel(a.unit))}</span>${reset}</span><div class="src">${esc(t(a.src))}</div></div>`;
    };
    const html = `<div class="dr-s"><p>${App.md('ui.asIntro')}</p></div>` + Object.keys(groups).sort((a, b) => a - b).map(g => `<div class="as-g"><h3>${esc(App.chKicker(+g))} · ${esc(t('ch.' + g + '.title'))}</h3>${groups[g].map(row).join('')}</div>`).join('');
    const foot = `<button type="button" class="ib" data-reset="__all">${esc(t('ui.resetAll'))}</button>`;
    App.drawer.open({ kicker: t('ui.assumptions'), title: t('ui.asTitle', { preset: t('preset.' + State.preset) }), html, foot, opener, cls: 'as-dr' });
  };
  document.addEventListener('change', e => {
    const i = e.target;
    if (i.dataset.asid) { const a = State.adef(i.dataset.asid); let v = parseFloat(i.value); if (!isFinite(v)) return; if (a.unit === 'pct') v /= 100; v = Math.min(a.max ?? Infinity, Math.max(a.min ?? -Infinity, v)); State.setA(a.id, v); refreshAsRow(a.id); }
    if (i.dataset.asmap) { const id = i.dataset.asmap, old = State.a(id), cur = Array.isArray(old) ? old.slice() : Object.assign({}, old); let v = parseFloat(i.value); if (!isFinite(v) || v < 0) return; if (State.adef(id).unit === 'lvlList') v = Math.min(5, Math.max(1, Math.round(v))); cur[i.dataset.k] = v; State.setA(id, cur); refreshAsRow(id); }
  });
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-reset]'); if (!r) return;
    const id = r.dataset.reset;
    if (id === '__all') { State.resetA(); App.openAssumptions(); return; }
    State.resetA(id); App.openAssumptions();
  });
  function refreshAsRow(id) { const row = $(`[data-as="${id}"]`); if (!row) return; const ch = State.isChanged(id); row.classList.toggle('ch', ch); const b = row.querySelector('[data-reset]'); if (b) b.hidden = !ch; }

  // ------------------------------------------------------------ header
  const ICON = {
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    lens: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="6.5" cy="14" r="4"/><circle cx="17.5" cy="14" r="4"/><path d="M10.5 14h3M2.5 14 4 6h3M21.5 14 20 6h-3"/></svg>'
  };
  App.ICON = ICON;
  const seg = (name, cur, opts, label) => `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" aria-pressed="${cur === v}">${esc(l)}</button>`).join('')}</div>`;
  function header() {
    const chn = App.chapter, full = App.page === 'chapter' || App.page === 'studio' || App.page === 'app', isApp = App.page === 'app';
    const nChanged = State.changedA().length;
    return `<a class="skip" href="#main">${esc(t('ui.skip'))}</a>
    <header class="top"><div class="in">
      <a class="brand" href="${App.coverHref()}">${t('ui.brandHtml')}</a>
      ${chn ? `<span class="crumb hide-t">${esc(App.chKicker(chn))} · <b>${esc(t('ch.' + chn + '.title'))}</b></span>` : App.page === 'studio' ? `<span class="crumb hide-t"><b>${esc(t('ui.studio'))}</b></span>` : isApp ? `<span class="crumb hide-t"><b>${esc(t('app.name'))}</b></span>${App.appBadge ? App.appBadge() : ''}` : ''}
      <span class="sp"></span>
      ${full ? seg('preset', State.preset, State.PRESETS.map(p => [p, t('preset.' + p)]), t('ui.industry')) : ''}
      ${full && !isApp ? seg('tone', State.tone, [['plain', t('ui.plain')], ['math', t('ui.math')]], t('ui.tone')) : ''}
      ${seg('lang', State.lang, [['en', 'EN'], ['sl', 'SL']], t('ui.language'))}
      <button type="button" class="ib" data-act="theme" aria-label="${esc(t(State.theme === 'dark' ? 'ui.lightTheme' : 'ui.darkTheme'))}">${State.theme === 'dark' ? ICON.sun : ICON.moon}</button>
      ${full ? `<button type="button" class="ib" data-act="assume" aria-label="${esc(t('ui.assumptions'))}">${ICON.gear}<span class="hide-m">${esc(t('ui.assumptions'))}</span>${nChanged ? `<span class="dot" title="${esc(t('ui.asChanged', { n: nChanged }))}"></span>` : ''}</button>` : ''}
      ${isApp ? `<a class="ib hide-n" href="${App.studioHref()}">${esc(t('ui.studio'))}</a>` : ''}
      ${App.page !== 'app' ? `<a class="ib hide-n" href="${App.appHref()}">${esc(t('app.short'))}</a>` : ''}
      ${App.studioReady && App.page !== 'studio' && !isApp ? `<a class="ib pri" href="${App.studioHref(App.chapters[chn] && App.chapters[chn].module)}">${esc(t('ui.studio'))} →</a>` : ''}
    </div>${App.page === 'chapter' ? '<div class="progress"><i></i></div>' : ''}</header>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-set]');
    if (b) { const k = b.dataset.set, v = b.dataset.v; if (State[k] !== v) State.set({ [k]: v }); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'theme') State.set({ theme: State.theme === 'dark' ? 'light' : 'dark' });
    if (a.dataset.act === 'assume') App.openAssumptions(a);
  });

  // ------------------------------------------------------------ chapter renderer
  function blockHtml(b, spec, idx) {
    if (b.sec) return `<h2 id="${b.sec}">${b.num ? `<span class="n">${b.num}</span>` : ''}${esc(t(b.h))}</h2>`;
    if (b.p) { if (b.only && b.only.indexOf(State.preset) < 0) return ''; if (b.vars && b.needsData && !App.dataReady) return `<p class="skel">${esc(t('ui.generating'))}</p>`; return `<p${b.say ? ' class="say"' : ''}>${App.md(b.byPreset ? b.p + '.' + State.preset : b.p, b.vars && App.dataReady ? b.vars() : null)}</p>`; }
    if (b.ul) return `<ul>${b.ul.map(k => `<li>${App.md(k)}</li>`).join('')}</ul>`;
    if (b.formula) {
      const fid = typeof b.formula === 'function' ? b.formula() : b.formula, rough = typeof b.rough === 'function' ? b.rough() : b.rough;
      const f = F.get(fid); if (f && f.presets.indexOf(State.preset) < 0) return '';
      const math = State.tone === 'math';
      return `<div class="formula"><div class="lab">${esc(t(math ? 'ui.exactFormula' : 'ui.roughFormula'))}${b.title ? ' · ' + esc(t(b.title)) : ''}<span class="tg"><button type="button" class="chip" data-f="${fid}" ${b.inputs && App.dataReady ? `data-in="${esc(JSON.stringify(b.inputs()))}"` : ''}>F · ${esc(fid)}</button></span></div>${math ? F.html(fid, null) : `<div class="rough">${App.md(rough)}</div>`}</div>`;
    }
    if (b.wg || b.dg) return `<div class="wslot" data-w="${b.wg || b.dg}" data-i="${idx}"><div class="${b.dg ? 'dg' : 'wg'}"><div class="${b.dg ? '' : 'wg-b'}"><div class="skel">${esc(t('ui.generating'))}</div></div></div></div>`;
    if (b.lens) return buildHtml(spec.n) + `<section class="lens" id="lens" aria-labelledby="lens-h"><div class="lens-h" id="lens-h">${ICON.lens}${esc(t('ui.lens'))}${seg('preset', State.preset, State.PRESETS.map(p => [p, t('preset.' + p)]), t('ui.industry'))}</div><div class="lens-b" data-lens>${App.dataReady ? lensHtml(spec) : `<div class="skel">${esc(t('ui.generating'))}</div>`}</div></section>`;
    if (b.formulas) return `<h2 id="formulas"><span class="n">${App.chLabel(spec.n)}.${b.num || ''}</span>${esc(t('ui.formulasHere'))}</h2><div class="flist" data-flist>${App.dataReady ? flistHtml(spec) : ''}</div>`;
    if (b.app) return `<div class="studio appbox"><span><b>${esc(t('ui.openApp'))}</b> ${esc(t(b.app))}</span><a class="ib" href="${App.appHref(b.page)}">${esc(t('ui.openAppPage'))}</a></div>`;
    if (b.studio) return App.studioReady ? `<div class="studio"><span><b>${esc(t('ui.openStudio'))}</b> ${esc(t(b.studio))}</span><a class="ib" href="${App.studioHref(b.module)}">${esc(t('ui.openModule'))}</a></div>` : '';
    return '';
  }
  // "Building it": where a chapter of Part I appears on the roadmap of Part II (dimension, level by phase, steps)
  function buildHtml(n) {
    const me = CH.find(c => c.n === n); if (!me || me.part !== 1 || !MAT.buildFor) return '';
    const B = MAT.buildFor(n), road = App.chapterHref(14, 's2'), mat = App.chapterHref(13);
    const dims = B.dims.map(d => `<p>${App.md('bld.dim', { d: `<b>${esc(d.code)} · ${esc(t('mat.dim.' + d.k))}</b>`, l: `<b>${d.l}</b>`, path: d.path.filter(x => x.lv > d.l).map(x => esc(t('bld.ph', { i: x.i, l: x.lv }))).join(' → ') || esc(t('bld.top')) })}</p>`).join('');
    const steps = B.phases.map(p => `<li><span class="bld-p">${esc(t('bld.phase', { i: p.i }))} · ${esc(t('path.' + p.k + '.name'))}</span>${p.steps.map(s => esc(t('path.st.' + s.k))).join(' ')}</li>`).join('');
    return `<aside class="bld" aria-labelledby="bld-h"><div class="bld-h" id="bld-h">${esc(t('bld.h'))}</div>
      ${dims || `<p>${App.md(steps ? 'bld.intro' : 'bld.none')}</p>`}${steps ? `<ul class="bld-l">${steps}</ul>` : ''}
      <p class="bld-a"><a href="${road}">${esc(t('bld.road'))}</a> · <a href="${mat}">${esc(t('bld.mat'))}</a></p></aside>`;
  }
  function lensHtml(spec) {
    const L = spec.lens && spec.lens[State.preset]; if (!L) return '';
    const v = L.vars ? L.vars() : {};
    return `${L.eq ? `<div class="eq">${F.tex(L.eq)}</div>` : ''}<p>${App.md(L.key, v)}</p>${L.dif ? `<p class="dif">${App.md(L.dif)}</p>` : ''}`;
  }
  function flistHtml(spec) {
    return spec.formulas().filter(x => F.get(x.id) && F.get(x.id).presets.indexOf(State.preset) >= 0).map(x => {
      const f = F.get(x.id);
      return `<button type="button" class="fi" data-f="${f.id}" data-in="${esc(JSON.stringify(x.inputs))}"><span style="min-width:0"><span class="t">${esc(I18N.p(f.name))}</span><span class="e">${F.html(f.id, null)}</span></span><span class="r">${Fmt.unit(f.calc(x.inputs), f.out.unit)}</span></button>`;
    }).join('');
  }
  function chapterHtml(spec) {
    // previous and next among the chapters that are written; the cover closes both ends
    const n = spec.n, rd = CH.filter(c => c.ready), at = rd.findIndex(c => c.n === n), prev = at > 0 ? rd[at - 1] : null, next = at >= 0 && at < rd.length - 1 ? rd[at + 1] : null;
    const secs = spec.blocks.filter(b => b.sec);
    const tocItems = secs.map(b => `<li><a href="#${b.sec}">${b.num ? b.num + ' ' : ''}${esc(t(b.h))}</a></li>`).join('') + (spec.blocks.some(b => b.lens) ? `<li><a href="#lens">${esc(t('ui.lens'))}</a></li>` : '') + `<li><a href="#formulas">${esc(t('ui.formulasHere'))}</a></li>`;
    const nW = spec.blocks.filter(b => b.wg || b.dg).length;
    const uses = spec.uses || [];
    const per = App.dataReady ? SO.label('ytd') + ' · ' + SO.label('pytd') : '';
    const pn = (c, dir) => c ? `<a href="${App.chapterHref(c.n)}"><small>${esc(t(dir))}</small><span class="t">${esc(c.label)} · ${esc(t('ch.' + c.n + '.title'))}</span></a>` : `<a href="${App.coverHref()}"><small>${esc(t(dir))}</small><span class="t">${esc(t('ui.contents'))}</span></a>`;
    const me = CH.find(c => c.n === n), lab = me.label;
    return `<main class="page" id="main">
      <aside class="margin"><div class="bignum" aria-hidden="true">${esc(lab)}</div>
        <div class="meta"><span>${me.part === 3 ? t('ui.appendixOf', { n: '<b>' + esc(lab) + '</b>' }) : t('ui.chapterOf', { n: '<b>' + n + '</b>', total: N_CHAPTERS, part: t('ui.part' + me.part) })}</span><span>${t('ui.readMeta', { min: '<b>' + spec.read + '</b>', w: nW })}</span><span>${t('ui.liveData', { preset: '<b>' + esc(t('preset.' + State.preset)) + '</b>' })}${per ? '<br>' + esc(per) : ''}</span></div>
        ${(spec.notes || []).map(k => `<div class="mnote">${App.md(k)}</div>`).join('')}
      </aside>
      <article>
        ${CH_IMG.has(n) ? `<figure class="chimg" aria-hidden="true"><img src="${App.root}assets/images/ch${String(n).padStart(2, '0')}.webp" width="440" height="440" alt="" decoding="async"></figure>` : ''}
        <div class="kicker">${esc(App.chKicker(n))}${me.part < 3 ? ' · ' + esc(t('ui.part' + me.part + '.name')) : ''}</div>
        <h1>${esc(t('ch.' + n + '.title'))}</h1>
        <p class="lead">${App.md('ch' + String(n).padStart(2, '0') + '.lead')}</p>
        <details class="toc-m"><summary>${esc(t('ui.onThisPage'))}</summary><ol>${tocItems}</ol></details>
        ${spec.blocks.map((b, i) => blockHtml(b, spec, i)).join('\n')}
        <nav class="pn" aria-label="${esc(t('ui.chapterNav'))}">${pn(prev, 'ui.prev')}${pn(next, 'ui.next')}</nav>
      </article>
      <nav class="toc" aria-label="${esc(t('ui.onThisPage'))}"><div class="stick"><h4>${esc(t('ui.onThisPage'))}</h4><ol>${tocItems}</ol>
        <h4>${esc(t('ui.asUsed'))}</h4><div class="box">${uses.length ? uses.map(id => `<div class="row"><span>${esc(t('as.' + id))}</span><b>${fmtA(id)}</b></div>`).join('') + `<button type="button" class="ib" data-act="assume">${ICON.gear}${esc(t('ui.change'))}</button>` : esc(t('ui.asNone'))}</div></div></nav>
    </main>`;
  }
  function fmtA(id) {
    const a = State.adef(id), v = State.a(id);
    if (a.unit === 'pct') return Fmt.pct(v, 1); if (a.unit === 'eur') return Fmt.eur(v); if (a.unit === 'h') return Fmt.num(v, v < 10 ? 2 : 0) + ' h'; if (a.unit === 'x') return Fmt.num(v, 2) + '×';
    if (a.unit === 'eurMap' || a.unit === 'lvlList') return Object.keys(v).length + ' ' + t('ui.values'); if (a.unit === 'hList') return Fmt.num(v.reduce((x, y) => x + y, 0), 1) + ' ' + t('ui.unit.hWeek');
    if (a.unit === 'moList') return Fmt.num(v.reduce((x, y) => x + y, 0), 1) + ' ' + t('ui.unit.months'); if (a.unit === 'rpm' || a.unit === 'int') return Fmt.int(v); return Fmt.num(v, 2);
  }
  App.fmtA = fmtA;

  // ------------------------------------------------------------ mount widgets, toc, progress
  const mounted = [];
  function mountWidgets(spec) {
    mounted.splice(0).forEach(m => { try { m && m.destroy && m.destroy(); } catch (e) { } });
    $$('.wslot').forEach(slot => {
      const name = slot.dataset.w, def = W.reg[name], b = spec ? spec.blocks[+slot.dataset.i] : null;
      if (!def) { slot.innerHTML = `<div class="na">${esc(name)}</div>`; return; }
      slot.innerHTML = '';
      try { mounted.push(def.mount(slot, Object.assign({ mode: spec && spec.mode || 'embed' }, b && b.opts || {}))); }
      catch (e) { console.error(e); slot.innerHTML = `<div class="na">${esc(t('ui.widgetError'))}</div>`; }
    });
  }
  function tocSpy() {
    const links = $$('.toc a'); if (!links.length) return;
    const heads = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    const on = () => {
      const y = window.scrollY + 140; let cur = heads[0];
      heads.forEach(h => { if (h.offsetTop <= y) cur = h; });
      links.forEach(a => a.classList.toggle('on', cur && a.getAttribute('href') === '#' + cur.id));
      const max = document.documentElement.scrollHeight - innerHeight;
      const f = max > 0 ? Math.min(1, window.scrollY / max) : 1;
      const bar = $('.progress i'); if (bar) bar.style.width = (f * 100).toFixed(1) + '%';
      if (App.chapter) State.progress.set(App.chapter, f);
    };
    window.removeEventListener('scroll', App._spy); App._spy = () => requestAnimationFrame(on);
    window.addEventListener('scroll', App._spy, { passive: true }); on();
  }

  // ------------------------------------------------------------ render
  function render() {
    const y = window.scrollY;
    document.title = (App.chapter ? t('ch.' + App.chapter + '.title') + ' — ' : '') + t('ui.brand');
    const app = $('#app');
    if (App.page === 'chapter') {
      const spec = App.chapters[App.chapter];
      app.innerHTML = header() + chapterHtml(spec) + `<footer class="foot ch"><span>${esc(t('ui.footData'))}</span><span>${esc(t('ui.footPrivacy'))}</span></footer>`;
      if (App.dataReady) mountWidgets(spec);
      tocSpy();
    } else if (App.page === 'cover') {
      app.innerHTML = header() + App.coverHtml();
      if (App.dataReady) { mountWidgets(null); App.coverAfter && App.coverAfter(); }
    } else if (App.page === 'app') {
      document.title = t('app.name') + ' — ' + t('ui.brand');
      app.innerHTML = header() + App.appHtml();
      if (App.dataReady) { mountWidgets(App.appSpec); App.appAfter && App.appAfter(); }
    } else if (App.page === 'studio') {
      document.title = t('ui.studio') + ' — ' + t('ui.brand');
      app.innerHTML = header() + App.studioHtml();
      if (App.dataReady) { mountWidgets(App.studioSpec); App.studioAfter && App.studioAfter(); }
    }
    $$('link[hreflang]').forEach(l => { const q = new URLSearchParams(location.search); q.set('lang', l.hreflang); l.href = location.pathname + '?' + q.toString(); });
    window.scrollTo(0, y);
    document.documentElement.dataset.ready = App.dataReady ? '1' : '0';
  }
  App.render = render;

  function loadData() {
    App.dataReady = false;
    const chip = $('#loading'); chip.hidden = false; chip.querySelector('span').textContent = t('ui.generatingPreset', { preset: t('preset.' + State.preset) });
    const t0 = performance.now();
    return D.generate({ preset: State.preset }).then(() => {
      App.dataReady = true; App.loadMs = Math.round(performance.now() - t0);
      chip.hidden = true; render();
      window.__ready = true;
    }).catch(e => { console.error(e); chip.querySelector('span').textContent = t('ui.dataError'); });
  }

  // ------------------------------------------------------------ boot
  function boot() {
    State.init();
    document.body.insertAdjacentHTML('beforeend', `<div class="scrim" data-close></div><aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-title" aria-hidden="true"></aside><div class="toast" id="toast" role="status" aria-live="polite"></div><div class="loading" id="loading" role="status" hidden><i></i><span></span></div>`);
    render();
    loadData();
    State.on(ch => {
      if (ch.keys.indexOf('preset') >= 0) {
        if (ch.assumptionsReset) App.toast(t('ui.asReset', { n: ch.assumptionsReset, preset: t('preset.' + State.preset) }));
        render(); loadData(); return;
      }
      SO.clear();
      render();
    });
  }
  App.boot = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
