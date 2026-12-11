/* Sales Ops Manual · cover page: what Sales Ops is, the live revenue identity, industry choice and the chapter map. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  function identHtml() {
    if (!App.dataReady) return `<div class="eqgrid">${cubeHtml(null)}<div class="eqmain"><div class="skel" style="max-width:720px;margin:0 auto">${esc(t('ui.generating'))}</div></div></div>`;
    const id = SO.identity(), P = D.meta.preset;
    const ub = (f, label) => `<span class="ub"><span>${F.tex(f.sym)}</span><span class="br"></span><small>${esc(label)}</small><span class="v">${F.num(f.fid, f.inputs1, Fmt.unit(f.v1, f.unit === 'eur2' ? 'eur' : f.unit))} · <span class="${f.d >= 0 ? 'pos' : 'neg'}">${Fmt.delta(f.d)}</span></span></span>`;
    const op = s => `<span class="op">${s}</span>`;
    const f = id.factors;
    let inner;
    if (P === 'saas') inner = `<span>ARR</span>${op('=')}${ub(f[0], t('cover.id.s.N'))}${op('×')}${ub(f[1], t('cover.id.s.s'))}${op('×')}${ub(f[2], t('cover.id.s.p'))}`;
    else if (P === 'projects') inner = `<span>R</span>${op('=')}${ub(f[0], t('cover.id.p.Nw'))}${op('×')}${ub(f[1], t('cover.id.p.A'))}${op('+')}${ub(f[2], t('cover.id.p.svc'))}`;
    else inner = `<span>R</span>${op('=')}${ub(f[0], t('cover.id.d.N'))}${op('×')}${ub(f[1], t('cover.id.d.f'))}${op('×')}${ub(f[2], t('cover.id.d.L'))}${op('×')}${ub(f[3], t('cover.id.d.v'))}`;
    return `<div class="eqgrid">${cubeHtml(id)}<div class="eqmain"><div class="ident">${inner}</div><p>${App.md('cover.eqText.' + P, { per: esc(id.snapshot ? Fmt.month(id.m1) + ' · ' + Fmt.month(id.m0) : SO.label('ytd') + ' · ' + SO.label('pytd')) })}</p></div></div>`;
  }
  // the revenue cube: a rendered block (assets/images/cube.webp, transparent) with its shadow and the dimension rails drawn here,
  // so they stay crisp, follow the theme and carry the live change of each factor (green up, red down).
  // Coordinates are in the units of the image crop (1200 × 1300): corners of the block measured from its alpha mask.
  const C = { UL: [51, 343], LL: [51, 952], B: [600, 1257], LR: [1149, 952], BK: [600, 647] };
  const SYM = { distribution: ['N', 'f', 'L\u0304', 'v\u0304'], saas: ['N', 's', 'p'], projects: ['N', 'A\u0304'] };
  function cubeHtml(id) {
    const P = State.preset, f = id ? id.factors : null, sy = SYM[P], o = 70, n1 = [-0.486, 0.874], n2 = [0.486, 0.874];
    const add = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
    const rail = (a, b) => `<line class="cr" x1="${a[0].toFixed(0)}" y1="${a[1].toFixed(0)}" x2="${b[0].toFixed(0)}" y2="${b[1].toFixed(0)}"/><circle class="chd" cx="${a[0].toFixed(0)}" cy="${a[1].toFixed(0)}" r="14"/><circle class="chd" cx="${b[0].toFixed(0)}" cy="${b[1].toFixed(0)}" r="14"/>`;
    const lab = (i, x, y, anchor) => { if (!sy[i]) return ''; const d = f && f[i] ? f[i].d : null;
      return `<text class="cl" x="${x.toFixed(0)}" y="${y.toFixed(0)}" text-anchor="${anchor}"><tspan class="cs">${sy[i]}</tspan>${d != null && isFinite(d) ? `<tspan class="cd ${d >= 0 ? 'pos' : 'neg'}" dx="16">${esc(Fmt.delta(d))}</tspan>` : ''}</text>`; };
    // width along the lower-left edge, depth along the lower-right edge, height up the left edge (split in two for distribution)
    const w1 = add(C.LL, n1, o), w2 = add(C.B, n1, o), d1 = add(C.B, n2, o), d2 = add(C.LR, n2, o), hx = C.LL[0] - o;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let s = rail(w1, w2) + rail(d1, d2);
    const wm = add(mid(w1, w2), n1, 64), dm = add(mid(d1, d2), n2, 64);
    s += lab(0, wm[0] + 40, wm[1] + 30, 'end') + lab(1, dm[0] - 40, dm[1] + 30, 'start');
    if (P === 'distribution') { const ym = (C.UL[1] + C.LL[1]) / 2; s += rail([hx, ym + 26], [hx, C.LL[1]]) + rail([hx, C.UL[1]], [hx, ym - 26]) + lab(2, hx - 40, (ym + C.LL[1]) / 2 + 24, 'end') + lab(3, hx - 40, (C.UL[1] + ym) / 2 + 24, 'end'); }
    else if (P === 'saas') s += rail([hx, C.UL[1]], [hx, C.LL[1]]) + lab(2, hx - 40, (C.UL[1] + C.LL[1]) / 2 + 24, 'end');
    const sh = [C.LL, C.B, C.LR, C.BK].map(p => (p[0] + 80) + ',' + (p[1] + 48)).join(' ');
    return `<figure class="cube" aria-hidden="true"><svg viewBox="-420 0 1900 1440" role="presentation"><defs><filter id="cube-sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="30"/></filter></defs>
      <polygon class="csh" points="${sh}" filter="url(#cube-sh)"/><image href="${App.root}assets/images/cube.webp" x="0" y="0" width="1200" height="1300"/>${s}</svg></figure>`;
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
          <div class="cta"><a class="ib pri big" href="${App.chapterHref(1)}">${esc(t('cover.start'))}</a>${App.studioReady ? `<a class="ib big" href="${App.studioHref()}">${esc(t('cover.studio'))}</a>` : ''}<a class="ib big" href="${App.appHref()}">${esc(t('cover.app'))}</a><a class="ib big pdf" href="${App.root}book/sales-ops-handbook.pdf"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.5h6.5L13 6v7.5H3z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.5 2.5V6H13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>${esc(t('cover.pdf'))}</a></div>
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
