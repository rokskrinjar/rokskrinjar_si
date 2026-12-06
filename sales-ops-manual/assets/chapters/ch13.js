/* Sales Ops Manual · chapter 13 · Cheat sheet. Structure only; all text is in i18n (ch13.*).
   The page also loads the specs of chapters 1–12: the register reads their live formula inputs. */
(function () {
  'use strict';
  const CS = ['revId', 'arrId', 'projId', 'gini', 'sow', 'clv', 'nreps', 'quota', 'breakEven', 'leak', 'fcst', 'mape', 'tau'];
  App.chapters[13] = {
    n: 13, slug: '13-cheat-sheet', read: 6, module: 'formulas',
    uses: [],
    notes: ['ch13.note1', 'ch13.note2'],
    blocks: [
      { sec: 's1', num: '13.1', h: 'ch13.s1.h' },
      { p: 'ch13.s1.p1' },
      { wg: 'cheatSheet' },
      { sec: 's2', num: '13.2', h: 'ch13.s2.h' },
      { p: 'ch13.s2.p1' },
      { wg: 'registry' },
      { sec: 's3', num: '13.3', h: 'ch13.s3.h' },
      { p: 'ch13.s3.p1' },
      { wg: 'glossary' },
      { sec: 's4', num: '13.4', h: 'ch13.s4.h' },
      { p: 'ch13.s4.p1' },
      { p: 'ch13.s4.p2' },
      { lens: true },
      { formulas: true, num: '5' },
      { studio: 'ch13.studio', module: 'formulas' }
    ],
    lens: {
      distribution: { key: 'lens.ch13.distribution', dif: 'lens.ch13.distribution.dif', vars: lensVars },
      saas: { key: 'lens.ch13.saas', dif: 'lens.ch13.saas.dif', vars: lensVars },
      projects: { key: 'lens.ch13.projects', dif: 'lens.ch13.projects.dif', vars: lensVars }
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
