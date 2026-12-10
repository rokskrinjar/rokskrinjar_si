/* Sales Ops Manual · cover page: what Sales Ops is, the live revenue identity, industry choice and the chapter map. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  function identHtml() {
    if (!App.dataReady) return `<div class="skel" style="max-width:720px;margin:0 auto">${esc(t('ui.generating'))}</div>`;
    const id = SO.identity(), P = D.meta.preset;
    const ub = (f, label) => `<span class="ub"><span>${F.tex(f.sym)}</span><span class="br"></span><small>${esc(label)}</small><span class="v">${F.num(f.fid, f.inputs1, Fmt.unit(f.v1, f.unit === 'eur2' ? 'eur' : f.unit))} · <span class="${f.d >= 0 ? 'pos' : 'neg'}">${Fmt.delta(f.d)}</span></span></span>`;
    const op = s => `<span class="op">${s}</span>`;
    const f = id.factors;
    let inner;
    if (P === 'saas') inner = `<span>ARR</span>${op('=')}${ub(f[0], t('cover.id.s.N'))}${op('×')}${ub(f[1], t('cover.id.s.s'))}${op('×')}${ub(f[2], t('cover.id.s.p'))}`;
    else if (P === 'projects') inner = `<span>R</span>${op('=')}${ub(f[0], t('cover.id.p.Nw'))}${op('×')}${ub(f[1], t('cover.id.p.A'))}${op('+')}${ub(f[2], t('cover.id.p.svc'))}`;
    else inner = `<span>R</span>${op('=')}${ub(f[0], t('cover.id.d.N'))}${op('×')}${ub(f[1], t('cover.id.d.f'))}${op('×')}${ub(f[2], t('cover.id.d.L'))}${op('×')}${ub(f[3], t('cover.id.d.v'))}`;
    return `<div class="ident">${inner}</div><p>${App.md('cover.eqText.' + P, { per: esc(id.snapshot ? Fmt.month(id.m1) + ' · ' + Fmt.month(id.m0) : SO.label('ytd') + ' · ' + SO.label('pytd')) })}</p>`;
  }
  function facts(p) {
    if (p !== State.preset || !App.dataReady) return '';
    const c = D.meta.counts;
    return t('cover.facts.' + p, { cust: Fmt.int(D.customers.filter(x => x.status !== 'lost').length), prod: Fmt.int(c.products), reps: Fmt.int(D.reps.filter(r => r.role !== 'manager').length), lines: Fmt.int(c.lines), opps: Fmt.int(c.opps), units: D.base ? Fmt.int(D.base.length) : '' });
  }
  App.coverHtml = function () {
    const ind = p => `<button type="button" class="ind" data-set="preset" data-v="${p}" aria-pressed="${State.preset === p}"><h3>${esc(t('preset.' + p))}<span class="rd" aria-hidden="true"></span></h3><p>${esc(t('preset.' + p + '.desc'))}</p><div class="facts">${esc(facts(p))}</div></button>`;
    const ce = c => {
      const pr = State.progress.get(c.n);
      const st = pr >= .95 ? `<span class="st done">${esc(t('cover.read'))}</span>` : pr > .02 ? `<span class="st">${Fmt.pct(pr, 0)}</span>` : '<span class="st"></span>';
      const inner = `<span class="n">${esc(c.label)}</span><span><h3>${esc(t('ch.' + c.n + '.title'))}</h3><p>${esc(t('ch.' + c.n + '.blurb'))}</p></span>${c.ready ? st : `<span class="st soon">${esc(t('cover.soon'))}</span>`}`;
      return c.ready ? `<a class="ce" href="${App.chapterHref(c.n)}">${inner}</a>` : `<div class="ce off" aria-disabled="true">${inner}</div>`;
    };
    return `<main class="cv" id="main">
      <section class="hero">
        <div>
          <div class="kicker">${esc(t('cover.kicker'))}</div>
          <h1>${esc(t('cover.title1'))} <em>${esc(t('cover.title2'))}</em></h1>
          <p class="lead">${App.md('cover.lead')}</p>
          <div class="cta"><a class="ib pri big" href="${App.chapterHref(1)}">${esc(t('cover.start'))}</a>${App.studioReady ? `<a class="ib big" href="${App.studioHref()}">${esc(t('cover.studio'))}</a>` : ''}<a class="ib big" href="${App.appHref()}">${esc(t('cover.app'))}</a></div>
        </div>
        <div class="wslot" data-w="hexMap" data-i="0"><div class="skel" style="min-height:300px">${esc(t('ui.generating'))}</div></div>
      </section>
      <section class="eqband" aria-label="${esc(t('cover.eqAria'))}">${identHtml()}</section>
      <section class="sec"><div class="sec-h"><h2>${esc(t('cover.pick.h'))}</h2><p>${esc(t('cover.pick.p'))}</p></div>
        <div class="inds">${State.PRESETS.map(ind).join('')}</div></section>
      <section class="sec"><div class="sec-h"><h2>${esc(t('cover.contents.h'))}</h2><p>${esc(t('cover.contents.p'))}</p></div>
        ${[1, 2, 3].map(pt => `<div class="part"><div class="part-h"><span class="pk">${esc(t('ui.part' + pt))}</span><h3>${esc(t('ui.part' + pt + '.name'))}</h3><p>${esc(t('cover.part' + pt + '.p'))}</p></div>
          <div class="contents">${App.CH.filter(c => c.part === pt).map(ce).join('')}</div></div>`).join('')}</section>
      <footer class="foot"><span>${esc(t('ui.footData'))}</span><span>${esc(t('ui.footPrivacy'))}</span></footer>
    </main>`;
  };
})();
