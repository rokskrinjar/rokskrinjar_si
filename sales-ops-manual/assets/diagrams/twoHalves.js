/* Sales Ops Manual · diagram "twoHalves": run the machine (operations) vs design the machine (strategy). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('twoHalves', {
    mount(slot) {
      const half = (k, on) => `<div class="half${on ? ' on' : ''}"><div class="k">${esc(t('dg.halves.' + k + '.k'))}</div><h3>${esc(t('dg.halves.' + k + '.h'))}</h3>
        <ul>${[1, 2, 3, 4, 5].map(i => I18N.has('dg.halves.' + k + '.i' + i) ? `<li>${App.md('dg.halves.' + k + '.i' + i)}</li>` : '').join('')}</ul>
        <div class="who">${App.md('dg.halves.' + k + '.who')}</div></div>`;
      slot.innerHTML = `<figure class="dg" style="margin:0"><div class="halves">${half('run', false)}${half('design', true)}</div></figure>`;
      return { destroy() { } };
    }
  });
})();
