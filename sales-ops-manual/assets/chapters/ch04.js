/* Sales Ops Manual · chapter 4 · Revenue, taken apart. Structure only; all text is in i18n (ch04.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const idIn = id => { const f = id.factors; return id.fid === 'revId' ? { N: f[0].v1, f: f[1].v1, L: f[2].v1, v: f[3].v1 } : id.fid === 'arrId' ? { N: f[0].v1, s: f[1].v1, p: f[2].v1 } : { Nw: f[0].v1, A: f[1].v1, Rs: f[2].v1 }; };
  const bridgeId = () => ({ distribution: 'bridge', saas: 'arrBridge', projects: 'dealBridge' })[State.preset];
  App.chapters[4] = {
    n: 4, slug: '04-revenue-algebra', read: 12, module: 'revenue',
    uses: [],
    notes: ['ch04.note1', 'ch04.note2'],
    blocks: [
      { sec: 's1', num: '4.1', h: 'ch04.s1.h' },
      { formula: () => ({ distribution: 'revId', saas: 'arrId', projects: 'projId' })[State.preset], rough: () => 'ch04.s1.rough.' + State.preset, inputs: () => idIn(SO.identity()) },
      { p: 'ch04.s1.p1', byPreset: true },
      { dg: 'box' },
      { p: 'ch04.s1.p2' },
      { wg: 'fourFactors' },
      { formula: 'logDecomp', rough: 'ch04.s1.roughLog', inputs: () => { const m = SO.identity().factors.filter(f => !f.additive); return Object.fromEntries(m.map((f, i) => ['abcd'[i], f.log])); } },
      { p: 'ch04.s1.p3' },
      { sec: 's2', num: '4.2', h: 'ch04.s2.h' },
      { formula: 'bucket', rough: 'ch04.s2.rough', inputs: () => { const b = SO.bucket(); return { N0: b.N0, Nw: b.nw, Rt: b.ret, Lo: b.lost }; } },
      { p: 'ch04.s2.p1', byPreset: true },
      { dg: 'bucket' },
      { p: 'ch04.s2.p2', say: true },
      { sec: 's3', num: '4.3', h: 'ch04.s3.h' },
      { p: 'ch04.s3.p1' },
      { dg: 'revenueTree' },
      { p: 'ch04.s3.p2' },
      { sec: 's4', num: '4.4', h: 'ch04.s4.h' },
      { p: 'ch04.s4.p1', byPreset: true },
      { formula: bridgeId, rough: () => 'ch04.s4.rough.' + State.preset, inputs: () => SO.bridge().bars[0].inputs },
      { wg: 'pvmBridge' },
      { p: 'ch04.s4.p2', say: true },
      { lens: true },
      { formulas: true, num: '6' },
      { studio: 'ch04.studio', module: 'revenue' }
    ],
    lens: {
      distribution: { eq: 'R = N \\cdot f \\cdot \\bar L \\cdot \\bar v', key: 'lens.ch04.distribution', dif: 'lens.ch04.distribution.dif',
        vars() { const id = SO.identity(), b = SO.bucket(); return { R: fx('revId', idIn(id)), f: `<b class="${W.deltaCls(id.factors[1].d)}">${Fmt.delta(id.factors[1].d)}</b>`, v: `<b class="${W.deltaCls(id.factors[3].d)}">${Fmt.delta(id.factors[3].d)}</b>`, ret: Fmt.int(b.ret) }; } },
      saas: { eq: 'ARR = N \\cdot \\bar s \\cdot \\bar p', key: 'lens.ch04.saas', dif: 'lens.ch04.saas.dif',
        vars() { const br = SO.bridge(); return { arr: fx('arrBridge', br.bars[0].inputs, Fmt.eurK(br.R1)), nrr: fx('nrr', br.bars[2].inputs), grr: fx('grr', br.bars[3].inputs), n: Fmt.int(br.nChurn) }; } },
      projects: { eq: 'R = N_{won} \\cdot \\bar A + R_{svc}', key: 'lens.ch04.projects', dif: 'lens.ch04.projects.dif',
        vars() { const id = SO.identity(), f = id.factors, br = SO.bridge(); return { R: fx('projId', idIn(id)), cnt: fx('dealCount', br.bars[1].inputs), size: fx('dealSize', br.bars[2].inputs), svc: `<b class="${W.deltaCls(f[2].d)}">${Fmt.delta(f[2].d)}</b>` }; } }
    },
    formulas() {
      const id = SO.identity(), b = SO.bucket(), br = SO.bridge(), tr = SO.revTree().root;
      const m = id.factors.filter(f => !f.additive);
      const list = [{ id: id.fid, inputs: idIn(id) }];
      id.factors.forEach(f => list.push({ id: f.fid, inputs: f.inputs1 }));
      list.push({ id: 'logDecomp', inputs: Object.fromEntries(m.map((f, i) => ['abcd'[i], f.log])) });
      list.push({ id: 'bucket', inputs: { N0: b.N0, Nw: b.nw, Rt: b.ret, Lo: b.lost } });
      list.push({ id: 'gmRate', inputs: tr.inputs }, { id: 'gmPct', inputs: tr.kids[1].inputs });
      br.bars.forEach(x => { if (!list.some(y => y.id === x.fid)) list.push({ id: x.fid, inputs: x.inputs }); });
      return list;
    }
  };
})();
