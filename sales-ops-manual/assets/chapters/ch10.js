/* Sales Ops Manual · chapter 10 · Omnichannel. Structure only; all text is in i18n (ch10.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  App.chapters[10] = {
    n: 10, slug: '10-omnichannel', read: 12, module: 'channels',
    get uses() { return ['cChan', 'repCost', 'cTravel'].concat(State.preset === 'distribution' ? ['autoReplSetup', 'autoReplFee'] : []).concat(State.preset === 'saas' ? [] : ['reorderK', 'holdPct', 'leadDays', 'z']); },
    notes: ['ch10.note1', 'ch10.note2'],
    blocks: [
      { sec: 's1', num: '10.1', h: 'ch10.s1.h' },
      { p: 'ch10.s1.p1', byPreset: true },
      { dg: 'solarSystem' },
      { p: 'ch10.s1.p2', say: true },
      { sec: 's2', num: '10.2', h: 'ch10.s2.h' },
      { formula: 'contrib', rough: 'ch10.s2.rough', inputs: () => { const c = SO.cts(), r = c.rows[0]; return { GM: r.gm, CTS: r.cts }; } },
      { p: 'ch10.s2.p1' },
      { wg: 'cts' },
      { p: 'ch10.s2.p2' },
      { wg: 'credit' },
      { p: 'ch10.s2.p3' },
      { wg: 'matched' },
      { p: 'ch10.s2.p4', say: true },
      { sec: 's3', num: '10.3', h: 'ch10.s3.h' },
      { p: 'ch10.s3.p1', byPreset: true },
      { wg: 'didChart' },
      { formula: 'rop', rough: 'ch10.s3.rough', only: ['distribution', 'projects'], inputs: () => ({ d: 6, L: State.a('leadDays'), z: State.a('z'), sd: 3 }) },
      { wg: 'bin' },
      { p: 'ch10.s3.p2', byPreset: true },
      { lens: true },
      { formulas: true, num: '4' },
      { studio: 'ch10.studio', module: 'channels' }
    ],
    lens: {
      distribution: { key: 'lens.ch10.distribution', dif: 'lens.ch10.distribution.dif',
        vars() { const ch = SO.channels(), f = ch.list.find(x => x.k === 'field'), dig = ch.list.filter(x => ['eshop', 'app', 'edi', 'autoRepl'].indexOf(x.k) >= 0).reduce((a, x) => a + x.oShare, 0), d = SO.did(); return { f: `<b>${Fmt.pct(f.oShare, 0)}</b>`, dig: `<b>${Fmt.pct(dig, 0)}</b>`, e: fx('did', { tau: d.tauLog, n: d.n }, Fmt.delta(d.effect)) }; } },
      saas: { key: 'lens.ch10.saas', dif: 'lens.ch10.saas.dif',
        vars() { const ch = SO.channels(), ss = ch.list.find(x => x.k === 'selfServe'), d = SO.did(); return { ss: `<b>${Fmt.pct(ss.rShare, 0)}</b>`, e: fx('did', { tau: d.tauLog, n: d.n }, Fmt.delta(d.effect)) }; } },
      projects: { key: 'lens.ch10.projects', dif: 'lens.ch10.projects.dif',
        vars() { const ch = SO.channels(), po = ch.list.find(x => x.k === 'portal'), pa = ch.list.find(x => x.k === 'partner'), d = SO.did(); return { po: `<b>${Fmt.pct(po.oShare, 0)}</b>`, pa: `<b>${Fmt.pct(pa.rShare, 0)}</b>`, e: d.applicable ? fx('did', { tau: d.tauLog, n: d.n }, Fmt.delta(d.effect)) : '–' }; } }
    },
    formulas() {
      const c = SO.cts(), r = c.rows.slice().sort((a, b) => b.cts - a.cts)[0], mc = SO.multichannel(), d = SO.did(), list = [
        { id: 'cts', inputs: { ch: r.chan, vi: r.visit } }, { id: 'contrib', inputs: { GM: r.gm, CTS: r.cts } },
        { id: 'multiUplift', inputs: { Rk: mc.raw[3], R1: 1 } }
      ];
      if (d.applicable) list.push({ id: 'did', inputs: { tau: d.tauLog, n: d.n } });
      if (State.preset !== 'saas') list.push({ id: 'rop', inputs: { d: 6, L: State.a('leadDays'), z: State.a('z'), sd: 3 } }, { id: 'eoq', inputs: { Dy: 2000, K: State.a('reorderK'), H: .5 } });
      if (State.preset === 'distribution') { const ds = SO.didSeries(); let gm = 0, rv = 0; for (let m = 24; m <= 35; m++) { gm += D.cube.totalGM[m]; rv += D.cube.total[m]; } list.push({ id: 'autoReplPayback', inputs: { set: State.a('autoReplSetup'), gm: ds.preMonthly * ds.effect * gm / rv, fee: State.a('autoReplFee') } }); }
      return list;
    }
  };
})();
