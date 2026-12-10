/* Sales Ops Manual · chapter 21 · Levers in the right order (Part II). Structure only; all text is in i18n (ch21.*, b.*),
   the readiness of the levers and the shadow run in engine/build.js, the annual plan in SO.planSummary (App, page "Year"). */
(function () {
  'use strict';
  const fx = (id, inputs, text) => F.num(id, inputs, text);
  const firstOpen = () => SO.levers().find(l => !l.ready);
  const cvs = () => { const S = SO.shadowTerr(); return { c0: fx('cvOmega', { sd: S.e0.cvO * S.mu0, mu: S.mu0 }, Fmt.pct(S.e0.cvO, 1)), c1: fx('cvOmega', { sd: S.e1.cvO * S.mu1, mu: S.mu1 }, Fmt.pct(S.e1.cvO, 1)), d: fx('disrupt', { k: S.e1.moved, n: S.e1.total }, Fmt.pct(S.e1.D, 1)) }; };
  const lensVars = () => { const f = firstOpen(), LV = SO.levers(); return Object.assign({ l: f ? `<b>${I18N.t('b.lev.' + f.k)}</b>` : '–', r: `<b>${LV.filter(x => x.ready).length}</b>`, n: LV.length }, cvs()); };
  App.chapters[21] = {
    n: 21, slug: '21-levers-in-order', read: 9, module: 'targets',
    uses: ['dqMin', 'cvTarget', 'attLo', 'attHi', 'leakMax', 'freshMin', 'mapeMax', 'keepShare', 'tau', 'alpha', 'buffer'],
    notes: ['ch21.note1', 'ch21.note2'],
    blocks: [
      { sec: 's1', num: '21.1', h: 'ch21.s1.h' },
      { p: 'ch21.s1.p1' },
      { wg: 'leverOrder' },
      { p: 'ch21.s1.p2', say: true, needsData: true, vars: () => { const f = firstOpen(); return { l: f ? `<b>${I18N.t('b.lev.' + f.k)}</b>` : '–' }; } },
      { sec: 's2', num: '21.2', h: 'ch21.s2.h' },
      { p: 'ch21.s2.p1' },
      { ul: ['ch21.st1', 'ch21.st2', 'ch21.st3', 'ch21.st4', 'ch21.st5'] },
      { sec: 's3', num: '21.3', h: 'ch21.s3.h' },
      { p: 'ch21.s3.p1' },
      { formula: 'disrupt', rough: 'ch21.s3.rough', inputs: () => { const S = SO.shadowTerr(); return { k: S.e1.moved, n: S.e1.total }; } },
      { wg: 'shadowTerr' },
      { p: 'ch21.s3.p2' },
      { sec: 's4', num: '21.4', h: 'ch21.s4.h' },
      { p: 'ch21.s4.p1' },
      { ul: ['ch21.cm1', 'ch21.cm2', 'ch21.cm3', 'ch21.cm4'] },
      { sec: 's5', num: '21.5', h: 'ch21.s5.h' },
      { p: 'ch21.s5.p1' },
      { wg: 'planBrief' },
      { p: 'ch21.s5.p2' },
      { sec: 's6', num: '21.6', h: 'ch21.s6.h' },
      { ul: ['ch21.mis1', 'ch21.mis2', 'ch21.mis3', 'ch21.mis4'] },
      { lens: true },
      { formulas: true, num: '7' },
      { app: 'ch21.app', page: 'year' }
    ],
    lens: {
      distribution: { key: 'lens.ch21.distribution', dif: 'lens.ch21.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch21.saas', dif: 'lens.ch21.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch21.projects', dif: 'lens.ch21.projects.dif', vars: lensVars }
    },
    formulas() {
      const S = SO.shadowTerr(), P = SO.planSummary(), E = SO.evidence(), by = k => E.find(x => x.k === k);
      return [{ id: 'cvOmega', inputs: { sd: S.e1.cvO * S.mu1, mu: S.mu1 } }, { id: 'disrupt', inputs: { k: S.e1.moved, n: S.e1.total } }, { id: 'planRev', inputs: { R0: P.R0, g: P.g } },
        { id: 'cos', inputs: { base: P.payroll, pay: P.payYear, trav: P.travel, R: P.R } }].concat(['dq', 'match', 'att', 'leak'].map(k => ({ id: by(k).fid, inputs: by(k).inputs })));
    }
  };
})();
