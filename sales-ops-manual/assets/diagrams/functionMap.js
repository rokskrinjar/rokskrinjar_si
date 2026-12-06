/* Sales Ops Manual · diagram "functionMap": the eight functions as a two-floor building. The upper floor designs the sales
   machine, the ground floor runs it; decisions go down the stairs, data comes back up. Each room shows the KPI that function
   owns, measured on the demo data. Chapter 3; Studio Functions. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const HOME = { 1: [6, 'coverage'], 2: [7, 'targets'], 3: [4, 'revenue'], 4: [9, 'forecast'], 5: [8, 'pricing'], 6: [11, 'kpis'], 7: [11, 'kpis'], 8: [6, 'coverage'] };
  App.FN_HOME = HOME;
  App.fnKpiHtml = function (k) {
    if (k.na) return `<span class="mut">${esc(t(k.na))}</span>`;
    return F.num(k.fid, k.inputs, k.delta ? Fmt.delta(k.v) : Fmt.unit(k.v, k.unit)) + (k.syn ? ` <span class="badge syn">${esc(t('ui.synShort'))}</span>` : '');
  };
  W.register('functionMap', {
    mount(slot, opts) {
      const st = { sel: opts.sel || 3 };
      function draw() {
        const K = SO.fnKpis();
        const room = n => `<button type="button" class="room${st.sel === n ? ' on' : ''}" data-fn="${n}" aria-pressed="${st.sel === n}"><span class="no">${n}</span><span class="nm">${esc(t('fn.' + n + '.name'))}</span><span class="sh">${esc(t('fn.' + n + '.short'))}</span><span class="kp"><small>${esc(t('fn.' + n + '.kpi'))}</small><b>${K[n - 1].na ? '–' : esc(K[n - 1].delta ? Fmt.delta(K[n - 1].v) : Fmt.unit(K[n - 1].v, K[n - 1].unit))}</b></span></button>`;
        const k = K[st.sel - 1], home = HOME[st.sel], ch = App.chapterInfo(home[0]), mod = (App.MODULES.find(m => m.k === home[1]) || {}).ready;
        const links = (ch.ready && App.chapter !== home[0] ? `<a class="ib" href="${App.chapterHref(home[0])}">${esc(t('ui.chapterN', { n: home[0] }))} · ${esc(t('ch.' + home[0] + '.title'))}</a>` : '') + (mod && !(App.page === 'studio' && App.studioMod === home[1]) ? `<a class="ib" href="${App.studioHref(home[1])}">${esc(t('ui.studio'))} · ${esc(t('mod.' + home[1]))}</a>` : '');
        slot.innerHTML = `<figure class="dg fmap"><div class="bldg">
            <svg class="roof" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 L200 2 L400 34"/></svg>
            <div class="floor"><div class="fl-h"><b>${esc(t('fn.design'))}</b> ${esc(t('fn.designSub'))}</div><div class="rooms">${[1, 2, 3, 4].map(room).join('')}</div></div>
            <div class="stairsband" aria-hidden="true"><span>↓ ${esc(t('fn.down'))}</span><span>↑ ${esc(t('fn.up'))}</span></div>
            <div class="floor"><div class="fl-h"><b>${esc(t('fn.run'))}</b> ${esc(t('fn.runSub'))}</div><div class="rooms">${[5, 6, 7, 8].map(room).join('')}</div></div>
          </div>
          <div class="pick" aria-live="polite"><div class="k">${st.sel} · ${esc(t('fn.' + st.sel + '.name'))}</div>
            <table class="kv"><tbody><tr><td>${esc(t('fn.purpose'))}</td><td class="l">${esc(t('fn.' + st.sel + '.purpose'))}</td></tr><tr><td>${esc(t('fn.outputs'))}</td><td class="l">${esc(t('fn.' + st.sel + '.out'))}</td></tr>
            <tr><td>${esc(t('fn.kpiOwned'))}: ${esc(t('fn.' + st.sel + '.kpi'))}</td><td>${App.fnKpiHtml(k)}</td></tr></tbody></table>
            <p class="cap">${esc(t('fn.' + st.sel + '.kpiNote'))}</p>${links ? `<div class="links">${links}</div>` : ''}</div>
          <figcaption>${esc(t('fn.cap'))}</figcaption></figure>`;
        slot.querySelectorAll('[data-fn]').forEach(b => b.addEventListener('click', () => { st.sel = +b.dataset.fn; W.redraw(slot, draw, `[data-fn="${st.sel}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- who does what: a small team or a big company
  const SMALL = { 1: 'A', 2: 'A', 3: 'B', 4: 'B', 8: 'B', 5: 'C', 6: 'C', 7: 'C' };
  W.register('teamSize', {
    mount(slot, opts) {
      const st = { big: !!opts.big };
      function draw() {
        const sales = D.reps.filter(r => r.left === null).length;
        const chips = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `<div class="tchip${st.big ? '' : ' p' + SMALL[n]}"><span class="no">${n}</span><span>${esc(t('fn.' + n + '.name'))}</span><span class="who">${esc(st.big ? t('team.own') : t('team.person' + SMALL[n]))}</span></div>`).join('');
        const legend = st.big ? `<p class="cap">${esc(t('team.bigNote'))}</p>` : `<div class="legend">${['A', 'B', 'C'].map(p => `<span><i class="p${p}"></i>${esc(t('team.person' + p))}: ${esc(t('team.role' + p))}</span>`).join('')}</div>`;
        slot.innerHTML = W.card({ title: t('team.title'), per: t('team.per', { n: Fmt.int(sales) }), chips: [`<div class="seg" role="group" aria-label="${esc(t('team.title'))}"><button type="button" data-big="0" aria-pressed="${!st.big}">${esc(t('team.small'))}</button><button type="button" data-big="1" aria-pressed="${st.big}">${esc(t('team.large'))}</button></div>`],
          body: `<div class="tgrid">${chips}</div>${legend}<p class="insight">${App.md(st.big ? 'team.insBig' : 'team.insSmall')}</p>` });
        slot.querySelectorAll('[data-big]').forEach(b => b.addEventListener('click', () => { st.big = b.dataset.big === '1'; W.redraw(slot, draw, `[data-big="${b.dataset.big}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
