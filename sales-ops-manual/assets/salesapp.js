/* Sales Ops Manual · Sales Ops App: the analytics a company at maturity level 3 works in every day.
   Organised by rhythm and role, not by chapter. One shell, a menu per industry; pages reuse the manual's widgets in mode
   'full' plus app widgets (appKpis, appTrend, appCustomers, appSellers, appMe). Explanations are only a "?" link to the
   chapter. Routing by hash (#overview, #week …). Texts in i18n (app.*). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  // page → blocks; `w` marks a wide block (full row), the rest sit two per row on wide screens; `ch` is the chapter behind "?"
  const PAGES = {
    overview: { grp: 'run', ch: [1, 4, 11], blocks: () => [{ wg: 'appKpis', w: 1 }, { wg: 'appTrend', w: 1 }, { wg: 'todo' }, { wg: 'pvmBridge' }] },
    week: { grp: 'rhythm', ch: [5, 9], blocks: () => [{ wg: 'todo' }, { wg: 'atRisk' }, { wg: 'pipeline', w: 1 }] },
    month: { grp: 'rhythm', ch: [4, 8, 9], blocks: () => [{ wg: 'pvmBridge' }, { wg: 'forecast' }].concat(State.preset === 'distribution' ? [{ wg: 'corridors', w: 1 }] : [{ wg: 'waterfall', w: 1 }]) },
    quarter: { grp: 'rhythm', ch: [6, 7], blocks: () => [{ wg: 'attainment', w: 1 }, { wg: 'territories', w: 1 }, { wg: 'capacity', w: 1 }] },
    year: { grp: 'rhythm', ch: [7, 14], blocks: () => [{ wg: 'planWizard', w: 1 }, { wg: 'planScenarios', w: 1 }] },
    customers: { grp: 'who', ch: [5, 16], blocks: () => [{ wg: 'appCustomers', w: 1 }] },
    sellers: { grp: 'who', ch: [6, 7], blocks: () => [{ wg: 'appSellers', w: 1 }] },
    me: { grp: 'who', ch: [3, 20], blocks: () => [{ wg: 'appMe', w: 1 }] },
    prices: { grp: 'ind', only: ['distribution'], ch: [8], blocks: () => [{ wg: 'waterfall', w: 1 }, { wg: 'corridors', w: 1 }, { wg: 'seesaw', w: 1 }] },
    channels: { grp: 'ind', only: ['distribution'], ch: [10], blocks: () => [{ wg: 'cts', w: 1 }, { wg: 'credit' }, { wg: 'didChart' }] },
    renewals: { grp: 'ind', only: ['saas'], ch: [4, 5], blocks: () => [{ wg: 'atRisk', w: 1 }, { wg: 'cohorts' }, { wg: 'clv' }, { wg: 'pvmBridge', w: 1 }] },
    deals: { grp: 'ind', only: ['projects'], ch: [9], blocks: () => [{ wg: 'pipeline', w: 1 }, { wg: 'forecast' }, { wg: 'backtest' }] },
    data: { grp: 'data', ch: [18, 19], blocks: () => [{ wg: 'pipeRuns', w: 1 }, { wg: 'dqScore', w: 1 }, { wg: 'catalog', w: 1 }] }
  };
  const GROUPS = ['run', 'rhythm', 'who', 'ind', 'data'];
  const pages = () => Object.keys(PAGES).filter(k => !PAGES[k].only || PAGES[k].only.indexOf(State.preset) >= 0);
  function route() { const h = (location.hash || '').replace(/^#/, '').split('?')[0]; return pages().indexOf(h) >= 0 ? h : 'overview'; }
  App.appRoute = route;
  App.appUses = () => ['kappa', 'uRisk', 'delta', 'repCost', 'cTravel', 'dqMin', 'freshMin', 'failRate', 'lateRate'].filter(id => { const a = State.adef(id); return !a.only || a.only.indexOf(State.preset) >= 0; });

  // freshness badge in the header: last night's run
  App.appBadge = () => {
    if (!App.dataReady || !SO.pipeRuns) return '';
    const R = SO.pipeRuns(), last = R.days[R.days.length - 1], dt = new Intl.DateTimeFormat(I18N.locale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(last.date);
    return `<a class="fresh fr-${last.status}" href="#data" title="${esc(t('app.freshT'))}"><i></i>${esc(t('app.asOf', { d: dt }))}<span class="fr-st"> · ${esc(t('dops.run.' + last.status))}</span></a>`;
  };

  App.appHtml = function () {
    const pg = route(), P = PAGES[pg];
    App.appPage = pg;
    const blocks = P.blocks();
    App.appSpec = { mode: 'full', blocks };
    const nav = GROUPS.map(g => { const ks = pages().filter(k => PAGES[k].grp === g); if (!ks.length) return ''; return `<div class="an-g"><div class="an-h">${esc(t('app.grp.' + g))}</div>${ks.map(k => `<a href="#${k}" class="${k === pg ? 'on' : ''}"${k === pg ? ' aria-current="page"' : ''}><span class="ai ai-${k}" aria-hidden="true"></span>${esc(t('app.pg.' + k))}</a>`).join('')}</div>`; }).join('');
    const help = P.ch.map(n => { const c = App.chapterInfo(n); if (!c) return ''; return c.ready ? `<a class="chip" href="${App.chapterHref(n)}">? ${esc(c.label)} · ${esc(t('ch.' + n + '.title'))}</a>` : ''; }).join('');
    const slots = blocks.map((b, i) => `<div class="wslot${b.w ? ' wide' : ''}" data-w="${b.wg}" data-i="${i}"><div class="wg"><div class="wg-b"><div class="skel">${esc(t('ui.generating'))}</div></div></div></div>`).join('');
    return `<main class="app" id="main">
      <nav class="anav" aria-label="${esc(t('app.nav'))}"><div class="stick"><div class="an-co"><b>${esc(t('app.company', { p: t('preset.' + State.preset) }))}</b><small>${App.dataReady ? esc(SO.label('ytd')) : ''}</small></div>${nav}
        <p class="snote">${esc(t('app.note'))}</p></div></nav>
      <section class="amain">
        <div class="ahead"><div><div class="kicker">${esc(t('app.grp.' + P.grp))}</div><h1>${esc(t('app.pg.' + pg))}</h1><p class="lead">${esc(t('app.pg.' + pg + '.lead'))}</p></div>
          <div class="ahelp">${help}</div></div>
        <div class="agrid">${slots}</div>
      </section>
    </main><footer class="foot ch"><span>${esc(t('ui.footData'))}</span><span>${esc(t('ui.footPrivacy'))}</span></footer>`;
  };
  let last = route();
  addEventListener('hashchange', () => { const r = route(); App.render(); if (r !== last) window.scrollTo(0, 0); last = r; });
})();
