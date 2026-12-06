/* Sales Ops Manual · chapter 14 · The data model: a recipe. Structure only; all text is in i18n (ch14.*), the model in engine/model-defs.js.
   The page also loads the specs of chapters 1–12: the table cards open every formula with its live inputs. */
(function () {
  'use strict';
  const RULES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => 'ch14.rule' + n);
  App.chapters[14] = {
    n: 14, slug: '14-data-model', read: 9, module: 'data',
    uses: ['dqMin', 'dqCorrupt'],
    notes: ['ch14.note1', 'ch14.note2'],
    blocks: [
      { sec: 's1', num: '14.1', h: 'ch14.s1.h' },
      { p: 'ch14.s1.p1' },
      { p: 'ch14.s1.p2' },
      { sec: 's2', num: '14.2', h: 'ch14.s2.h' },
      { p: 'ch14.s2.p1', vars: mapVars, needsData: true },
      { wg: 'dmMap' },
      { sec: 's3', num: '14.3', h: 'ch14.s3.h' },
      { p: 'ch14.s3.p1' },
      { wg: 'dmBus' },
      { sec: 's4', num: '14.4', h: 'ch14.s4.h' },
      { p: 'ch14.s4.p1' },
      { wg: 'dmRecipe' },
      { sec: 's5', num: '14.5', h: 'ch14.s5.h' },
      { p: 'ch14.s5.p1' },
      { ul: RULES },
      { sec: 's6', num: '14.6', h: 'ch14.s6.h' },
      { p: 'ch14.s6.p1', vars: () => ({ min: `<b>${Fmt.pct(State.a('dqMin'), 0)}</b>` }), needsData: true },
      { wg: 'dmTests' },
      { sec: 's7', num: '14.7', h: 'ch14.s7.h' },
      { p: 'ch14.s7.p1' },
      { p: 'ch14.s7.p2' },
      { lens: true },
      { formulas: true, num: '8' },
      { studio: 'ch14.studio', module: 'data' }
    ],
    lens: {
      distribution: { key: 'lens.ch14.distribution', dif: 'lens.ch14.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch14.saas', dif: 'lens.ch14.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch14.projects', dif: 'lens.ch14.projects.dif', vars: lensVars }
    },
    formulas() {
      const live = App.liveInputs(), out = [], ts = App.dmTests();
      if (live.dq) out.push({ id: 'dq', inputs: live.dq.inputs });
      ['lineSeller', 'custOwner'].forEach(k => { const r = ts.find(x => x.id === k); if (r && r.n) out.push({ id: 'share', inputs: { x: r.x, n: r.n } }); });
      const fs = DM.dataFormulas(), core = new Set(DM.tables().filter(x => x.step === 1).map(x => x.id));
      out.push({ id: 'share', inputs: { x: fs.filter(f => DM.open(f, core)).length, n: fs.length } });
      return out;
    }
  };
  function mapVars() {
    const tbs = DM.tables(), k = x => tbs.filter(y => y.kind === x).length;
    return { n: `<b>${tbs.length}</b>`, f: `<b>${k('fact')}</b>`, d: `<b>${k('dim')}</b>`, h: `<b>${k('hist')}</b>`, p: I18N.t('preset.' + State.preset) };
  }
  function lensVars() {
    const tbs = DM.tables(), sub = DM.get('subscription_month');
    return { n: `<b>${tbs.length}</b>`, lines: `<b>${Fmt.int(D.lines.n)}</b>`, cust: `<b>${Fmt.int(D.customers.length)}</b>`,
      rows: State.preset === 'saas' ? `<b>${Fmt.int(sub.n())}</b>` : '', units: D.base ? `<b>${Fmt.int(D.base.length)}</b>` : '' };
  }
})();
