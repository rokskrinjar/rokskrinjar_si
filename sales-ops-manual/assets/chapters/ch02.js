/* Sales Ops Manual · chapter 2 · Where it sits. Structure only; all text is in i18n (ch02.*). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const roles = () => { const r = {}; D.reps.forEach(x => { if (x.left === null) r[x.role] = (r[x.role] || 0) + 1; }); return r; };
  App.chapters[2] = {
    n: 2, slug: '02-where-it-sits', read: 7, module: 'functions',
    uses: [],
    notes: ['ch02.note1', 'ch02.note2'],
    blocks: [
      { sec: 's1', num: '2.1', h: 'ch02.s1.h' },
      { p: 'ch02.s1.p1' },
      { dg: 'orgChart' },
      { p: 'ch02.s1.p2' },
      { sec: 's2', num: '2.2', h: 'ch02.s2.h' },
      { p: 'ch02.s2.p1' },
      { wg: 'crossroads' },
      { p: 'ch02.s2.p2', say: true },
      { sec: 's3', num: '2.3', h: 'ch02.s3.h' },
      { p: 'ch02.s3.p1' },
      { dg: 'careerSteps' },
      { p: 'ch02.s3.p2', say: true },
      { lens: true },
      { formulas: true, num: '4' },
      { studio: 'ch02.studio', module: 'functions' }
    ],
    lens: {
      distribution: { key: 'lens.ch02.distribution', dif: 'lens.ch02.distribution.dif',
        vars() { const r = roles(), o = SO.interfaces(); return { field: Fmt.int(r.field || 0), inside: Fmt.int(r.inside || 0), kam: Fmt.int(r.kam || 0), br: Fmt.int((D.branches || []).length), chs: D.channels.length, lost: `<b>${Fmt.int(o.log.lost)}</b>`, att: fx('attain', { R: o.log.act, Q: o.log.pl }) }; } },
      saas: { key: 'lens.ch02.saas', dif: 'lens.ch02.saas.dif',
        vars() { const r = roles(), o = SO.interfaces(); return { ae: Fmt.int(r.ae || 0), sdr: Fmt.int(r.sdr || 0), csm: Fmt.int(r.csm || 0), ss: fx('share', { x: o.mkt.k, n: o.mkt.n }, Fmt.pct(o.mkt.n ? o.mkt.k / o.mkt.n : 0, 0)) }; } },
      projects: { key: 'lens.ch02.projects', dif: 'lens.ch02.projects.dif',
        vars() { const r = roles(), id = SO.identity({ per: 'l12', cmp: 'p12' }), f = id.factors; let tot = 0; for (let m = 24; m < 36; m++) tot += D.cube.total[m];
          return { kam: Fmt.int(r.kam || 0), svcN: Fmt.int(r.service || 0), units: Fmt.int(D.base.length), svc: fx('svcRev', { R: f[2].v1 }), share: fx('share', { x: f[2].v1, n: tot }, Fmt.pct(f[2].v1 / tot, 0)) }; } }
    },
    formulas() {
      const o = SO.interfaces(), w = o.lead.worst, f = o.fin, list = [
        { id: 'attain', inputs: { R: w.act, Q: w.pl } },
        { id: 'priceReal', inputs: { R: f.net, Lp: f.list } },
        { id: 'gm', inputs: { R: f.net, COGS: f.net - f.gm } },
        { id: 'bookings', inputs: { V: f.book, n: f.nBook } }
      ];
      if (o.hr && o.hr.ok) list.push({ id: 'growth', inputs: { x1: o.hr.v1, x0: o.hr.v0 } });
      if (o.mkt.n) list.push({ id: 'share', inputs: { x: o.mkt.k, n: o.mkt.n } });
      return list;
    }
  };
})();
