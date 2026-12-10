/* Sales Ops Manual · state: language, industry preset, tone, theme, filters, assumptions, scenarios.
   Everything that matters is in the URL (?lang=sl&preset=saas&tone=math#ch7) and mirrored in localStorage (som.v1.*). */
(function () {
  'use strict';
  const PRESETS = ['distribution', 'saas', 'projects'];
  const LS = {
    get(k) { try { const v = localStorage.getItem('som.v1.' + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('som.v1.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem('som.v1.' + k); } catch (e) { } }
  };

  // ---------- assumptions: everything the data does not contain ----------
  // def: {id, group(chapter), unit, d:{distribution,saas,projects}, src: i18n key, min, max, step}
  const A_DEFS = [
    { id: 'h', ch: 6, unit: 'h', d: { distribution: 1700, saas: 1720, projects: 1700 }, src: 'src.m61', min: 1200, max: 2100, step: 10 },
    { id: 'u', ch: 6, unit: 'pct', d: { distribution: .45, saas: .55, projects: .40 }, src: 'src.m61range', min: .2, max: .8, step: .01 },
    { id: 'tau', ch: 6, unit: 'h', d: { distribution: .75, saas: .75, projects: 2 }, src: 'src.m61', min: .25, max: 6, step: .05 },
    { id: 'roadFactor', ch: 6, unit: 'x', d: { distribution: 1.3, saas: 1.3, projects: 1.3 }, src: 'src.m63', min: 1, max: 2, step: .05 },
    { id: 'repCost', ch: 1, unit: 'eur', d: { distribution: 62000, saas: 88000, projects: 96000 }, src: 'src.demo', min: 30000, max: 200000, step: 1000 },
    { id: 'cTravel', ch: 1, unit: 'eur', d: { distribution: 22, saas: 0, projects: 140 }, src: 'src.demo', min: 0, max: 500, step: 1 },
    { id: 'cChan', ch: 10, unit: 'eurMap', d: { distribution: { field: 8, phone: 12, branch: 9, eshop: 2.5, app: 2, edi: 3, autoRepl: 1.2 }, saas: { salesLed: 25, selfServe: 2, partner: 12 }, projects: { direct: 120, partner: 60, portal: 15 } }, src: 'src.demo' },
    { id: 'hFn', ch: 3, unit: 'hList', d: { distribution: [3, 3, 9, 4, 4, 11, 3, 3], saas: [4, 3, 10, 8, 2, 8, 3, 2], projects: [3, 2, 8, 8, 6, 7, 4, 2] }, src: 'src.week' },
    { id: 'uRisk', ch: 5, unit: 'pct', only: ['saas'], d: { distribution: .6, saas: .6, projects: .6 }, src: 'src.uRisk', min: .2, max: .9, step: .05 },
    { id: 'bResp', ch: 6, unit: 'dec', only: ['saas', 'projects'], d: { distribution: .2, saas: .25, projects: .12 }, src: 'src.bResp', min: .02, max: .8, step: .01 },
    { id: 'kappa', ch: 5, unit: 'x', d: { distribution: 2.5, saas: 2.5, projects: 2 }, src: 'src.m53', min: 1.2, max: 5, step: .1 },
    { id: 'dropMin', ch: 5, unit: 'pct', d: { distribution: .25, saas: .2, projects: .3 }, src: 'src.dropMin', min: .05, max: .9, step: .05 },
    { id: 'spaceMin', ch: 5, unit: 'pct', d: { distribution: .5, saas: .4, projects: .5 }, src: 'src.spaceMin', min: .1, max: 1, step: .05 },
    { id: 'delta', ch: 1, unit: 'pct', d: { distribution: .08, saas: .10, projects: .08 }, src: 'src.m54', min: 0, max: .25, step: .005 },
    { id: 'alpha', ch: 7, unit: 'pct', d: { distribution: .65, saas: .6, projects: .7 }, src: 'src.m71', min: 0, max: 1, step: .05 },
    { id: 'buffer', ch: 7, unit: 'x', d: { distribution: 1.03, saas: 1.03, projects: 1.05 }, src: 'src.m71', min: 1, max: 1.15, step: .005 },
    { id: 'rampTau', ch: 6, unit: 'months', d: { distribution: 5.5, saas: 4, projects: 8 }, src: 'src.m61', min: 1, max: 18, step: .5 },
    { id: 'A0', ch: 7, unit: 'pct', d: { distribution: .5, saas: .5, projects: .6 }, src: 'src.m73', min: 0, max: .95, step: .05 },
    { id: 'pi0', ch: 7, unit: 'pct', d: { distribution: .2, saas: 0, projects: .2 }, src: 'src.m73', min: 0, max: .8, step: .05 },
    { id: 'lambda', ch: 7, unit: 'x', d: { distribution: 2, saas: 2, projects: 1.5 }, src: 'src.m73', min: 1, max: 4, step: .1 },
    { id: 'Ac', ch: 7, unit: 'pct', d: { distribution: 1.2, saas: 1.5, projects: 1.2 }, src: 'src.m73', min: 1, max: 2, step: .05 },
    { id: 'varPay', ch: 7, unit: 'eur', d: { distribution: 12000, saas: 30000, projects: 20000 }, src: 'src.demo', min: 0, max: 100000, step: 500 },
    { id: 'cDelivery', ch: 8, unit: 'eur', only: ['distribution'], d: { distribution: 9, saas: 0, projects: 0 }, src: 'src.demo', min: 0, max: 60, step: .5 },
    { id: 'hiddenPct', ch: 8, unit: 'pct', only: ['saas', 'projects'], d: { distribution: 0, saas: .02, projects: .04 }, src: 'src.hidden', min: 0, max: .2, step: .005 },
    { id: 'elasticity', ch: 8, unit: 'dec', d: { distribution: -.6, saas: -.4, projects: -.3 }, src: 'src.demo', min: -3, max: 0, step: .05 },
    { id: 'z', ch: 10, unit: 'dec', only: ['distribution', 'projects'], d: { distribution: 1.65, saas: 1.65, projects: 1.65 }, src: 'src.m102', min: 0, max: 3, step: .05 },
    { id: 'leadDays', ch: 10, unit: 'days', only: ['distribution', 'projects'], d: { distribution: 2, saas: 0, projects: 10 }, src: 'src.demo', min: 0, max: 60, step: 1 },
    { id: 'autoReplSetup', ch: 10, unit: 'eur', only: ['distribution'], d: { distribution: 2400, saas: 0, projects: 0 }, src: 'src.demo', min: 0, max: 20000, step: 100 },
    { id: 'autoReplFee', ch: 10, unit: 'eur', only: ['distribution'], d: { distribution: 45, saas: 0, projects: 0 }, src: 'src.demo', min: 0, max: 500, step: 5 },
    { id: 'reorderK', ch: 10, unit: 'eur', only: ['distribution', 'projects'], d: { distribution: 18, saas: 0, projects: 120 }, src: 'src.demo', min: 0, max: 1000, step: 1 },
    { id: 'holdPct', ch: 10, unit: 'pct', only: ['distribution', 'projects'], d: { distribution: .22, saas: 0, projects: .18 }, src: 'src.m102', min: .02, max: .6, step: .01 },
    { id: 'dqMin', ch: 17, unit: 'pct', d: { distribution: .95, saas: .95, projects: .95 }, src: 'src.m14', min: .5, max: 1, step: .01 },
    { id: 'dqCorrupt', ch: 11, unit: 'pct', d: { distribution: .06, saas: .04, projects: .08 }, src: 'src.demo', min: 0, max: .5, step: .01 },
    { id: 'cvTarget', ch: 6, unit: 'pct', d: { distribution: .15, saas: .15, projects: .2 }, src: 'src.m63', min: .05, max: .5, step: .01 },
    { id: 'keepShare', ch: 6, unit: 'pct', d: { distribution: .8, saas: .8, projects: .85 }, src: 'src.m63', min: .5, max: 1, step: .01 },
    // Part II · maturity (ch 13) and roadmap (ch 14). Demo profile order: D1 strategy, D2 targets, D3 analytics, D4 forecast, D5 pricing,
    // D6a sources, D6b pipelines, D6c governance, D6d tools, D7 process, D8 enablement
    { id: 'matDemo', ch: 13, unit: 'lvlList', d: { distribution: [3, 2, 2, 3, 2, 2, 2, 3, 2, 2, 2], saas: [2, 3, 3, 3, 2, 3, 3, 3, 3, 3, 2], projects: [2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 1] }, src: 'src.matDemo' },
    { id: 'mapeMax', ch: 13, unit: 'pct', d: { distribution: .08, saas: .08, projects: .10 }, src: 'src.mapeMax', min: .01, max: .5, step: .005 },
    { id: 'attLo', ch: 13, unit: 'pct', d: { distribution: .6, saas: .6, projects: .6 }, src: 'src.att', min: .2, max: 1, step: .05 },
    { id: 'attHi', ch: 13, unit: 'pct', d: { distribution: .7, saas: .7, projects: .7 }, src: 'src.att', min: .2, max: 1, step: .05 },
    { id: 'leakMax', ch: 13, unit: 'pct', d: { distribution: .01, saas: .01, projects: .01 }, src: 'src.leakMax', min: 0, max: .1, step: .001 },
    { id: 'phaseMonths', ch: 14, unit: 'moList', d: { distribution: [1.5, 3, 5, 6, 9, 6], saas: [1.5, 3, 5, 6, 9, 6], projects: [1.5, 3, 5, 6, 9, 6] }, src: 'src.phaseMonths' },
    { id: 'sizeSmall', ch: 14, unit: 'x', d: { distribution: .6, saas: .6, projects: .6 }, src: 'src.size', min: .2, max: 1, step: .05 },
    { id: 'sizeLarge', ch: 14, unit: 'x', d: { distribution: 1.5, saas: 1.5, projects: 1.5 }, src: 'src.size', min: 1, max: 3, step: .05 },
    // Part II · data (ch 16 sources, ch 18 pipelines)
    { id: 'dupRate', ch: 16, unit: 'pct', d: { distribution: .05, saas: .03, projects: .06 }, src: 'src.dupRate', min: 0, max: .3, step: .005 },
    { id: 'codeMiss', ch: 16, unit: 'pct', d: { distribution: .04, saas: .02, projects: .06 }, src: 'src.codeMiss', min: 0, max: .3, step: .005 },
    { id: 'loadRate', ch: 18, unit: 'rpm', d: { distribution: 5000, saas: 5000, projects: 5000 }, src: 'src.loadRate', min: 100, max: 100000, step: 100 },
    { id: 'runStart', ch: 18, unit: 'h', d: { distribution: 1, saas: 1, projects: 1 }, src: 'src.runTimes', min: 0, max: 6, step: .5 },
    { id: 'slaHour', ch: 18, unit: 'h', d: { distribution: 7, saas: 7, projects: 7 }, src: 'src.runTimes', min: 2, max: 12, step: .5 },
    { id: 'failRate', ch: 18, unit: 'pct', d: { distribution: .03, saas: .03, projects: .03 }, src: 'src.failRate', min: 0, max: .5, step: .005 },
    { id: 'lateRate', ch: 18, unit: 'pct', d: { distribution: .05, saas: .05, projects: .05 }, src: 'src.failRate', min: 0, max: .5, step: .005 },
    { id: 'freshMin', ch: 18, unit: 'pct', d: { distribution: .95, saas: .95, projects: .95 }, src: 'src.freshMin', min: .5, max: 1, step: .01 },
    // Part II · the report inventory (ch 15 first 90 days, ch 20 from reports to decisions)
    { id: 'rptN', ch: 15, unit: 'int', d: { distribution: 64, saas: 48, projects: 56 }, src: 'src.rptN', min: 10, max: 300, step: 1 },
    { id: 'rptManual', ch: 15, unit: 'pct', d: { distribution: .45, saas: .3, projects: .5 }, src: 'src.rptManual', min: 0, max: 1, step: .05 },
    { id: 'rptHours', ch: 15, unit: 'h', d: { distribution: 3, saas: 3, projects: 4 }, src: 'src.rptHours', min: .5, max: 20, step: .5 },
    { id: 'aucMin', ch: 22, unit: 'dec', d: { distribution: .7, saas: .7, projects: .7 }, src: 'src.aucMin', min: .5, max: 1, step: .01 },
    { id: 'liftMin', ch: 22, unit: 'x', d: { distribution: 1.5, saas: 1.5, projects: 1.5 }, src: 'src.liftMin', min: 1, max: 5, step: .1 },
    { id: 'planPrice', ch: 21, unit: 'pct', d: { distribution: .02, saas: .03, projects: .02 }, src: 'src.planPrice', min: -.1, max: .2, step: .005 },
    { id: 'gapWin', ch: 21, unit: 'pct', d: { distribution: .03, saas: .04, projects: .02 }, src: 'src.gapWin', min: 0, max: .5, step: .005 },
    { id: 'rptZipf', ch: 20, unit: 'x', d: { distribution: 2, saas: 2, projects: 2 }, src: 'src.rptZipf', min: 1, max: 3, step: .1 }
  ];

  const S = window.State = {
    PRESETS, LS,
    lang: 'en', preset: 'distribution', tone: 'plain', theme: 'light',
    filters: { region: null, seg: null, size: null, team: null }, period: 'ytd', cmp: 'pytd',
    assume: {}, _subs: [],
    on(fn) { this._subs.push(fn); return () => { this._subs = this._subs.filter(f => f !== fn); }; },
    emit(ch) { this._subs.forEach(f => { try { f(ch, this); } catch (e) { console.error(e); } }); },
    init() {
      const q = new URLSearchParams(location.search);
      const pick = (k, allowed, def) => { const v = q.get(k) || LS.get(k); return allowed.indexOf(v) >= 0 ? v : def; };
      const navLang = (navigator.language || '').toLowerCase().startsWith('sl') ? 'sl' : 'en';
      this.lang = pick('lang', ['en', 'sl'], navLang);
      this.preset = pick('preset', PRESETS, 'distribution');
      this.tone = pick('tone', ['plain', 'math'], 'plain');
      const prefersDark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
      this.theme = pick('theme', ['light', 'dark'], prefersDark ? 'dark' : 'light');
      const st = LS.get('assume');
      this.assume = st && st.preset === this.preset ? (st.values || {}) : {};
      this.apply();
      return this;
    },
    apply() {
      I18N.lang = this.lang; I18N.tone = this.tone;
      document.documentElement.lang = this.lang;
      document.documentElement.dataset.theme = this.theme;
      document.documentElement.dataset.tone = this.tone;
      document.documentElement.dataset.preset = this.preset;
      const q = new URLSearchParams(location.search);
      q.set('lang', this.lang); q.set('preset', this.preset); q.set('tone', this.tone);
      if (q.get('theme') || this.theme === 'dark') q.set('theme', this.theme);
      history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash);
      ['lang', 'preset', 'tone', 'theme'].forEach(k => LS.set(k, this[k]));
    },
    set(patch) {
      const changed = [];
      let changedAssume = null;
      for (const k in patch) if (this[k] !== patch[k]) { changed.push(k); }
      if (!changed.length) return;
      if (changed.indexOf('preset') >= 0) {
        const n = Object.keys(this.assume).length;
        if (n) changedAssume = n;
        this.assume = {};
        LS.set('assume', { preset: patch.preset, values: {} });
      }
      Object.assign(this, patch);
      this.apply();
      this.emit({ keys: changed, assumptionsReset: changedAssume });
    },
    // ---------- assumptions ----------
    A_DEFS,
    adef(id) { return A_DEFS.find(a => a.id === id); },
    a(id, key) {
      const d = this.adef(id); if (!d) throw new Error('unknown assumption ' + id);
      const v = this.assume[id] !== undefined ? this.assume[id] : d.d[this.preset];
      return key && v && typeof v === 'object' ? v[key] : v;
    },
    aDefault(id) { return this.adef(id).d[this.preset]; },
    isChanged(id) { return this.assume[id] !== undefined && JSON.stringify(this.assume[id]) !== JSON.stringify(this.aDefault(id)); },
    setA(id, v) {
      if (JSON.stringify(v) === JSON.stringify(this.aDefault(id))) delete this.assume[id]; else this.assume[id] = v;
      LS.set('assume', { preset: this.preset, values: this.assume });
      this.emit({ keys: ['assume'], id });
    },
    resetA(id) { if (id) delete this.assume[id]; else this.assume = {}; LS.set('assume', { preset: this.preset, values: this.assume }); this.emit({ keys: ['assume'], id }); },
    changedA() { return Object.keys(this.assume).filter(id => this.isChanged(id)); },
    // ---------- scenarios (Studio) ----------
    scenarios: {
      list() { return LS.get('scenarios') || []; },
      save(name, payload) { const l = this.list().filter(s => s.name !== name); l.push({ name, preset: S.preset, at: Date.now(), assume: Object.assign({}, S.assume), decisions: payload || {} }); LS.set('scenarios', l); return l; },
      remove(name) { LS.set('scenarios', this.list().filter(s => s.name !== name)); },
      load(name) { const s = this.list().find(x => x.name === name); if (!s) return null; if (s.preset !== S.preset) S.set({ preset: s.preset }); S.assume = Object.assign({}, s.assume); LS.set('assume', { preset: S.preset, values: S.assume }); S.emit({ keys: ['assume', 'scenario'] }); return s; },
      exportJSON() { return JSON.stringify({ app: 'salesops-manual', v: 1, scenarios: this.list() }, null, 2); },
      importJSON(txt) { const o = JSON.parse(txt); if (!o || o.app !== 'salesops-manual' || !Array.isArray(o.scenarios)) throw new Error('not a scenario file'); const l = this.list(); o.scenarios.forEach(s => { const i = l.findIndex(x => x.name === s.name); if (i >= 0) l[i] = s; else l.push(s); }); LS.set('scenarios', l); return l.length; }
    },
    // reading progress per chapter (0..1)
    progress: {
      get(ch) { return (LS.get('read') || {})[ch] || 0; },
      set(ch, v) { const r = LS.get('read') || {}; if (v > (r[ch] || 0)) { r[ch] = Math.min(1, +v.toFixed(2)); LS.set('read', r); } }
    }
  };
})();
