/* Sales Ops Manual · appendix A · Cheat sheet. Structure only; all text is in i18n (ch23.*); shown as "A", internal number 23.
   The page also loads the specs of chapters 1–12: the register reads their live formula inputs. */
(function () {
  'use strict';
  const CS = ['revId', 'arrId', 'projId', 'gini', 'sow', 'clv', 'nreps', 'quota', 'breakEven', 'leak', 'fcst', 'mape', 'tau'];
  App.chapters[23] = {
    n: 23, slug: 'appendix-a-cheat-sheet', read: 6, module: 'formulas',
    uses: ['matDemo', 'phaseMonths'],
    notes: ['ch23.note1', 'ch23.note2'],
    blocks: [
      { sec: 's1', num: 'A.1', h: 'ch23.s1.h' },
      { p: 'ch23.s1.p1' },
      { wg: 'cheatSheet' },
      { sec: 'sm', num: 'A.2', h: 'ch23.sm.h' },
      { p: 'ch23.sm.p1' },
      { wg: 'matCheck' },
      { sec: 'sr', num: 'A.3', h: 'ch23.sr.h' },
      { p: 'ch23.sr.p1' },
      { wg: 'pathOnePage' },
      { sec: 's2', num: 'A.4', h: 'ch23.s2.h' },
      { p: 'ch23.s2.p1' },
      { wg: 'registry' },
      { sec: 's3', num: 'A.5', h: 'ch23.s3.h' },
      { p: 'ch23.s3.p1' },
      { wg: 'glossary' },
      { sec: 's4', num: 'A.6', h: 'ch23.s4.h' },
      { p: 'ch23.s4.p1' },
      { p: 'ch23.s4.p2' },
      { lens: true },
      { formulas: true, num: '7' },
      { studio: 'ch23.studio', module: 'formulas' }
    ],
    lens: {
      distribution: { key: 'lens.ch23.distribution', dif: 'lens.ch23.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch23.saas', dif: 'lens.ch23.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch23.projects', dif: 'lens.ch23.projects.dif', vars: lensVars }
    },
    formulas() {
      const live = App.liveInputs();
      return CS.filter(id => live[id]).map(id => ({ id, inputs: live[id].inputs }));
    }
  };
  function lensVars() {
    const all = F.list.filter(f => f.presets.indexOf(State.preset) >= 0), own = all.filter(f => f.presets.length === 1);
    return { n: `<b>${all.length}</b>`, own: `<b>${own.length}</b>`, tot: F.list.length };
  }
})();
