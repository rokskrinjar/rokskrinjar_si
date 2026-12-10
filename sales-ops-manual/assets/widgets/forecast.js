/* Sales Ops Manual · chapter 9 and Studio Forecast: twoEngines, forecast, backtest, dartboard, pipeline. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const monLbl = r => new Intl.DateTimeFormat(I18N.locale ? I18N.locale() : undefined, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(r.y, r.m, 1)));
  const monYr = r => new Intl.DateTimeFormat(I18N.locale ? I18N.locale() : undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(r.y, r.m, 1)));

  // ---------------------------------------------------------------- the two engines (arrow thickness = share of revenue)
  W.register('twoEngines', {
    mount(slot) {
      const rr = SO.runRate(), pp = SO.projectPart(); let a = 0, b = 0; for (let m = 24; m < 36; m++) { a += rr[m]; b += pp[m]; }
      const P = State.preset, sa = a / (a + b), sb = 1 - sa, w = 720, narrow = W.width(slot) < 560;
      const box = (x, y, k, share) => `<g><rect x="${x}" y="${y}" width="250" height="96" rx="8" class="eng"/><text x="${x + 14}" y="${y + 26}" class="nm">${esc(t('fc.eng' + k))}</text>${W.lines(x + 14, y + 46, W.wrap(W.tp('fc.eng' + k + '.d'), 34).slice(0, 2), 'ds', null, 15)}<text x="${x + 236}" y="${y + 26}" text-anchor="end" class="pct">${esc(Fmt.pct(share, 0))}</text></g>`;
      let s;
      if (!narrow) {
        s = `<svg viewBox="0 0 ${w} 250" class="engines" role="img" aria-label="${esc(t('fc.engAria'))}">${box(20, 20, 1, sa)}${box(20, 134, 2, sb)}
          <path d="M270 68 C 380 68 400 125 480 125" class="arrow" style="stroke-width:${Math.max(2, sa * 46).toFixed(1)}"/><path d="M270 182 C 380 182 400 125 480 125" class="arrow" style="stroke-width:${Math.max(2, sb * 46).toFixed(1)}"/>
          <rect x="480" y="85" width="220" height="80" rx="8" class="out"/><text x="590" y="120" text-anchor="middle" class="nm">${esc(t('fc.monthly'))}</text><text x="590" y="142" text-anchor="middle" class="ds">${esc(t('fc.monthlySub'))}</text></svg>`;
      } else {
        s = `<svg viewBox="0 0 290 360" class="engines" role="img" aria-label="${esc(t('fc.engAria'))}">${box(20, 10, 1, sa)}${box(20, 122, 2, sb)}
          <path d="M145 106 V 250" class="arrow" style="stroke-width:${Math.max(2, sa * 30).toFixed(1)}"/><path d="M145 218 V 250" class="arrow" style="stroke-width:${Math.max(2, sb * 30).toFixed(1)}"/>
          <rect x="35" y="262" width="220" height="80" rx="8" class="out"/><text x="145" y="296" text-anchor="middle" class="nm">${esc(t('fc.monthly'))}</text><text x="145" y="318" text-anchor="middle" class="ds">${esc(t('fc.monthlySub'))}</text></svg>`;
      }
      slot.innerHTML = `<figure class="dg">${s}<figcaption>${App.md('fc.engCap.' + P, { a: Fmt.pct(sa, 0), b: Fmt.pct(sb, 0) })}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- 12-month forecast with band (IBCS: actual solid, forecast hatched, plan outline)
  W.register('forecast', {
    mount(slot) {
      const fc = SO.forecast(), rows = fc.rows, width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 240, x0 = 62, x1 = width - 6;
      const mx = Math.max(...rows.map(r => Math.max(r.act || 0, (r.fc || 0) * (1 + fc.band), r.plan || 0))) * 1.05, bw = (x1 - x0) / rows.length, Y = v => 10 + (1 - v / mx) * (H - 40);
      const pid = 'fh-' + slot.dataset.i;
      let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('fc.fcAria'))}"><defs><pattern id="${pid}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--card)"/><line x1="0" y1="0" x2="0" y2="5" stroke="var(--fc)" stroke-width="2.2"/></pattern><pattern id="${pid}b" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--card)"/><line x1="0" y1="0" x2="0" y2="5" stroke="var(--q3)" stroke-width="2.2"/></pattern></defs>`;
      for (let g = 0; g <= 4; g++) { const v = mx * g / 4; s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end" class="sm">${esc(Fmt.eurK(v))}</text>`; }
      rows.forEach((r, i) => {
        const x = x0 + i * bw + bw * .15, w = bw * .7;
        if (r.act != null) s += `<rect x="${x.toFixed(1)}" y="${Y(r.act).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(0) - Y(r.act)).toFixed(1)}" style="fill:var(--ac)"/>`;
        else {
          s += `<rect x="${x.toFixed(1)}" y="${Y(r.e1).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(0) - Y(r.e1)).toFixed(1)}" fill="url(#${pid})" stroke="var(--fc)" stroke-width=".8"/>`;
          if (r.e2 > 0) s += `<rect x="${x.toFixed(1)}" y="${Y(r.e1 + r.e2).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(r.e1) - Y(r.e1 + r.e2)).toFixed(1)}" fill="url(#${pid}b)" stroke="var(--q3)" stroke-width=".8"/>`;
          if (r.e3 > 0) s += `<rect x="${x.toFixed(1)}" y="${Y(r.fc).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(r.e1 + r.e2) - Y(r.fc)).toFixed(1)}" style="fill:var(--card)" stroke="var(--q3)" stroke-width=".8" stroke-dasharray="2 2"/>`;
          const lo = r.fc * (1 - fc.band), hi = r.fc * (1 + fc.band), cx = x + w / 2;
          s += `<line x1="${cx}" x2="${cx}" y1="${Y(hi)}" y2="${Y(lo)}" class="band"/><line x1="${cx - 3}" x2="${cx + 3}" y1="${Y(hi)}" y2="${Y(hi)}" class="band"/><line x1="${cx - 3}" x2="${cx + 3}" y1="${Y(lo)}" y2="${Y(lo)}" class="band"/>`;
        }
        if (r.plan != null) s += `<rect x="${(x - 1.5).toFixed(1)}" y="${Y(r.plan).toFixed(1)}" width="${(w + 3).toFixed(1)}" height="2" style="fill:var(--pl-line)"/>`;
        if (i % 3 === 0) s += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 14}" text-anchor="middle" class="sm">${esc(monLbl(r))}</text>`;
        if (r.m === 0) s += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 2}" text-anchor="middle" class="sm">${r.y}</text>`;
      });
      const xt = x0 + 12 * bw; s += `<line x1="${xt}" x2="${xt}" y1="6" y2="${H - 26}" class="ax" stroke-dasharray="3 2"/><text x="${xt + 4}" y="16" class="sm">${esc(t('fc.today'))}</text></svg>`;
      const g = fc.sumFc / fc.last12 - 1;
      slot.innerHTML = W.card({ title: t('fc.fcTitle'), per: t('fc.fcPer'), chips: [W.chipLive()],
        body: `${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('fc.lgAct'))}</span><span><i class="fc"></i>${esc(t('fc.lgE1'))}</span><span><i class="fc" style="background:repeating-linear-gradient(135deg, var(--q3) 0 2px, transparent 2px 5px)"></i>${esc(t('fc.lgE2'))}</span>${State.preset === 'saas' ? '' : `<span><i style="background:var(--card);border:1px dashed var(--q3)"></i>${esc(t('fc.lgE3'))}</span>`}<span><i class="pl"></i>${esc(t('fc.lgPlan'))}</span><span>${esc(t('fc.lgBand', { b: Fmt.pct(fc.band, 1) }))}</span></div>
          <p class="insight">${App.md('fc.fcIns', { s: F.num('fcst', { a: fc.fit.a, b: fc.fit.b, S: rows[12].S, Dt: rows[12].wdF, pipe: rows[12].e2, t: 36 }, Fmt.eurK(fc.sumFc)), g: `<b class="${W.deltaCls(g)}">${Fmt.delta(g)}</b>`, e1: `<b>${Fmt.pct(fc.shareE1, 0)}</b>`, low: esc(monYr(rows.slice(12).reduce((a, r) => r.S < a.S ? r : a))), sl: F.num('season', { S: Math.min(...fc.fit.S) }, Fmt.num(Math.min(...fc.fit.S), 2)) })}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- backtest: forecast the last 12 months from the first 24
  W.register('backtest', {
    mount(slot) {
      const bt = SO.backtest(), cal = SO.calendar(), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 190, x0 = 62, x1 = width - 8;
      const vals = bt.rows.flatMap(r => [r.a, r.f]), lo = Math.min(...vals) * .9, hi = Math.max(...vals) * 1.05, X = i => x0 + (x1 - x0) * i / 11, Y = v => 10 + (1 - (v - lo) / (hi - lo)) * (H - 36);
      let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('fc.btAria'))}">`;
      for (let g = 0; g <= 3; g++) { const v = lo + (hi - lo) * g / 3; s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end" class="sm">${esc(Fmt.eurK(v))}</text>`; }
      const line = k => bt.rows.map((r, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r[k]).toFixed(1)).join('');
      s += `<path d="${line('a')}" fill="none" stroke="var(--ac)" stroke-width="2.2"/><path d="${line('f')}" fill="none" stroke="var(--fc)" stroke-width="2" stroke-dasharray="5 3"/>`;
      bt.rows.forEach((r, i) => { if (i % 2 === 0) s += `<text x="${X(i)}" y="${H - 10}" text-anchor="middle" class="sm">${esc(monLbl(cal[r.t]))}</text>`; });
      s += '</svg>';
      slot.innerHTML = W.card({ title: t('fc.btTitle'), per: t('fc.btPer'), chips: [W.chipLive()],
        body: `<div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>MAPE</span></div><div class="v">${F.num('mape', { E: bt.ae, A: bt.A })}</div><div class="cap">${esc(t('fc.mapeSub'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('fc.bias'))}</span></div><div class="v ${Math.abs(bt.bias) > .03 ? 'neg' : ''}">${F.num('bias', { e: bt.e, A: bt.A }, Fmt.delta(bt.bias))}</div><div class="cap">${esc(t(bt.bias < 0 ? 'fc.biasLow' : 'fc.biasHigh'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('fc.trend'))}</span></div><div class="v">${Fmt.eurK(SO.fitRunRate(35).b * 12)}</div><div class="cap">${esc(t('fc.trendSub'))}</div></div></div>
          ${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('fc.lgAct'))}</span><span><i class="fc"></i>${esc(t('fc.lgBt'))}</span></div>
          <p class="insight">${App.md(Math.abs(bt.bias) > .03 ? 'fc.btInsBias' : 'fc.btIns', { m: `<b>${Fmt.pct(bt.wmape, 1)}</b>`, b: `<b>${Fmt.delta(bt.bias)}</b>` })}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- the dartboard: each manager a target, each dot one month's error
  W.register('dartboard', {
    mount(slot) {
      const mg = SO.mgrAccuracy(), narrow = W.width(slot) < 560, per = narrow ? 2 : 4, R = 62, cw = 170, rows = Math.ceil(mg.length / per);
      let s = `<svg viewBox="0 0 ${per * cw} ${rows * 200}" class="darts" role="img" aria-label="${esc(t('fc.dartAria'))}">`;
      mg.forEach((g, i) => {
        const cx = (i % per) * cw + cw / 2, cy = Math.floor(i / per) * 200 + 86, sc = R / .12;
        s += [1, .66, .33].map(k => `<circle cx="${cx}" cy="${cy}" r="${R * k}" class="ring${k === .33 ? ' in' : ''}"/>`).join('') + `<line x1="${cx - R}" x2="${cx + R}" y1="${cy}" y2="${cy}" class="cross"/><line x1="${cx}" x2="${cx}" y1="${cy - R}" y2="${cy + R}" class="cross"/>`;
        g.errs.forEach((e, k) => { const x = cx + Math.max(-1, Math.min(1, e * sc / R)) * R, y = cy + (((k * 7) % 12) / 11 - .5) * R * .9; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" class="dart"/>`; });
        s += `<line x1="${cx + g.bias * sc}" x2="${cx + g.bias * sc}" y1="${cy - R - 6}" y2="${cy + R + 6}" class="biasl"/>`;
        s += `<g role="button" tabindex="0" data-f="bias" data-in="${esc(JSON.stringify({ e: g.e, A: g.A }))}"><text x="${cx}" y="${cy + R + 24}" text-anchor="middle" class="nm">${esc(D.reps[g.rep].name)}</text><text x="${cx}" y="${cy + R + 40}" text-anchor="middle" class="ds">MAPE ${esc(Fmt.pct(g.mape, 1))} · ${esc(t('fc.bias'))} ${esc(Fmt.delta(g.bias))}</text></g>`;
      });
      s += '</svg>';
      const worst = mg.slice().sort((a, b) => Math.abs(b.bias) - Math.abs(a.bias))[0];
      slot.innerHTML = W.card({ title: t('fc.dartTitle'), per: t('fc.dartPer'), chips: [W.chipSyn()],
        body: `${s}<div class="legend"><span><i style="background:var(--ink2);border-radius:50%"></i>${esc(t('fc.lgDart'))}</span><span><i style="background:var(--neg)"></i>${esc(t('fc.lgBiasLine'))}</span><span>${esc(t('fc.dartAxis'))}</span></div>
          <p class="insight">${App.md(worst.bias < 0 ? 'fc.dartInsLow' : 'fc.dartInsHigh', { n: App.profLink('rep', worst.rep, D.reps[worst.rep].name), b: F.num('bias', { e: worst.e, A: worst.A }, Fmt.delta(worst.bias)) })}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- project funnel: stages, coverage, velocity
  W.register('pipeline', {
    mount(slot) {
      const p = SO.pipeline(), order = { distribution: ['qualification', 'proposal', 'negotiation', 'decision'], saas: ['discovery', 'demo', 'proposal'], projects: ['lead', 'qualified', 'proposal', 'negotiation'] }[State.preset];
      const st = order.filter(k => p.stages[k]).map(k => Object.assign({ k }, p.stages[k])), mx = Math.max(...st.map(x => x.v), 1);
      const bars = st.map(x => `<div class="row"><span>${esc(t('stage.' + x.k))} <span class="mut">(${Fmt.int(x.n)})</span></span><span class="bar funnel"><i style="width:${(x.v / mx * 100).toFixed(1)}%;background:var(--q4)"></i><i style="width:${(x.p / mx * 100).toFixed(1)}%;background:var(--ac)"></i></span><span class="v">${esc(Fmt.eurK(x.v))}</span></div>`).join('');
      slot.innerHTML = W.card({ title: t('fc.pipeTitle'), per: t('fc.pipePer', { n: Fmt.int(p.open), v: Fmt.eurK(p.pvAll) }), chips: [W.chipLive()],
        body: `<div class="factors kpis"><div class="fac kpi"><div class="k"><span>${esc(t('fc.cov'))}</span></div><div class="v ${p.cov < 1 ? 'neg' : 'pos'}">${F.num('pipeCov', { P: p.pv, G: p.G, w: p.w })}</div><div class="cap">${esc(t('fc.covSub'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('fc.vel'))}</span></div><div class="v">${F.num('velocity', { N: p.open, w: p.w, A: p.Aw, T: Math.round(p.cyc) }, Fmt.eur(p.vel))}</div><div class="cap">${esc(t('fc.velSub'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('fc.win'))}</span></div><div class="v">${F.num('winRate', { W: p.wonN, Lo: p.closedN - p.wonN })}</div><div class="cap">${esc(t('fc.winSub'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('fc.cycle'))}</span></div><div class="v">${Fmt.int(p.cyc)} ${esc(t('ui.unit.days'))}</div><div class="cap">${esc(t('fc.cycleSub'))}</div></div></div>
          <div class="dr-t" style="margin-top:14px">${esc(t('fc.stages'))}</div><div class="bars-h">${bars}</div>
          <div class="legend"><span><i style="background:var(--q4)"></i>${esc(t('fc.lgOpen'))}</span><span><i style="background:var(--ac)"></i>${esc(t('fc.lgWeighted'))}</span></div>
          <p class="insight">${App.md(p.cov < 1 ? 'fc.pipeInsLow' : 'fc.pipeInsOk', { g: `<b>${Fmt.eurK(p.G)}</b>`, w: `<b>${Fmt.pct(p.w, 0)}</b>`, need: `<b>${Fmt.eurK(p.need)}</b>`, pv: `<b>${Fmt.eurK(p.pv)}</b>`, x: Fmt.num(1 / (p.w || 1), 1) })}</p>` });
      return { destroy() { } };
    }
  });
})();
