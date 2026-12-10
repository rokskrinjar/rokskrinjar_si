/* Sales Ops Manual · Studio shell. One page, modules switched by the hash (#home, #functions/raci, #revenue/breakdown).
   Modules reuse the chapter widgets in mode 'full'. Only built modules are listed. The Studio is for trying things ("what if");
   what a company works in every day (this week's list, the annual plan) lives in the Sales Ops App. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const MODS = {
    home: { ch: 1, uses: ['repCost', 'cTravel', 'cChan'], tabs: null, blocks: () => [{ dg: 'raceTrack' }, { wg: 'fourFactors' }] },
    functions: { ch: 3, uses: ['hFn'], tabs: {
      map: () => [{ dg: 'functionMap' }, { dg: 'teamSize' }],
      raci: () => [{ wg: 'raci' }],
      time: () => [{ wg: 'decisionShare' }],
      org: () => [{ dg: 'orgChart' }, { wg: 'crossroads' }, { dg: 'careerSteps' }] } },
    revenue: { ch: 4, uses: [], tabs: {
      factors: () => [{ wg: 'fourFactors' }, { dg: 'box' }],
      bridge: () => [{ wg: 'pvmBridge' }, { dg: 'bucket' }],
      tree: () => [{ dg: 'revenueTree' }],
      breakdown: () => [{ wg: 'breakdown' }] } },
    customers: { ch: 5, get uses() { return State.preset === 'saas' ? ['uRisk', 'delta'] : ['kappa', 'delta']; }, tabs: {
      abc: () => [{ dg: 'pyramid' }, { wg: 'lorenz' }],
      wallet: () => [{ dg: 'glasses' }, { wg: 'wallet' }],
      risk: () => [{ wg: 'atRisk' }],
      rfm: () => [{ wg: 'rfm' }],
      cohorts: () => [{ wg: 'cohorts' }, { wg: 'clv' }] } },
    coverage: { ch: 6, uses: ['h', 'u', 'tau', 'roadFactor', 'repCost', 'cTravel', 'rampTau', 'cvTarget', 'keepShare'], tabs: {
      capacity: () => [{ dg: 'repYear' }, { wg: 'capacity' }],
      hiring: () => [{ wg: 'ramp' }],
      visits: () => [{ dg: 'watering' }, { wg: 'response' }],
      territories: () => [{ wg: 'territories' }] } },
    targets: { ch: 7, uses: ['alpha', 'buffer', 'rampTau', 'A0', 'pi0', 'lambda', 'Ac', 'varPay', 'repCost'], tabs: {
      quotas: () => [{ dg: 'cake' }, { wg: 'quota' }],
      attainment: () => [{ wg: 'attainment' }],
      payout: () => [{ wg: 'payout' }] } },
    pricing: { ch: 8, get uses() { return State.preset === 'distribution' ? ['cDelivery', 'delta', 'elasticity'] : ['hiddenPct', 'elasticity']; }, tabs: {
      waterfall: () => [{ dg: 'leakyPipe' }, { wg: 'waterfall' }],
      leakage: () => [{ wg: 'corridors' }, { dg: 'corridor' }],
      seesaw: () => [{ wg: 'seesaw' }] } },
    forecast: { ch: 9, uses: [], tabs: {
      forecast: () => [{ wg: 'forecast' }, { dg: 'twoEngines' }],
      accuracy: () => [{ wg: 'backtest' }, { dg: 'dartboard' }],
      pipeline: () => [{ wg: 'pipeline' }] } },
    channels: { ch: 10, get uses() { return ['cChan', 'repCost', 'cTravel'].concat(State.preset === 'distribution' ? ['autoReplSetup', 'autoReplFee'] : []); }, tabs: {
      economics: () => [{ dg: 'solarSystem' }, { wg: 'cts' }],
      credit: () => [{ wg: 'credit' }, { wg: 'matched' }],
      programme: () => [{ wg: 'didChart' }, { wg: 'bin' }] } },
    kpis: { ch: 11, get uses() { return ['dqCorrupt', State.preset === 'saas' ? 'uRisk' : 'kappa']; }, tabs: {
      tree: () => [{ dg: 'windscreen' }, { wg: 'kpiLevels' }],
      quality: () => [{ wg: 'dataQuality' }, { dg: 'toolHouse' }],
      rhythm: () => [{ wg: 'rhythm' }] } },
    lab: { ch: 12, get uses() { return ['delta', State.preset === 'saas' ? 'uRisk' : 'kappa']; }, tabs: {
      ideas: () => [{ wg: 'ideaCards' }],
      experiments: () => [{ wg: 'experiment' }, { dg: 'expSchema' }] } },
    formulas: { ch: 23, uses: [], tabs: {
      registry: () => [{ wg: 'registry' }],
      cheat: () => [{ wg: 'cheatSheet' }],
      glossary: () => [{ wg: 'glossary' }] } },
    data: { ch: 17, uses: ['dqMin', 'dqCorrupt', 'dupRate', 'codeMiss', 'loadRate', 'runStart', 'slaHour', 'failRate', 'lateRate', 'freshMin'], tabs: {
      map: () => [{ wg: 'dmMap' }],
      recipe: () => [{ wg: 'dmRecipe' }, { wg: 'dmBus' }],
      sources: () => [{ wg: 'sorMap' }, { wg: 'matchFunnel' }],
      pipeline: () => [{ wg: 'pipeLayers' }, { wg: 'pipeRuns' }, { wg: 'lineage' }],
      tests: () => [{ wg: 'dmTests' }],
      quality: () => [{ wg: 'dqScore' }],
      catalog: () => [{ wg: 'catalog' }],
      roles: () => [{ wg: 'dgRaci' }] } },
    path: { ch: 14, uses: ['matDemo', 'phaseMonths', 'sizeSmall', 'sizeLarge', 'dqMin', 'cvTarget', 'mapeMax', 'attLo', 'attHi', 'leakMax'], tabs: {
      assess: () => [{ wg: 'matQuiz' }, { wg: 'matProfile' }],
      roadmap: () => [{ wg: 'pathGantt' }, { wg: 'pathSteps' }],
      gates: () => [{ wg: 'pathGates' }] } }
  };
  // the annual plan moved to the Sales Ops App (page "Year"); old links go there
  if (/^#plan\b/.test(location.hash)) location.replace(App.appHref('year'));
  function route() {
    const h = (location.hash || '').replace(/^#/, '').split('?')[0].split('/');
    const mod = MODS[h[0]] ? h[0] : 'home';
    const tabs = MODS[mod].tabs, tab = tabs ? (tabs[h[1]] ? h[1] : Object.keys(tabs)[0]) : null;
    return { mod, tab };
  }
  App.studioUses = () => MODS[route().mod].uses;
  App.studioHtml = function () {
    const r = route(), M = MODS[r.mod];
    App.studioMod = r.mod;
    const blocks = M.tabs ? M.tabs[r.tab]() : M.blocks();
    App.studioSpec = { mode: 'full', blocks };
    const nav = App.MODULES.filter(m => m.ready).map(m => `<a href="#${m.k}" class="${m.k === r.mod ? 'on' : ''}"${m.k === r.mod ? ' aria-current="page"' : ''}><span class="t">${esc(t('mod.' + m.k))}</span><small>${esc(t('mod.' + m.k + '.d'))}</small></a>`).join('');
    const tabs = M.tabs ? `<div class="tabs" role="tablist" aria-label="${esc(t('mod.' + r.mod))}">${Object.keys(M.tabs).map(k => `<a role="tab" href="#${r.mod}/${k}" aria-selected="${k === r.tab}">${esc(t('mod.' + r.mod + '.' + k))}</a>`).join('')}</div>` : '';
    const ch = App.chapterInfo(M.ch);
    const slots = blocks.map((b, i) => `<div class="wslot" data-w="${b.wg || b.dg}" data-i="${i}"><div class="wg"><div class="wg-b"><div class="skel">${esc(t('ui.generating'))}</div></div></div></div>`).join('');
    return `<main class="std" id="main">
      <nav class="snav" aria-label="${esc(t('ui.studioNav'))}"><div class="stick"><div class="kicker">${esc(t('ui.studio'))}</div>${nav}
        <p class="snote">${esc(t('ui.studioNote', { preset: t('preset.' + State.preset) }))}</p></div></nav>
      <section class="smain">
        <div class="shead"><div><h1>${esc(t('mod.' + r.mod))}</h1><p class="lead">${esc(t('mod.' + r.mod + '.lead'))}</p></div>
          ${ch && ch.ready ? `<a class="ib" href="${App.chapterHref(M.ch)}">${esc(App.chRead(M.ch))}</a>` : ''}</div>
        ${tabs}
        <div class="sgrid">${slots}</div>
      </section>
    </main><footer class="foot ch"><span>${esc(t('ui.footData'))}</span><span>${esc(t('ui.footPrivacy'))}</span></footer>`;
  };
  let last = null;
  addEventListener('hashchange', () => {
    const r = route(), k = r.mod + '/' + r.tab, t0 = performance.now();
    App.render();
    if (last && last.split('/')[0] !== r.mod) window.scrollTo(0, 0);
    last = k; App.lastSwitchMs = Math.round(performance.now() - t0);
  });
  last = route().mod + '/' + route().tab;
})();
