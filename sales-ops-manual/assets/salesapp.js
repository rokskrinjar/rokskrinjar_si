/* Sales Ops Manual · Sales Ops App: the analytics a company at maturity level 3 works in every day.
   Organised by rhythm and role, not by chapter. One shell, a menu per industry; pages reuse the manual's widgets in mode
   'full' plus app widgets (appKpis, appTrend, appCustomers, appSellers, appMe). Explanations are only a "?" link to the
   chapter. Routing by hash (#overview, #week …). Texts in i18n (app.*). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  // page → blocks; `w` marks a wide block (full row), the rest sit two per row on wide screens; `ch` is the chapter behind "?"
  const PAGES = {
    overview: { grp: 'run', ch: [1, 4, 11], filters: ['region', 'seg'], sections: () => [{ id: 'year', blocks: [{ wg: 'aoYear', w: 1 }] }, { id: 'find', blocks: [{ wg: 'aoFindings', w: 1 }] }, { id: 'report', blocks: [{ wg: 'aoReport', w: 1 }] }] },
    revenue: { grp: 'run', ch: [4, 8], filters: ['region', 'seg'], tabs: () => ({ bridge: [{ wg: 'pvmBridge', w: 1 }], margin: [{ wg: 'arMargin', w: 1 }], breakdown: [{ wg: 'breakdown', w: 1 }], tree: [{ dg: 'revenueTree', w: 1 }] }) },
    forecast: { grp: 'run', ch: [9], filters: ['region'], sections: () => [{ id: 'land', blocks: [{ wg: 'afLanding', w: 1 }] }, { id: 'acc', blocks: [{ wg: 'modelMonitor' }, { wg: 'backtest' }] }, { id: 'calls', blocks: [{ wg: 'dartboard', w: 1 }] }] },
    week: { grp: 'rhythm', ch: [5, 9, 20], filters: ['region', 'seg'], sections: () => [{ id: 'state', blocks: [{ wg: 'rwWeek', w: 1 }] }, { id: 'todo', blocks: [{ wg: 'todo', w: 1 }] }, { id: 'log', blocks: [{ wg: 'decisionLog', w: 1 }] }] },
    month: { grp: 'rhythm', ch: [4, 8, 20], filters: ['region', 'seg'], sections: () => [{ id: 'state', blocks: [{ wg: 'rwMonth', w: 1 }] }, { id: 'why', blocks: [{ wg: 'pvmBridge', w: 1 }, { wg: 'arMargin', w: 1 }] }, { id: 'report', blocks: [{ wg: 'aoReport', w: 1 }] }, { id: 'log', blocks: [{ wg: 'decisionLog', w: 1 }] }] },
    quarter: { grp: 'rhythm', ch: [6, 7, 21], filters: ['region', 'team'], sections: () => [{ id: 'state', blocks: [{ wg: 'asLeague', w: 1 }] }, { id: 'terr', blocks: [{ wg: 'afBalance', w: 1 }] }, { id: 'cap', blocks: [{ wg: 'afCapacity', w: 1 }] }, { id: 'log', blocks: [{ wg: 'decisionLog', w: 1 }] }] },
    year: { grp: 'rhythm', ch: [7, 21], filters: ['region', 'seg'], tabs: () => ({ bridge: [{ wg: 'yrBridge', w: 1 }], wizard: [{ wg: 'planWizard', w: 1 }], scenarios: [{ wg: 'planScenarios', w: 1 }] }) },
    // Year 1 pages: a chart of the state first, then deeper views; `tabs` (separate views) or `sections` (one page to scroll)
    customers: { grp: 'who', ch: [5, 16], filters: true, tabs: () => Object.assign({ portfolio: [{ wg: 'acPortfolio', w: 1 }, { wg: 'acMoves', w: 1 }], abc: [{ wg: 'acAbc', w: 1 }, { wg: 'acRfm', w: 1 }],
      risk: [{ wg: 'acRisk', w: 1 }], flow: [{ wg: 'acFlow', w: 1 }, { wg: 'acCohorts', w: 1 }], space: [{ wg: 'acSpace', w: 1 }] },
      State.preset === 'saas' ? { renew: [{ wg: 'acRenew', w: 1 }] } : {}, { list: [{ wg: 'appCustomers', w: 1 }] }) },
    sellers: { grp: 'who', ch: [6, 7], filters: ['region', 'team'], sections: () => [{ id: 'league', blocks: [{ wg: 'asLeague', w: 1 }] }, { id: 'why', blocks: [{ wg: 'asVariance', w: 1 }] },
      { id: 'more', blocks: [{ wg: 'asExpected' }, { wg: 'asDiscount' }] }, { id: 'list', blocks: [{ wg: 'appSellers', w: 1 }] }] },
    deals: { grp: 'who', ch: [9], filters: true, tabs: () => ({ funnel: [{ wg: 'adFunnel', w: 1 }], aging: [{ wg: 'adAging', w: 1 }], winloss: [{ wg: 'adWinLoss', w: 1 }], speed: [{ wg: 'adSpeed', w: 1 }], list: [{ wg: 'adList', w: 1 }] }) },
    fieldmap: { grp: 'who', ch: [6], filters: true, tabs: () => ({ map: [{ wg: 'afMap', w: 1 }], balance: [{ wg: 'afBalance', w: 1 }], capacity: [{ wg: 'afCapacity', w: 1 }], visits: [{ wg: 'afVisits', w: 1 }], ramp: [{ wg: 'afRamp', w: 1 }] }) },
    me: { grp: 'who', ch: [3, 22], sections: () => [{ id: 'goal', blocks: [{ wg: 'meGoal', w: 1 }] }, { id: 'day', blocks: [{ wg: 'appMe', w: 1 }] }] },
    prices: { grp: 'mkt', ch: [8], filters: ['region', 'seg'], sections: () => [{ id: 'state', blocks: [{ wg: 'apPrice', w: 1 }] }, { id: 'fall', blocks: [{ wg: 'waterfall', w: 1 }] }, { id: 'corr', blocks: [{ wg: 'corridors', w: 1 }] }, { id: 'who', blocks: [{ wg: 'apLeaks', w: 1 }, { wg: 'asDiscount', w: 1 }] }] },
    channels: { grp: 'mkt', ch: [10], filters: ['region', 'seg'], sections: () => [{ id: 'mix', blocks: [{ wg: 'chMix', w: 1 }] }, { id: 'flow', blocks: [{ wg: 'chFlow', w: 1 }] }, { id: 'econ', blocks: [{ wg: 'cts', w: 1 }] }, { id: 'multi', blocks: [{ wg: 'chMulti' }, { wg: 'didChart' }] }] },
    c360: { grp: 'who', ch: [5, 16], sections: () => [{ id: 'card', blocks: [{ wg: 'c3Card', w: 1 }] }, { id: 'more', blocks: [{ wg: 'c3Buy' }, { wg: 'c3Deals' }] }] },

    data: { grp: 'data', ch: [17, 18, 19], tabs: () => ({ health: [{ wg: 'pipeRuns', w: 1 }, { wg: 'dqScore', w: 1 }], tests: [{ wg: 'dmTests', w: 1 }], catalog: [{ wg: 'catalog', w: 1 }], lineage: [{ wg: 'lineage', w: 1 }] }) }
  };
  const GROUPS = ['run', 'rhythm', 'who', 'mkt', 'data'];
  const pages = () => Object.keys(PAGES).filter(k => !PAGES[k].only || PAGES[k].only.indexOf(State.preset) >= 0);
  // #page or #page/tab
  function route() {
    const h = (location.hash || '').replace(/^#/, '').split('?')[0].split('/'), pg = pages().indexOf(h[0]) >= 0 ? h[0] : 'overview', P = PAGES[pg];
    const tabs = P.tabs ? P.tabs() : null, tab = tabs ? (tabs[h[1]] ? h[1] : Object.keys(tabs)[0]) : null;
    return { pg, tab, tabs };
  }
  App.appRoute = () => route().pg;
  // the filter bar: region, segment and team (manager of the owner), kept per industry in this browser
  function filterBar(P_) {
    const f = AD.f(), opt = (v, l, on) => `<option value="${v}"${on ? ' selected' : ''}>${esc(l)}</option>`;
    const sel = (k, label, list) => `<label class="sel"><span>${esc(label)}</span><select data-af="${k}">${opt(-1, t('app.all'), f[k] < 0)}${list.map(([v, l]) => opt(v, l, f[k] === v)).join('')}</select></label>`;
    const regs = D.regions.map((r, i) => [i, r.name]).sort((a, b) => a[1].localeCompare(b[1])), segs = D.segments.map((s, i) => [i, t('seg.' + State.preset + '.' + s)]), teams = AD.teams().map(x => [x.id, t('app.f.teamOf', { n: x.name })]);
    const on = k => P_.filters === true || P_.filters.indexOf(k) >= 0;
    return `<div class="afbar" role="group" aria-label="${esc(t('app.f.aria'))}">${on('region') ? sel('region', t('app.f.region'), regs) : ''}${on('seg') ? sel('seg', t('app.f.seg'), segs) : ''}${on('team') ? sel('team', t('app.f.team'), teams) : ''}${AD.isF() ? `<button type="button" class="chip btn" data-afclear>${esc(t('app.f.clear'))}</button>` : ''}</div>`;
  }
  document.addEventListener('change', e => { const s = e.target.closest('[data-af]'); if (!s) return; AD.setF({ [s.dataset.af]: +s.value }); App.render(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-afclear]')) { AD.clearF(); App.render(); } const j = e.target.closest('[data-jump]'); if (j) { const el = document.getElementById(j.dataset.jump); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' }); } });
  // the tables of the data model this view reads (chapter 17)
  function tablesLine(pg, tab) {
    if (!window.DM || !DM.APPV) return ''; const ts = DM.APPV[tab ? pg + '/' + tab : pg] || DM.APPV[pg]; if (!ts || !ts.length) return '';
    return `<p class="atbl"><span>${esc(t('app.tables'))}</span>${ts.map(x => `<a class="chip" href="${App.chapterHref(17)}"><code>${esc(x)}</code></a>`).join('')}</p>`;
  }
  // a chart can set a filter (click on a segment or a region)
  App.appSetF = patch => { AD.setF(patch); App.render(); };
  App.appUses = () => ['kappa', 'uRisk', 'delta', 'repCost', 'cTravel', 'dqMin', 'freshMin', 'failRate', 'lateRate'].filter(id => { const a = State.adef(id); return !a.only || a.only.indexOf(State.preset) >= 0; });

  // freshness badge in the header: last night's run
  App.appBadge = () => {
    if (!App.dataReady || !SO.pipeRuns) return '';
    const R = SO.pipeRuns(), last = R.days[R.days.length - 1], dt = new Intl.DateTimeFormat(I18N.locale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(last.date);
    return `<a class="fresh fr-${last.status}" href="#data" title="${esc(t('app.freshT'))}"><i></i>${esc(t('app.asOf', { d: dt }))}<span class="fr-st"> · ${esc(t('dops.run.' + last.status))}</span></a>`;
  };

  App.appHtml = function () {
    const R = route(), pg = R.pg, P = PAGES[pg];
    App.appPage = pg;
    App.appFKeys = P.filters === true ? ['region', 'seg', 'team'] : P.filters || [];
    const secs = P.sections ? P.sections() : null;
    const blocks = R.tabs ? R.tabs[R.tab] : secs ? secs.flatMap(x => x.blocks) : P.blocks();
    App.appSpec = { mode: 'full', blocks };
    const tabBar = R.tabs ? `<div class="tabs atabs" role="tablist" aria-label="${esc(t('app.pg.' + pg))}">${Object.keys(R.tabs).map(k => `<a role="tab" href="#${pg}/${k}" aria-selected="${k === R.tab}">${esc(t('app.tab.' + pg + '.' + k))}</a>`).join('')}</div>` : '';
    const nav = GROUPS.map(g => { const ks = pages().filter(k => PAGES[k].grp === g); if (!ks.length) return ''; return `<div class="an-g"><div class="an-h">${esc(t('app.grp.' + g))}</div>${ks.map(k => `<a href="#${k}" class="${k === pg ? 'on' : ''}"${k === pg ? ' aria-current="page"' : ''}><span class="ai ai-${k}" aria-hidden="true"></span>${esc(t('app.pg.' + k))}</a>`).join('')}</div>`; }).join('');
    const help = P.ch.map(n => { const c = App.chapterInfo(n); if (!c) return ''; return c.ready ? `<a class="chip" href="${App.chapterHref(n)}">? ${esc(c.label)} · ${esc(t('ch.' + n + '.title'))}</a>` : ''; }).join('');
    const slot = (b, i) => `<div class="wslot${b.w ? ' wide' : ''}" data-w="${b.wg || b.dg}" data-i="${i}"><div class="wg"><div class="wg-b"><div class="skel">${esc(t('ui.generating'))}</div></div></div></div>`;
    let at = 0;
    // one page to scroll: a heading per section and a row of jumps at the top
    const slots = secs ? `<div class="ajump">${secs.map(x => `<button type="button" class="chip btn" data-jump="sec-${x.id}">${esc(t('app.sec.' + pg + '.' + x.id))}</button>`).join('')}</div>` + secs.map(x => `<section class="asec" id="sec-${x.id}"><h2>${esc(t('app.sec.' + pg + '.' + x.id))}</h2><div class="agrid">${x.blocks.map(b => slot(b, at++)).join('')}</div></section>`).join('')
      : `<div class="agrid">${blocks.map(slot).join('')}</div>`;
    return `<main class="app" id="main">
      <nav class="anav" aria-label="${esc(t('app.nav'))}"><div class="stick"><div class="an-co"><b>${esc(t('app.company', { p: t('preset.' + State.preset) }))}</b><small>${App.dataReady ? esc(SO.label('ytd')) : ''}</small></div>${nav}
        <p class="snote">${esc(t('app.note'))}</p></div></nav>
      <section class="amain">
        <div class="ahead"><div><div class="kicker">${esc(t('app.grp.' + P.grp))}</div><h1>${esc(t('app.pg.' + pg))}</h1><p class="lead">${esc(t('app.pg.' + pg + '.lead'))}</p></div>
          <div class="ahelp">${help}</div></div>
        ${P.filters && App.dataReady ? filterBar(P) : ''}${tabBar}
        ${slots}${tablesLine(pg, R.tab)}
      </section>
    </main><footer class="foot ch"><span>${esc(t('ui.footData'))}</span><span>${esc(t('ui.footPrivacy'))}</span></footer>`;
  };
  let last = route().pg;
  addEventListener('hashchange', () => { const r = route().pg; App.render(); if (r !== last) window.scrollTo(0, 0); last = r; });
})();
