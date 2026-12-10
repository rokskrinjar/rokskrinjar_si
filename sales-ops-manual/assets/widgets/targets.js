/* Sales Ops Manual · chapter 7 and Studio Targets: cake (target slices), quota (allocation table), attainment, payout. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const shared = { alpha: null, buffer: null };   // the cake and the quota table move together on one page
  const A_ = () => shared.alpha == null ? State.a('alpha') : shared.alpha, B_ = () => shared.buffer == null ? State.a('buffer') : shared.buffer;
  W.onQuota = []; const ping = src => W.onQuota.forEach(f => f !== src && f());
  const qIn = (q, x) => ({ alpha: q.alpha, hs: x.hs, ps: x.ps, rho: x.rho, k: q.pool * q.buffer / q.rows.reduce((a, y) => a + y.w, 0) });

  // ---------------------------------------------------------------- the target cake
  W.register('cake', {
    mount(slot) {
      function draw() {
        const q = SO.quota({ alpha: A_(), buffer: B_() }), rows = q.rows.slice().sort((a, b) => b.Q - a.Q);
        const top = rows.slice(0, 9), slices = rows.map(x => ({ x, v: x.Q }));
        const newOnes = rows.filter(x => x.rho < .999);
        const W0 = 300, R = 120, cx = 150, cy = 140; let a0 = -Math.PI / 2, s = `<svg viewBox="0 0 ${W0} 280" class="cake" role="img" aria-label="${esc(t('tg.cakeAria'))}">`;
        const shades = ['--q5', '--q3', '--q4', '--q2', '--q5', '--q3', '--q4', '--q2', '--q3', '--q1'];
        slices.forEach((sl, i) => { const a1 = a0 + sl.v / q.sum * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0;
          const p = `M${cx} ${cy} L${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 ${large} 1 ${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)} Z`;
          s += `<path d="${p}" style="fill:var(${i < 9 ? shades[i] : (i % 2 ? '--q1' : '--q2')})" class="sl"/>`;
          const am = (a0 + a1) / 2; if (i < 9) s += `<text x="${(cx + R * .78 * Math.cos(am)).toFixed(1)}" y="${(cy + R * .78 * Math.sin(am) + 4).toFixed(1)}" text-anchor="middle" class="${i % 4 === 0 ? 'in d' : 'in'}">${i + 1}</text>`;
          a0 = a1; });
        // new sellers: a smaller slice; mark them on the ring
        a0 = -Math.PI / 2; slices.forEach(sl => { const a1 = a0 + sl.v / q.sum * Math.PI * 2; if (sl.x && sl.x.rho < .999) s += `<path d="M${(cx + (R + 6) * Math.cos(a0)).toFixed(1)} ${(cy + (R + 6) * Math.sin(a0)).toFixed(1)} A${R + 6} ${R + 6} 0 0 1 ${(cx + (R + 6) * Math.cos(a1)).toFixed(1)} ${(cy + (R + 6) * Math.sin(a1)).toFixed(1)}" class="ring"/>`; a0 = a1; });
        s += '</svg>';
        const leg = top.map((x, i) => `<tr><td><span class="no">${i + 1}</span> ${App.profLink('rep', x.rep, D.reps[x.rep].name)}${x.rho < .999 ? ` <span class="chip">${esc(t('tg.new'))}</span>` : ''}</td><td class="r">${F.num('quota', qIn(q, x), Fmt.eurK(x.Q), { noBadge: true })}</td><td class="r ${W.deltaCls(x.dQ)}">${x.dQ == null ? '–' : Fmt.delta(x.dQ)}</td></tr>`).join('');
        slot.innerHTML = `<figure class="dg"><div class="cakewrap">${s}<div><table class="tbl"><thead><tr><th>${esc(t('cu.seller'))}</th><th class="r">${esc(t('tg.target'))}</th><th class="r">${esc(t('tg.vsLast'))}</th></tr></thead><tbody>${leg}</tbody></table>
          <div class="ctrl"><label for="ck-a-${slot.dataset.i}">${esc(t('tg.alpha'))}</label><input id="ck-a-${slot.dataset.i}" type="range" min="0" max="1" step="0.05" value="${A_()}" data-a><output>${Fmt.pct(A_(), 0)}</output></div></div></div>
          <figcaption>${App.md('tg.cakeCap', { tot: F.num('quotaSum', { Qt: q.pool, b: q.buffer }), n: Fmt.int(q.rows.length), g: Fmt.delta(q.g - 1), nn: Fmt.int(newOnes.length) })}</figcaption></figure>`;
        const a = slot.querySelector('[data-a]'); a.addEventListener('input', () => { shared.alpha = +a.value; W.redraw(slot, draw, '[data-a]'); ping(draw); });
      }
      W.onQuota.push(draw); draw();
      return { update: draw, destroy() { W.onQuota = W.onQuota.filter(f => f !== draw); } };
    }
  });

  // ---------------------------------------------------------------- quota allocation table
  W.register('quota', {
    mount(slot, opts) {
      const st = { all: opts.mode === 'full' };
      function draw() {
        const q = SO.quota({ alpha: A_(), buffer: B_() }), rows = q.rows.slice().sort((a, b) => b.Q - a.Q), show = st.all ? rows : rows.slice(0, 10);
        const body = show.map(x => `<tr><td>${App.profLink('rep', x.rep, D.reps[x.rep].name)}</td><td class="r">${Fmt.eurK(x.hist)}</td><td class="r">${Fmt.pct(x.hs, 1)}</td><td class="r">${Fmt.pct(x.ps, 1)}</td><td class="r">${x.rho < .999 ? Fmt.pct(x.rho, 0) : '100 %'}</td><td class="r"><b>${F.num('quota', qIn(q, x), Fmt.eurK(x.Q), { noBadge: true })}</b></td><td class="r ${W.deltaCls(x.dQ)}">${x.dQ == null ? '–' : Fmt.delta(x.dQ)}</td></tr>`).join('');
        const saved = !!SO.terrSaved();
        slot.innerHTML = W.card({ title: t('tg.quotaTitle'), per: t('tg.quotaPer', { g: Fmt.delta(q.g - 1) }), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="ctrl"><label for="qt-a-${slot.dataset.i}">${esc(t('tg.alpha'))}</label><input id="qt-a-${slot.dataset.i}" type="range" min="0" max="1" step="0.05" value="${A_()}" data-a><output>${Fmt.pct(A_(), 0)}</output>
              <label for="qt-b-${slot.dataset.i}">${esc(t('tg.buffer'))}</label><input id="qt-b-${slot.dataset.i}" type="range" min="1" max="1.15" step="0.005" value="${B_()}" data-b><output>${Fmt.pct(B_(), 1)}</output></div>
            <div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('cu.seller'))}</th><th class="r">${esc(t('tg.hist'))}</th><th class="r">${esc(t('tg.hs'))}</th><th class="r">${esc(t('tg.ps'))}</th><th class="r">${esc(t('tg.rho'))}</th><th class="r">${esc(t('tg.target'))}</th><th class="r">${esc(t('tg.vsLast'))}</th></tr></thead><tbody>${body}</tbody>
            <tfoot><tr><td>${esc(t('bd.total', { n: Fmt.int(rows.length) }))}</td><td class="r">${Fmt.eurK(q.hist)}</td><td></td><td></td><td></td><td class="r">${F.num('quotaSum', { Qt: q.pool, b: q.buffer })}</td><td></td></tr></tfoot></table></div>
            ${opts.mode === 'full' ? '' : `<div class="acts"><button type="button" class="ib" data-all>${esc(t(st.all ? 'bd.top' : 'bd.showAll', { n: rows.length }))}</button></div>`}
            <p class="cap">${esc(t(saved ? 'tg.mapSaved' : 'tg.mapToday'))}</p>
            <p class="insight">${App.md('tg.quotaIns', { a: Fmt.pct(A_(), 0), b: Fmt.pct(B_(), 1), max: Fmt.delta(Math.max(...rows.filter(x => x.dQ != null).map(x => x.dQ))), min: Fmt.delta(Math.min(...rows.filter(x => x.dQ != null).map(x => x.dQ))) })}</p>` });
        const a = slot.querySelector('[data-a]'); a.addEventListener('input', () => { shared.alpha = +a.value; W.redraw(slot, draw, '[data-a]'); ping(draw); });
        const b = slot.querySelector('[data-b]'); b.addEventListener('input', () => { shared.buffer = +b.value; W.redraw(slot, draw, '[data-b]'); ping(draw); });
        const al = slot.querySelector('[data-all]'); if (al) al.addEventListener('click', () => { st.all = !st.all; W.redraw(slot, draw, '[data-all]'); });
      }
      W.onQuota.push(draw); draw();
      return { update: draw, destroy() { W.onQuota = W.onQuota.filter(f => f !== draw); } };
    }
  });

  // ---------------------------------------------------------------- is the target set right?
  W.register('attainment', {
    mount(slot) {
      const at = SO.attainment(), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 190, x0 = 30, x1 = width - 6;
      const bins = []; for (let b = 50; b <= 150; b += 10) bins.push({ lo: b, n: 0 });
      at.rows.forEach(x => { const p = Math.max(50, Math.min(150, Math.floor(x.A * 10) * 10)); bins.find(b => b.lo === p).n++; });
      const mx = Math.max(...bins.map(b => b.n), 1), bw = (x1 - x0) / bins.length;
      let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('tg.attAria'))}">`;
      bins.forEach((b, i) => { const h = b.n / mx * (H - 50), x = x0 + i * bw; s += `<rect x="${(x + 2).toFixed(1)}" y="${(H - 30 - h).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${h.toFixed(1)}" style="fill:var(${b.lo >= 100 ? '--ac' : '--q3'})"/>${b.n ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - 34 - h).toFixed(1)}" text-anchor="middle" class="sm">${b.n}</text>` : ''}<text x="${(x + bw / 2).toFixed(1)}" y="${H - 14}" text-anchor="middle" class="sm">${b.lo === 50 ? '≤' : b.lo === 150 ? '≥' : ''}${b.lo}</text>`; });
      const xT = x0 + 5 * bw; s += `<line x1="${xT}" x2="${xT}" y1="6" y2="${H - 26}" class="ax" stroke-dasharray="4 3"/><text x="${xT + 4}" y="16" class="lbl">${esc(t('tg.target100'))}</text></svg>`;
      const ok = at.share >= .55 && at.share <= .75;
      slot.innerHTML = W.card({ title: t('tg.attTitle'), per: t('tg.attPer', { per: SO.label('ytd') }), chips: [W.chipLive()],
        body: `<div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('tg.atTarget'))}</span></div><div class="v ${ok ? 'pos' : 'neg'}">${F.num('shareAtTarget', { k: at.k, n: at.n })}</div><div class="cap">${esc(t('tg.healthy'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('tg.corr'))}</span></div><div class="v">${F.num('corrAttPot', { c: at.corr, n: at.nCorr }, Fmt.num(at.corr, 2))}</div><div class="cap">${esc(t('tg.corrOk'))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('tg.median'))}</span></div><div class="v">${Fmt.pct(SO.median(at.rows.map(x => x.A)), 0)}</div><div class="cap">${esc(t('tg.medianSub'))}</div></div></div>
          ${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('tg.lgAt'))}</span><span><i style="background:var(--q3)"></i>${esc(t('tg.lgBelow'))}</span><span>${esc(t('tg.lgAxis'))}</span></div>
          <p class="insight">${App.md(at.share < .55 ? 'tg.attLow' : at.share > .75 ? 'tg.attHigh' : 'tg.attOk', { s: `<b>${Fmt.pct(at.share, 0)}</b>`, c: `<b>${Fmt.num(at.corr, 2)}</b>` })} ${App.md(Math.abs(at.corr) < .2 ? 'tg.corrNone' : at.corr > 0 ? 'tg.corrPos' : 'tg.corrNeg')}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- payout curve and what the plan costs
  W.register('payout', {
    mount(slot, opts) {
      const def = { A0: State.a('A0'), pi0: State.a('pi0'), lambda: State.a('lambda'), Ac: State.a('Ac') };
      const st = Object.assign({ mm: false, V: State.a('varPay') }, def);
      function draw() {
        const p = { A0: st.A0, pi0: st.pi0, lambda: st.lambda, Ac: Math.max(1.01, st.Ac) };
        const cur = SO.payouts(p, { marginMult: st.mm, V: st.V }), base = SO.payouts(def, { V: State.a('varPay') });
        const width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), H = 210, x0 = 40, x1 = width - 8, X = a => x0 + (x1 - x0) * a / 1.6, ymax = SO.payoutF(1.6, p) * 1.05 || 1, Y = y => 8 + (1 - y / ymax) * (H - 36);
        let s = `<svg class="ch" viewBox="0 0 ${width} ${H}" role="img" aria-label="${esc(t('tg.payAria'))}">`;
        for (let g = 0; g <= ymax; g += .5) s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(g)}" y2="${Y(g)}"/><text x="${x0 - 6}" y="${Y(g) + 4}" text-anchor="end" class="sm">${Math.round(g * 100)}</text>`;
        [0, .5, 1, 1.5].forEach(a => { s += `<text x="${X(a)}" y="${H - 10}" text-anchor="middle" class="sm">${a * 100}</text>`; });
        let d = ''; for (let a = 0; a <= 1.6001; a += .005) { const y = SO.payoutF(a, p); d += (a ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Y(y).toFixed(1); }
        s += `<path d="${d}" fill="none" stroke="var(--ac)" stroke-width="2.2"/>`;
        cur.rows.forEach(x => { const a = Math.min(1.6, x.A); s += `<circle cx="${X(a).toFixed(1)}" cy="${Y(SO.payoutF(a, p)).toFixed(1)}" r="3" class="pt"/>`; });
        [[p.A0, 'tg.thr'], [1, 'tg.target'], [p.Ac, 'tg.cap']].forEach(([a, k]) => { s += `<line x1="${X(a)}" x2="${X(a)}" y1="${Y(0)}" y2="8" class="ax" stroke-dasharray="2 3"/><text x="${X(a) + (X(a) > width - 70 ? -3 : 3)}" y="18" class="sm"${X(a) > width - 70 ? ' text-anchor="end"' : ''}>${esc(t(k))}</text>`; });
        s += '</svg>';
        const sl = (k, min, max, step, fmt) => `<label for="po-${k}-${slot.dataset.i}">${esc(t('as.' + k))}</label><input id="po-${k}-${slot.dataset.i}" type="range" min="${min}" max="${max}" step="${step}" value="${st[k]}" data-k="${k}"><output>${fmt(st[k])}</output>`;
        const dPay = cur.pay - base.pay, top = cur.rows.slice().sort((a, b) => b.pay - a.pay).slice(0, opts.mode === 'full' ? 100 : 6);
        const table = `<div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('cu.seller'))}</th><th class="r">${esc(t('tg.att'))}</th><th class="r">P(A)</th>${st.mm ? `<th class="r">${esc(t('tg.mm'))}</th>` : ''}<th class="r">${esc(t('tg.payYtd'))}</th></tr></thead><tbody>${top.map(x => `<tr><td>${App.profLink('rep', x.rep, D.reps[x.rep].name)}</td><td class="r">${F.num('attain', { R: x.act, Q: x.bud })}</td><td class="r">${F.num('payout', Object.assign({ A: x.A }, p), Fmt.pct(x.f, 0), { noBadge: true })}</td>${st.mm ? `<td class="r">${Fmt.num(x.mm, 2)}×</td>` : ''}<td class="r">${Fmt.eurK(x.pay)}</td></tr>`).join('')}</tbody></table></div>`;
        slot.innerHTML = W.card({ title: t('tg.payTitle'), per: t('tg.payPer', { v: Fmt.eurK(st.V) }), chips: [W.chipLive(), W.chipAs()],
          body: `${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('tg.lgCurve'))}</span><span><i style="background:var(--ink3);border-radius:50%"></i>${esc(t('tg.lgReps'))}</span><span>${esc(t('tg.payAxis'))}</span></div>
            <div class="ctrl">${sl('A0', 0, .9, .05, v => Fmt.pct(v, 0))}${sl('pi0', 0, .8, .05, v => Fmt.pct(v, 0))}${sl('lambda', 1, 4, .1, v => Fmt.num(v, 1) + '×')}${sl('Ac', 1.05, 2, .05, v => Fmt.pct(v, 0))}${sl('varPay', 0, 60000, 500, v => Fmt.eurK(v))}</div>
            <label class="tog"><input type="checkbox" data-mm ${st.mm ? 'checked' : ''}> ${esc(t('tg.mmLabel'))}</label>
            <div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('tg.payTot'))}</span></div><div class="v">${Fmt.eurK(cur.pay)}</div><div class="cap">${esc(t('tg.payTotSub', { per: SO.label('ytd') }))}</div></div>
              <div class="fac kpi"><div class="k"><span>${esc(t('tg.cos'))}</span></div><div class="v">${F.num('cos', { base: cur.base, pay: cur.pay, trav: cur.travel, R: cur.net })}</div><div class="cap">${esc(t('tg.cosSub'))}</div></div>
              <div class="fac kpi"><div class="k"><span>${esc(t('tg.vsDefault'))}</span></div><div class="v ${dPay > 0 ? 'neg' : dPay < 0 ? 'pos' : ''}">${dPay >= 0 ? '+' : '−'}${Fmt.eurK(Math.abs(dPay))}</div><div class="cap">${esc(t('tg.vsDefaultSub', { d: Fmt.num((cur.cos - base.cos) * 100, 2) }))}</div></div></div>
            ${table}<p class="insight">${App.md('tg.payIns', { n: `<b>${Fmt.int(cur.rows.filter(x => x.A < p.A0).length)}</b>`, m: `<b>${Fmt.int(cur.rows.filter(x => x.A >= p.Ac).length)}</b>` })}</p>` });
        slot.querySelectorAll('[data-k]').forEach(r => r.addEventListener('input', () => { st[r.dataset.k === 'varPay' ? 'V' : r.dataset.k] = +r.value; if (r.dataset.k === 'varPay') st.varPay = +r.value; W.redraw(slot, draw, `[data-k="${r.dataset.k}"]`); }));
        slot.querySelector('[data-mm]').addEventListener('change', e => { st.mm = e.target.checked; W.redraw(slot, draw, '[data-mm]'); });
      }
      st.varPay = st.V;
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
