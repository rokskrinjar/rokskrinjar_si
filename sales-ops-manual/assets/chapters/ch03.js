/* Sales Ops Manual · chapter 3 · The functions. Structure only; all text is in i18n (ch03.*). */
(function () {
  'use strict';
  App.chapters[3] = {
    n: 3, slug: '03-functions', read: 8, module: 'functions',
    uses: ['hFn'],
    notes: ['ch03.note1', 'ch03.note2'],
    blocks: [
      { sec: 's1', num: '3.1', h: 'ch03.s1.h' },
      { p: 'ch03.s1.p1' },
      { dg: 'functionMap' },
      { p: 'ch03.s1.p2' },
      { sec: 's2', num: '3.2', h: 'ch03.s2.h' },
      { p: 'ch03.s2.p1' },
      { dg: 'teamSize' },
      { p: 'ch03.s2.p2', say: true },
      { sec: 's3', num: '3.3', h: 'ch03.s3.h' },
      { formula: 'sdec', rough: 'ch03.s3.rough', inputs: () => { const h = State.a('hFn'); return { hd: h[0] + h[1] + h[2] + h[3], ht: h.reduce((a, b) => a + b, 0) }; } },
      { p: 'ch03.s3.p1' },
      { wg: 'decisionShare' },
      { p: 'ch03.s3.p2' },
      { lens: true },
      { formulas: true, num: '4' },
      { studio: 'ch03.studio', module: 'functions/raci' }
    ],
    lens: {
      distribution: { key: 'lens.ch03.distribution', dif: 'lens.ch03.distribution.dif',
        vars() { const K = SO.fnKpis(); return { lines: Fmt.int(D.monthStart[36] - D.monthStart[24]), real: App.fnKpiHtml(K[4]), att: App.fnKpiHtml(K[5]) }; } },
      saas: { key: 'lens.ch03.saas', dif: 'lens.ch03.saas.dif',
        vars() { const K = SO.fnKpis(); return { opps: Fmt.int(D.opps.length), mape: App.fnKpiHtml(K[3]), cyc: App.fnKpiHtml(K[6]) }; } },
      projects: { key: 'lens.ch03.projects', dif: 'lens.ch03.projects.dif',
        vars() { const K = SO.fnKpis(); const tenders = D.opps.filter(o => o.type === 'tender').length; return { tenders: Fmt.int(tenders), real: App.fnKpiHtml(K[4]), cyc: App.fnKpiHtml(K[6]) }; } }
    },
    formulas() {
      const h = State.a('hFn'), list = [{ id: 'sdec', inputs: { hd: h[0] + h[1] + h[2] + h[3], ht: h.reduce((a, b) => a + b, 0) } }];
      SO.fnKpis().forEach(k => { if (!k.na && !list.some(x => x.id === k.fid)) list.push({ id: k.fid, inputs: k.inputs }); });
      return list;
    }
  };
})();
