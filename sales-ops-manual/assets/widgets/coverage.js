/* Sales Ops Manual · chapter 6 and Studio Coverage: repYear, capacity, ramp, watering, response, territories. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const CL = ['A', 'B', 'C'];

  // ---------------------------------------------------------------- where a seller's year goes
  W.register('repYear', {
    mount(slot) {
      const role = SO.mainRole(), reps = D.reps.filter(r => r.role === role && r.left === null && r.hired <= 24);
      const ids = new Set(reps.map(r => r.id)), A = D.activities, tau = State.a('tau');
      let v = 0, th = 0; for (let i = 0; i < A.n; i++) { if (A.month[i] < 24 || A.type[i] === 1 || !ids.has(A.rep[i]) || A.cust[i] === 65535) continue; v += A.n_[i]; th += A.n_[i] * SO.theta(D.customers[A.cust[i]], D.reps[A.rep[i]].home); }
      const n = Math.max(1, reps.length), h = State.a('h'), cust = v * tau / n, drive = th / n, rest = Math.max(0, h - cust - drive), u = State.a('u');
      const parts = [['cust', cust, '--ac'], ['drive', drive, '--q4'], ['rest', rest, '--q2']];
      const width = W.width(slot), w = Math.min(720, width);
      let x = 0, s = `<svg class="ch" viewBox="0 0 ${w} 86" role="img" aria-label="${esc(t('cv.yearAria'))}">`;
      parts.forEach(([k, val, col]) => { const ww = val / h * w; s += `<rect x="${x.toFixed(1)}" y="16" width="${Math.max(0, ww - 1).toFixed(1)}" height="34" style="fill:var(${col})"/>`; if (ww > 60) s += `<text x="${(x + 8).toFixed(1)}" y="38" style="fill:var(${k === 'cust' ? '--paper' : '--ink'});font-weight:600">${Fmt.pct(val / h, 0)}</text>`; x += ww; });
      s += `<line x1="${u * w}" x2="${u * w}" y1="6" y2="60" class="ax" stroke-dasharray="3 2"/><text x="${u * w}" y="76" text-anchor="middle" class="sm">${esc(t('cv.uMark', { u: Fmt.pct(u, 0) }))}</text></svg>`;
      slot.innerHTML = `<figure class="dg">${s}<div class="legend">${parts.map(([k, val, col]) => `<span><i style="background:var(${col})"></i>${esc(t('cv.year.' + k))} ${Fmt.int(val)} h</span>`).join('')}</div>
        <figcaption>${App.md('cv.yearCap', { n: Fmt.int(n), role: t('role.' + role + '.pl'), h: Fmt.int(h), v: Fmt.int(v / n) })}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- how many sellers we need
  W.register('capacity', {
    mount(slot) {
      const base = SO.capacity();
      const st = { vis: base.by.map(b => Math.round(b.vNow * 2) / 2) };
      function draw() {
        const c = SO.capacity(st.vis), lost = c.head - c.neff;
        const rows = c.by.map(b => `<tr><td><b>${CL[b.k]}</b></td><td class="r">${Fmt.int(b.n)}</td><td class="r">${Fmt.num(b.vNow, 1)}</td><td class="r">${Fmt.num(b.theta, 2)} h</td><td class="r">${F.num('hReq', { V: b.n * b.vPlan, tau: c.tau, theta: b.theta })}</td></tr>`).join('');
        const sl = c.by.map(b => `<label for="cp-${b.k}-${slot.dataset.i}">${esc(t('cv.visitsFor', { k: CL[b.k] }))}</label><input id="cp-${b.k}-${slot.dataset.i}" type="range" min="0" max="36" step="0.5" value="${st.vis[b.k]}" data-v="${b.k}"><output>${Fmt.num(st.vis[b.k], 1)}</output>`).join('');
        const short = c.need - c.neff;
        slot.innerHTML = W.card({ title: t('cv.capTitle'), per: t('cv.capPer', { role: t('role.' + SO.mainRole() + '.pl') }), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="factors kpis"><div class="fac kpi"><div class="k"><span>${esc(t('cv.need'))}</span></div><div class="v">${F.num('nreps', { Hr: c.Hreq, h: State.a('h'), u: State.a('u') })}</div><div class="cap">${esc(t('cv.needSub', { h: Fmt.int(c.Hreq) }))}</div></div>
            <div class="fac kpi"><div class="k"><span>${esc(t('cv.head'))}</span></div><div class="v">${Fmt.int(c.head)}</div><div class="cap">${esc(t('cv.headSub', { n: c.newOnes }))}</div></div>
            <div class="fac kpi"><div class="k"><span>${esc(t('cv.neff'))}</span></div><div class="v">${F.num('neff', { n: c.head, lost })}</div><div class="cap">${esc(t('cv.neffSub', { l: Fmt.num(lost, 1) }))}</div></div>
            <div class="fac kpi"><div class="k"><span>${esc(t(short > 0 ? 'cv.short' : 'cv.spare'))}</span></div><div class="v ${short > 0 ? 'neg' : ''}">${Fmt.num(Math.abs(short), 1)}</div><div class="cap">${esc(t('cv.shortSub'))}</div></div></div>
            <div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('cv.class'))}</th><th class="r">${esc(t('cu.cust'))}</th><th class="r">${esc(t('cv.visitsNow'))}</th><th class="r">θ</th><th class="r">${esc(t('cv.hours'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
            <div class="ctrl">${sl}</div>
            <p class="insight">${App.md(short > 0 ? 'cv.capInsShort' : 'cv.capInsSpare', { need: `<b>${Fmt.num(c.need, 1)}</b>`, neff: `<b>${Fmt.num(c.neff, 1)}</b>`, d: `<b>${Fmt.num(Math.abs(short), 1)}</b>` })}</p>` });
        slot.querySelectorAll('[data-v]').forEach(r => r.addEventListener('input', () => { st.vis[+r.dataset.v] = +r.value; W.redraw(slot, draw, `[data-v="${r.dataset.v}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- ramp-up curve and the hiring date
  W.register('ramp', {
    mount(slot) {
      const st = { hire: 3 };
      function draw() {
        const tau = State.a('rampTau'), rp = SO.ramp(), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), Hh = 220, x0 = 34, x1 = width - 10, Tm = 24;
        const X = m => x0 + (x1 - x0) * m / Tm, Y = v => 10 + (1 - Math.min(1.2, v) / 1.2) * (Hh - 40);
        let s = `<svg class="ch" viewBox="0 0 ${width} ${Hh}" role="img" aria-label="${esc(t('cv.rampAria'))}">`;
        [0, .2, .4, .6, .8, 1].forEach(g => { s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(g)}" y2="${Y(g)}"/><text x="${x0 - 6}" y="${Y(g) + 4}" text-anchor="end" class="sm">${g * 100}</text>`; });
        [0, 6, 12, 18, 24].forEach(m => { s += `<text x="${X(m)}" y="${Hh - 12}" text-anchor="middle" class="sm">${m}</text>`; });
        let area = `M${X(0)} ${Y(1)}`, line = '';
        for (let m = 0; m <= Tm; m += .25) { const y = Y(1 - Math.exp(-m / tau)); line += (m ? 'L' : 'M') + X(m).toFixed(1) + ' ' + y.toFixed(1); }
        for (let m = 12; m >= 0; m -= .25) area += ` L${X(m).toFixed(1)} ${Y(1 - Math.exp(-m / tau)).toFixed(1)}`;
        s += `<path d="${area} L${X(12)} ${Y(1)} Z" style="fill:var(--neg);opacity:.14"/><path d="${line}" fill="none" stroke="var(--ac)" stroke-width="2"/>`;
        // measured: new sellers in the demo, own activity vs the median experienced colleague
        rp.curves.forEach(cv => cv.curve.forEach(([m, y]) => { if (m <= Tm) s += `<circle cx="${X(m)}" cy="${Y(y)}" r="2.6" class="pt"/>`; }));
        s += `<text x="${X(12) - 6}" y="${Y(1) + 18}" text-anchor="end" class="lbl neg">${esc(t('cv.lostLbl', { m: Fmt.num(SO.rampLoss(tau, 12), 1) }))}</text></svg>`;
        // hiring date: capacity delivered in the plan year (Jan–Dec) by a hire in month st.hire (0 = January)
        const deliv = 12 - st.hire - SO.rampLoss(tau, 12 - st.hire), o = SO.objective({ per: 'l12' }), perFte = o.fte ? o.gm / o.fte : 0;
        const lost = 12 - deliv;
        slot.innerHTML = W.card({ title: t('cv.rampTitle'), per: t('cv.rampPer', { tau: Fmt.num(tau, 1) }), chips: [W.chipLive(), W.chipAs()],
          body: `${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('cv.rampModel'))}</span><span><i style="background:var(--ink3);border-radius:50%"></i>${esc(t('cv.rampData', { n: rp.curves.length }))}</span><span><i style="background:var(--neg);opacity:.3"></i>${esc(t('cv.rampLost'))}</span></div>
            <div class="ctrl"><label for="rm-${slot.dataset.i}">${esc(t('cv.hireMonth'))}</label><input id="rm-${slot.dataset.i}" type="range" min="0" max="11" step="1" value="${st.hire}" data-h><output>${esc(Fmt.mon(25 + st.hire))}</output></div>
            <p class="insight">${App.md('cv.rampIns', { d: `<b>${Fmt.num(deliv, 1)}</b>`, l: F.num('rampLoss', { T: 12 - st.hire, tau }, Fmt.num(lost - st.hire, 1)), e: `<b>${Fmt.eurK(perFte / 12 * (12 - st.hire - deliv))}</b>`, m: F.num('rampTime', { med: rp.med, n: rp.n }) })}</p>` });
        const r = slot.querySelector('[data-h]'); r.addEventListener('input', () => { st.hire = +r.value; W.redraw(slot, draw, '[data-h]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- the watering rule (three plants)
  W.register('watering', {
    mount(slot) {
      const vp = SO.visitPlan(), n = vp.rows.length || 1, ok = n - vp.over - vp.under - vp.digital;
      const plant = (k, x) => {
        const leaf = k === 0 ? 'M0 0 q -14 6 -22 20' : k === 1 ? 'M0 0 q -20 -6 -28 -22' : 'M0 0 q -18 8 -24 28';
        const leaf2 = k === 0 ? 'M0 -8 q 12 6 18 20' : k === 1 ? 'M0 -12 q 20 -8 28 -24' : 'M0 -10 q 18 10 22 30';
        const stem = k === 0 ? 'M0 40 q 2 -24 14 -40' : 'M0 40 V-28';
        return `<g transform="translate(${x} 70)"><path d="M-26 40 H26 L20 70 H-20 Z" class="pot"/><path d="${stem}" class="stem"/><g transform="translate(${k === 0 ? 10 : 0} ${k === 0 ? -6 : -8})"><path d="${leaf}" class="leaf${k === 1 ? ' on' : ''}"/><path d="${leaf2}" class="leaf${k === 1 ? ' on' : ''}"/></g>
          ${k === 2 ? '<path d="M-40 70 q 40 18 80 0" class="puddle"/>' : ''}${k > 0 ? `<g class="drops">${[0, 1, 2, 3].slice(0, k === 2 ? 4 : 2).map(i => `<path d="M${-12 + i * 9} -64 q -3 7 0 10 q 3 -3 0 -10z"/>`).join('')}</g>` : ''}</g>`;
      };
      const share = [vp.under + vp.digital * 0, ok, vp.over].map(x => x / n);
      let s = `<svg viewBox="0 0 600 190" class="water" role="img" aria-label="${esc(t('cv.waterAria'))}">`;
      [0, 1, 2].forEach(k => { const x = 100 + k * 200; s += plant(k, x) + `<text x="${x}" y="164" text-anchor="middle" class="lbl">${esc(t('cv.water.' + k))}</text><text x="${x}" y="182" text-anchor="middle" class="sm">${esc(t('cv.waterN', { p: Fmt.pct(share[k], 0) }))}</text>`; });
      s += '</svg>';
      slot.innerHTML = `<figure class="dg">${s}<figcaption>${App.md('cv.waterCap', { d: Fmt.int(vp.digital), n: Fmt.int(n) })}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- response curve and optimal visits
  W.register('response', {
    mount(slot, opts) {
      const st = { k: 0, c: null, basis: 'full', n: opts.mode === 'full' ? 25 : 0 };
      function typical(k) {
        const vp = SO.visitPlan(), abc = SO.abc(), rows = vp.rows.filter(r => abc.cls[r.id] === k);
        const med = key => SO.median(rows.map(r => r[key])) || 0;
        return { a: med('a'), m: med('m'), c: med('cost'), v: med('v'), th: med('th'), n: rows.length };
      }
      function draw() {
        const rsp = SO.response(), ty = typical(st.k), marg0 = State.a('cTravel'), c = st.c != null ? st.c : st.basis === 'full' ? ty.c : marg0, b = rsp.b, m = ty.m, a = ty.a;
        const vs = SO.vStarOf(a, b, m, c), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), Hh = 230, x0 = 62, x1 = width - 10, vmax = 30;
        const marg = v => m * a * (1 - Math.exp(-b * v)), cost = v => c * v, ymax0 = Math.max(marg(vmax), cost(Math.min(vmax, ty.v * 1.2 + 4))) * 1.1 || 1;
        const p10 = Math.pow(10, Math.floor(Math.log10(ymax0 / 4))), stp = [1, 2, 2.5, 5, 10].map(x => x * p10).find(x => x * 4 >= ymax0), ymax = stp * 4;
        const X = v => x0 + (x1 - x0) * v / vmax, Y = y => 10 + (1 - y / ymax) * (Hh - 40);
        let s = `<svg class="ch" viewBox="0 0 ${width} ${Hh}" role="img" aria-label="${esc(t('cv.respAria'))}">`;
        for (let g = 0; g <= 4; g++) { const y = ymax * g / 4; s += `<line class="gr" x1="${x0}" x2="${x1}" y1="${Y(y)}" y2="${Y(y)}"/><text x="${x0 - 6}" y="${Y(y) + 4}" text-anchor="end" class="sm">${esc(Fmt.eurK(y))}</text>`; }
        [0, 5, 10, 15, 20, 25, 30].forEach(v => { s += `<text x="${X(v)}" y="${Hh - 12}" text-anchor="middle" class="sm">${v}</text>`; });
        const path = f => { let p = ''; for (let v = 0; v <= vmax; v += .25) p += (v ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(Math.max(0, Math.min(ymax, f(v)))).toFixed(1); return p; };
        s += `<path d="${path(marg)}" fill="none" stroke="var(--ac)" stroke-width="2"/><path d="${path(cost)}" fill="none" stroke="var(--q4)" stroke-width="2" stroke-dasharray="5 3"/><path d="${path(v => marg(v) - cost(v))}" fill="none" stroke="var(--accent)" stroke-width="2.2"/>`;
        s += `<line x1="${X(vs)}" x2="${X(vs)}" y1="${Y(0)}" y2="${Y(marg(vs) - cost(vs))}" class="ax" stroke-dasharray="3 2"/><circle cx="${X(vs)}" cy="${Y(Math.max(0, marg(vs) - cost(vs)))}" r="4.5" fill="var(--accent)"/><text x="${X(vs) + (X(vs) > width - 90 ? -6 : 6)}" y="${Y(Math.max(0, marg(vs) - cost(vs))) - 8}" class="lbl"${X(vs) > width - 90 ? ' text-anchor="end"' : ''}>v* = ${esc(Fmt.num(vs, 1))}</text>`;
        s += `<line x1="${X(ty.v)}" x2="${X(ty.v)}" y1="${Y(0)}" y2="${Y(ymax)}" class="ax" stroke-dasharray="1 3"/><text x="${X(ty.v) + 4}" y="${Y(ymax) + 12}" class="sm">${esc(t('cv.today', { v: Fmt.num(ty.v, 1) }))}</text></svg>`;
        const vp = SO.visitPlan();
        const est = rsp.est ? App.md('cv.bEst', { b: F.num('response', { b, v: ty.v }, Fmt.num(b, 3)), n: Fmt.int(rsp.n), c: Fmt.int(rsp.customers) }) : App.md('cv.bAs', { b: `<b>${Fmt.num(b, 2)}</b>` });
        const sel = `<div class="seg" role="group" aria-label="${esc(t('cv.class'))}">${[0, 1, 2].map(k => `<button type="button" data-k="${k}" aria-pressed="${st.k === k}">${esc(t('cv.classN', { k: CL[k] }))}</button>`).join('')}</div>`;
        const basis = marg0 > 0 ? `<div class="seg" role="group" aria-label="${esc(t('cv.basis'))}"><button type="button" data-b="full" aria-pressed="${st.basis === 'full'}">${esc(t('cv.basisFull'))}</button><button type="button" data-b="marg" aria-pressed="${st.basis === 'marg'}">${esc(t('cv.basisMarg'))}</button></div>` : '';
        let table = '';
        if (st.n) {
          const top = vp.rows.slice().sort((x, y) => Math.abs((y.v - y.vs) * (State.a('tau') + y.th)) - Math.abs((x.v - x.vs) * (State.a('tau') + x.th))).slice(0, st.n);
          table = `<div class="dr-t" style="margin-top:14px">${esc(t('cv.realloc'))}</div><div class="tscroll"><table class="tbl"><thead><tr><th>${esc(t('cu.customer'))}</th><th class="r">${esc(t('cv.visitsNow'))}</th><th class="r">v*</th><th class="r">${esc(t('cv.hoursDelta'))}</th></tr></thead><tbody>${top.map(r => `<tr><td>${App.profLink('cust', r.id, D.customers[r.id].name)}</td><td class="r">${Fmt.num(r.v, 0)}</td><td class="r">${F.num('vStar', { a: r.a, b, m: r.m, c: r.cost }, Fmt.num(r.vs, 1))}</td><td class="r ${r.vs > r.v ? '' : 'pos'}">${Fmt.num((r.vs - r.v) * (State.a('tau') + r.th), 0)} h</td></tr>`).join('')}</tbody></table></div>`;
        }
        slot.innerHTML = W.card({ title: t('cv.respTitle'), per: t('cv.respPer', { n: Fmt.int(ty.n) }), chips: [W.chipLive(), W.chipAs(), sel],
          body: `${basis ? `<div class="bd-top"><span class="mut">${esc(t('cv.basis'))}</span>${basis}</div>` : ''}${s}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('cv.lgMargin'))}</span><span><i style="background:var(--q4)"></i>${esc(t('cv.lgCost'))}</span><span><i style="background:var(--accent)"></i>${esc(t('cv.lgContrib'))}</span></div>
            <table class="kv"><tbody><tr><td>${esc(t('cv.a'))}</td><td>${Fmt.eurK(a)}</td></tr><tr><td>${esc(t('cv.m'))}</td><td>${Fmt.pct(m, 0)}</td></tr><tr><td>${esc(t('cv.c'))}</td><td>${st.basis === 'full' && st.c == null ? F.num('cVisit', { rc: State.a('repCost'), h: State.a('h'), u: State.a('u'), tau: State.a('tau'), theta: ty.th, ct: State.a('cTravel') }, Fmt.eur(c)) : esc(Fmt.eur(c))}</td></tr><tr><td>v*</td><td>${F.num('vStar', { a, b, m, c })}</td></tr></tbody></table>
            <p class="cap">${est}${st.basis === 'marg' ? ' ' + esc(t('cv.basisNote')) : ''}</p>
            <div class="ctrl"><label for="rs-c-${slot.dataset.i}">${esc(t('cv.costSl'))}</label><input id="rs-c-${slot.dataset.i}" type="range" min="1" max="${Math.round(ty.c * 3)}" step="1" value="${Math.round(c)}" data-c><output>${Fmt.eur(c)}</output></div>
            <p class="insight">${App.md('cv.respIns', { over: `<b>${Fmt.int(vp.over)}</b>`, under: `<b>${Fmt.int(vp.under)}</b>`, dig: `<b>${Fmt.int(vp.digital)}</b>`, n: Fmt.int(vp.rows.length), h: `<b>${Fmt.int(vp.hNow)}</b>`, h2: `<b>${Fmt.int(vp.hOpt)}</b>` })}</p>${table}` });
        slot.querySelectorAll('[data-k]').forEach(x => x.addEventListener('click', () => { st.k = +x.dataset.k; st.c = null; W.redraw(slot, draw, `[data-k="${st.k}"]`); }));
        slot.querySelectorAll('[data-b]').forEach(x => x.addEventListener('click', () => { st.basis = x.dataset.b; st.c = null; W.redraw(slot, draw, `[data-b="${st.basis}"]`); }));
        const cs = slot.querySelector('[data-c]'); cs.addEventListener('input', () => { st.c = +cs.value; W.redraw(slot, draw, '[data-c]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- hex territories: balance potential and workload
  W.register('territories', {
    mount(slot, opts) {
      const full = opts.mode === 'full', T = SO.terrBase();
      const st = { own: SO.terrSaved() || Int16Array.from(T.owner), sel: -1 };
      function shades(own) {
        // colour territories so that neighbours differ (greedy over the territory adjacency)
        const nR = T.reps.length, adj = Array.from({ length: nR }, () => new Set());
        own.forEach((r, k) => { if (r < 0) return; T.nb[k].forEach(j => { const r2 = own[j]; if (r2 >= 0 && r2 !== r) adj[r].add(r2); }); });
        const pal = ['--q1', '--q2', '--q3', '--q4', '--q5'], col = new Array(nR);
        for (let r = 0; r < nR; r++) { const used = new Set([...adj[r]].map(j => col[j]).filter(Boolean)); col[r] = pal.find(p => !used.has(p)) || pal[r % pal.length]; }
        return col;
      }
      function draw() {
        const g = D.geo, ev = SO.terrEval(st.own), col = shades(st.own), vb = [g.viewBox[0] - 6, g.viewBox[1] - 6, g.viewBox[2] + 12, g.viewBox[3] + 12];
        let s = `<svg viewBox="${vb.join(' ')}" class="terr" role="group" aria-label="${esc(t('cv.terrAria'))}">`;
        g.cells.forEach(c => { const r = st.own[c.id]; const cls = r < 0 ? 'none' : r === st.sel ? 'sel' : ''; s += `<polygon points="${SOGeo.hexPoints(c, g.hexR, .4)}" data-cell="${c.id}" class="${cls}" style="${r >= 0 && r !== st.sel ? `fill:var(${col[r]})` : ''}"${full ? ' role="button" tabindex="-1"' : ''}/>`; });
        // territory borders
        g.cells.forEach(c => T.nb[c.id].forEach(j => { if (j < c.id || st.own[j] === st.own[c.id]) return; const o = g.cells[j], mx = (c.x + o.x) / 2, my = (c.y + o.y) / 2, dx = o.y - c.y, dy = c.x - o.x, l = Math.hypot(dx, dy) || 1, k = g.hexR * .58; s += `<line x1="${(mx + dx / l * k).toFixed(1)}" y1="${(my + dy / l * k).toFixed(1)}" x2="${(mx - dx / l * k).toFixed(1)}" y2="${(my - dy / l * k).toFixed(1)}" class="bd"/>`; }));
        T.reps.forEach((r, i) => { const h = g.cells[r.home]; if (h) s += `<circle cx="${h.x}" cy="${h.y}" r="2.2" class="home${i === st.sel ? ' on' : ''}"/>`; });
        s += '</svg>';
        const nR = T.reps.length, mO = ev.Om.reduce((a, b) => a + b, 0) / nR, mH = ev.H.reduce((a, b) => a + b, 0) / nR;
        const sd = (a, mu) => Math.sqrt(Array.from(a).reduce((x, y) => x + (y - mu) * (y - mu), 0) / a.length);
        const kpi = `<div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('cv.cvO'))}</span></div><div class="v ${ev.cvO > State.a('cvTarget') ? 'neg' : 'pos'}">${F.num('cvOmega', { sd: sd(ev.Om, mO), mu: mO })}</div><div class="cap">${esc(t('cv.target', { t: Fmt.pct(State.a('cvTarget'), 0) }))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('cv.cvH'))}</span></div><div class="v ${ev.cvH > State.a('cvTarget') ? 'neg' : 'pos'}">${F.num('cvH', { sd: sd(ev.H, mH), mu: mH })}</div><div class="cap">${esc(t('cv.target', { t: Fmt.pct(State.a('cvTarget'), 0) }))}</div></div>
          <div class="fac kpi"><div class="k"><span>${esc(t('cv.disrupt'))}</span></div><div class="v ${ev.D > 1 - State.a('keepShare') ? 'neg' : ''}">${F.num('disrupt', { k: ev.moved, n: ev.total })}</div><div class="cap">${esc(t('cv.dMax', { d: Fmt.pct(1 - State.a('keepShare'), 0) }))}</div></div></div>`;
        // bars per territory (potential and workload, relative to the average)
        const order = T.reps.map((r, i) => i).sort((a, b) => ev.Om[b] - ev.Om[a]);
        const mxO = Math.max(...ev.Om) || 1, mxH = Math.max(...ev.H) || 1;
        const bars = order.slice(0, full ? nR : 12).map(i => `<tr class="${i === st.sel ? 'on' : ''}"><td><button type="button" class="plink" data-sel="${i}">${esc(T.reps[i].name)}</button></td><td class="bar"><span class="b1" style="width:${(ev.Om[i] / mxO * 100).toFixed(1)}%"></span><span class="b0" style="left:${(mO / mxO * 100).toFixed(1)}%"></span></td><td class="r">${F.num('omegaR', { W: ev.Om[i] })}</td><td class="bar"><span class="b1 h" style="width:${(ev.H[i] / mxH * 100).toFixed(1)}%"></span><span class="b0" style="left:${(mH / mxH * 100).toFixed(1)}%"></span></td><td class="r">${F.num('hR', { H: ev.H[i] })}</td></tr>`).join('');
        slot.innerHTML = W.card({ title: t('cv.terrTitle'), per: t('cv.terrPer', { n: nR, role: t('role.' + T.role + '.pl') }), chips: [W.chipLive(), W.chipAs()],
          body: `${kpi}<div class="terrwrap"><div class="dgw">${s}</div><div><div class="acts"><button type="button" class="ib pri" data-bal>${esc(t('cv.balance'))}</button><button type="button" class="ib" data-rs>${esc(t('cv.resetMap'))}</button></div>
            <p class="cap">${esc(t(full ? 'cv.terrHowFull' : 'cv.terrHow', { d: Fmt.pct(1 - State.a('keepShare'), 0) }))}</p>${st.sel >= 0 ? `<p class="cap"><b>${App.profLink('rep', T.reps[st.sel].id, T.reps[st.sel].name)}</b> · ${esc(t('cv.selHint'))}</p>` : ''}</div></div>
            <div class="tscroll"><table class="tbl bd terrt"><thead><tr><th>${esc(t('cu.seller'))}</th><th class="bar">${esc(t('cv.pot'))}</th><th class="r">Ω</th><th class="bar">${esc(t('cv.work'))}</th><th class="r">H</th></tr></thead><tbody>${bars}</tbody></table></div>
            <p class="insight" aria-live="polite">${App.md(st.note || 'cv.terrIns', { o: Fmt.pct(ev.cvO, 0), h: Fmt.pct(ev.cvH, 0), d: Fmt.pct(ev.D, 0) })}</p>` });
        slot.querySelector('[data-bal]').addEventListener('click', () => {
          const before = SO.terrEval(st.own), res = SO.terrBalance(st.own, 400); st.own = res.owner; const after = SO.terrEval(st.own);
          st.note = null; save(); App.toast(t('cv.balanced', { n: res.steps, o0: Fmt.pct(before.cvO, 0), o1: Fmt.pct(after.cvO, 0), h0: Fmt.pct(before.cvH, 0), h1: Fmt.pct(after.cvH, 0) })); W.redraw(slot, draw, '[data-bal]');
        });
        slot.querySelector('[data-rs]').addEventListener('click', () => { st.own = Int16Array.from(T.owner); st.sel = -1; State.LS.del('terr.' + State.preset); W.redraw(slot, draw, '[data-rs]'); });
        slot.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => { st.sel = +b.dataset.sel === st.sel ? -1 : +b.dataset.sel; W.redraw(slot, draw); }));
        if (full) slot.querySelectorAll('[data-cell]').forEach(p => p.addEventListener('click', () => {
          const k = +p.dataset.cell, r = st.own[k];
          if (st.sel < 0 || r < 0) { st.sel = r; W.redraw(slot, draw); return; }
          if (r === st.sel) return;
          // a cell joins the selected territory only if it touches it
          if (!T.nb[k].some(j => st.own[j] === st.sel)) { App.toast(t('cv.notAdjacent')); return; }
          if (st.own.filter(x => x === r).length <= 1) { App.toast(t('cv.lastCell')); return; }
          st.own[k] = st.sel; save(); W.redraw(slot, draw);
        }));
      }
      function save() { State.LS.set('terr.' + State.preset, Array.from(st.own)); }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
