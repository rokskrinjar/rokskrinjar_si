/* Sales Ops Manual · chapter 5 and Studio Customers: pyramid, lorenz, glasses, wallet, atRisk (heartbeat + list), cohorts,
   clv, rfm. All numbers from SO; every derived number opens its formula. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const CL = ['A', 'B', 'C'];
  const valUnit = () => State.preset === 'saas' ? 'ARR' : t('cu.rev12');

  // ---------------------------------------------------------------- the ABC pyramid
  W.register('pyramid', {
    mount(slot) {
      const a = SO.abc(), N = a.N, w = 420, h = 230, top = 10, rowH = 70;
      let s = `<svg viewBox="0 0 ${w + 260} ${h}" class="pyr" role="img" aria-label="${esc(t('cu.pyrAria'))}">`;
      // layers from the top: A (narrow), B, C (wide)
      [0, 1, 2].forEach(k => {
        const y0 = top + k * (rowH + 4), y1 = y0 + rowH, half = q => 30 + (w / 2 - 30) * q, q0 = k / 3, q1 = (k + 1) / 3;
        const pts = [[w / 2 - half(q0), y0], [w / 2 + half(q0), y0], [w / 2 + half(q1), y1], [w / 2 - half(q1), y1]].map(p => p.join(',')).join(' ');
        s += `<polygon points="${pts}" class="pl p${k}"/><text x="${w / 2}" y="${y0 + rowH / 2 + 8}" text-anchor="middle" class="big p${k}">${CL[k]}</text>`;
        s += `<g role="button" tabindex="0" data-f="abc" data-in="${esc(JSON.stringify({ k: a.n[k], n: N }))}"><text x="${w + 14}" y="${y0 + 26}" class="lbl">${esc(t('cu.pyr.' + k, { c: Fmt.pct(a.n[k] / N, 0), r: Fmt.pct(a.rev[k] / a.tot, 0) }))}</text>
          <text x="${w + 14}" y="${y0 + 44}" class="sm">${esc(t('cu.pyrN', { n: Fmt.int(a.n[k]) }))}</text></g>`;
      });
      s += '</svg>';
      slot.innerHTML = `<figure class="dg">${s}<figcaption>${App.md('cu.pyrCap', { a: Fmt.pct(a.n[0] / N, 0), r: Fmt.pct(a.rev[0] / a.tot, 0) })}</figcaption><div class="pick"><p>${App.md('cu.abcHow.' + State.preset)}</p></div></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- Lorenz curve and Gini
  W.register('lorenz', {
    mount(slot) {
      const a = SO.abc(), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), sz = Math.min(width, 520), pad = 34, S = sz - pad - 10;
      const X = x => pad + x * S, Y = y => 10 + (1 - y) * S;
      let s = `<svg class="ch" viewBox="0 0 ${sz} ${sz + 18}" role="img" aria-label="${esc(t('cu.lorAria'))}" style="max-width:${sz}px">`;
      [0, .2, .4, .6, .8, 1].forEach(g => { s += `<line class="gr" x1="${X(0)}" x2="${X(1)}" y1="${Y(g)}" y2="${Y(g)}"/><text x="${pad - 6}" y="${Y(g) + 4}" text-anchor="end" class="sm">${g * 100}</text><text x="${X(g)}" y="${sz + 12}" text-anchor="middle" class="sm">${g * 100}</text>`; });
      s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" class="ax" stroke-dasharray="4 3"/>`;
      // curve: customers ranked from the largest, cumulative revenue (the "80/20" view)
      let cum = 0, d = `M${X(0)} ${Y(0)}`; const N = a.ids.length, v = SO.custValue(), step = Math.max(1, Math.floor(N / 300));
      const cut = [null, null];
      a.ids.forEach((c, i) => { cum += v[c]; const y = cum / a.tot; if (cut[0] === null && y >= .8) cut[0] = (i + 1) / N; if (cut[1] === null && y >= .95) cut[1] = (i + 1) / N; if (i % step === 0 || i === N - 1) d += ` L${X((i + 1) / N).toFixed(1)} ${Y(y).toFixed(1)}`; });
      s += `<path d="${d}" fill="none" stroke="var(--ac)" stroke-width="2.2"/>`;
      cut.forEach((x, k) => { if (x == null) return; s += `<line x1="${X(x)}" x2="${X(x)}" y1="${Y(0)}" y2="${Y(k ? .95 : .8)}" class="ax" stroke-dasharray="2 3"/><text x="${X(x) + 4}" y="${Y(0) - 6}" class="lbl">${CL[k]} | ${CL[k + 1]}</text>`; });
      s += `<circle cx="${X(.2)}" cy="${Y(a.top20)}" r="4" fill="var(--ac)"/><text x="${X(.2) + 8}" y="${Y(a.top20) + 16}" class="lbl">${esc(t('cu.top20', { r: Fmt.pct(a.top20, 0) }))}</text></svg>`;
      const area = (1 - a.G) / 2;
      slot.innerHTML = W.card({ title: t('cu.lorTitle'), per: State.preset === 'saas' ? t('cu.perArr', { m: Fmt.month(35) }) : SO.label('l12'), chips: [W.chipLive()],
        body: `<div class="lor">${s}<div class="side"><div class="big">${F.num('gini', { A: area, n: a.N }, Fmt.num(a.G, 2))}</div><div class="cap">${esc(t('cu.gini'))}</div>
          <table class="kv"><tbody>${[0, 1, 2].map(k => `<tr><td>${CL[k]} · ${F.num('abc', { k: a.n[k], n: a.N }, Fmt.int(a.n[k]))} ${esc(t('cu.cust'))}</td><td>${Fmt.pct(a.rev[k] / a.tot, 0)}</td></tr>`).join('')}</tbody></table></div></div>
          <div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('cu.lorCum'))}</span><span><i class="pl"></i>${esc(t('cu.lorEq'))}</span><span>${esc(t('cu.lorAxis'))}</span></div>
          <p class="insight">${App.md('cu.lorIns', { g: `<b>${Fmt.num(a.G, 2)}</b>`, a: `<b>${Fmt.pct(a.n[0] / a.N, 0)}</b>`, c: `<b>${Fmt.int(a.n[2])}</b>` })}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- three real glasses
  W.register('glasses', {
    mount(slot) {
      const g = SO.glasses(), P = State.preset;
      const glass = (r, i) => {
        const c = D.customers[r.id], H = 120, fill = Math.min(1, r.sow);
        const svg = `<svg viewBox="0 0 100 150" class="glass" aria-hidden="true"><path d="M14 12 L24 140 H76 L86 12" class="gl"/><clipPath id="gc${i}-${slot.dataset.i}"><path d="M14 12 L24 140 H76 L86 12 Z"/></clipPath><rect x="0" y="${140 - H * fill}" width="100" height="${H * fill}" class="gf" clip-path="url(#gc${i}-${slot.dataset.i})"/><line x1="10" x2="90" y1="${140 - H * fill}" y2="${140 - H * fill}" class="gline"/></svg>`;
        return `<div class="gcell">${svg}<div class="gv">${F.num('sow', { R: r.R, W: r.W })}</div><div class="gn">${App.profLink('cust', r.id, c.name)}</div>
          <div class="cap">${esc(t('seg.' + P + '.' + D.segments[c.segment]))} · ${esc(t('size.' + c.size))}</div>
          <table class="kv"><tbody><tr><td>${esc(t('cu.potential'))}</td><td>${F.num('wallet', { beta: r.beta, X: r.X }, Fmt.eurK(r.W))}</td></tr><tr><td>${esc(t('cu.ours'))}</td><td>${Fmt.eurK(r.R)}</td></tr><tr><td>${esc(t('cu.gap'))}</td><td>${F.num('gap', { W: r.W, R: r.R })}</td></tr></tbody></table>
          <div class="cap">${esc(t('cu.glassWord.' + i))}</div></div>`;
      };
      slot.innerHTML = `<figure class="dg"><div class="glasses">${g.map(glass).join('')}</div><figcaption>${esc(t('cu.glassCap', { driver: t('cu.driver.' + (D.customers[g[0].id].driver || 'units')) }))}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- wallet gaps by seller and the biggest gaps
  W.register('wallet', {
    mount(slot, opts) {
      const st = { all: false };
      function draw() {
        const w = SO.wallet(), reps = w.byRep.slice(0, opts.mode === 'full' ? 20 : 10), mx = Math.max(...reps.map(r => r.W), 1);
        const bars = reps.map(r => `<div class="row wrow"><span>${App.profLink('rep', r.rep, D.reps[r.rep].name)}</span><span class="bar"><i style="width:${(r.R / mx * 100).toFixed(1)}%;background:var(--ac)"></i><i style="width:${(r.gap / mx * 100).toFixed(1)}%;background:transparent;box-shadow:inset 0 0 0 1px var(--ink3)"></i></span><span class="v">${F.num('gap', { W: r.W, R: r.R })}</span></div>`).join('');
        const top = w.rows.slice().sort((a, b) => b.gap - a.gap).slice(0, st.all ? 50 : 8);
        const list = `<table class="tbl"><thead><tr><th>${esc(t('cu.customer'))}</th><th>${esc(t('cu.seller'))}</th><th class="r">${esc(t('cu.sow'))}</th><th class="r">${esc(t('cu.gap'))}</th></tr></thead><tbody>${top.map(r => `<tr><td>${App.profLink('cust', r.id, D.customers[r.id].name)}</td><td>${D.reps[r.rep] ? App.profLink('rep', r.rep, D.reps[r.rep].name) : '–'}</td><td class="r">${F.num('sow', { R: r.R, W: r.W })}</td><td class="r">${F.num('gap', { W: r.W, R: r.R })}</td></tr>`).join('')}</tbody></table>`;
        slot.innerHTML = W.card({ title: t('cu.walletTitle'), per: t('cu.walletPer', { sow: Fmt.pct(w.sow, 0), gap: Fmt.eurK(w.gap) }), chips: [W.chipLive()],
          body: `<div class="dr-t">${esc(t('cu.bySeller'))}</div><div class="bars-h">${bars}</div>
            <div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('cu.ours'))}</span><span><i class="pl"></i>${esc(t('cu.gap'))}</span></div>
            <div class="dr-t" style="margin-top:16px">${esc(t('cu.biggestGaps'))}</div><div class="tscroll">${list}</div>
            ${opts.mode === 'full' ? `<div class="acts"><button type="button" class="ib" data-more>${esc(t(st.all ? 'bd.top' : 'cu.show50'))}</button></div>` : ''}
            <p class="insight">${App.md('cu.walletIns', { r: App.profLink('rep', w.byRep[0].rep, D.reps[w.byRep[0].rep].name), g: `<b>${Fmt.eurK(w.byRep[0].gap)}</b>` })}</p>` });
        const m = slot.querySelector('[data-more]'); if (m) m.addEventListener('click', () => { st.all = !st.all; W.redraw(slot, draw, '[data-more]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  const nextRenew = r => { if (r == null) return '–'; let m = r; while (m <= 35) m += 12; return m - 35; };
  // ---------------------------------------------------------------- heartbeat + at-risk list with the κ slider
  W.register('atRisk', {
    mount(slot, opts) {
      const saas = State.preset === 'saas';
      const st = { k: saas ? State.a('uRisk') : State.a('kappa'), n: opts.mode === 'full' ? 40 : 8 };
      function beats() {
        const hb = SO.heartbeats(), width = W.width(slot) - (W.width(slot) < 520 ? 28 : 40), lab = width < 520 ? 0 : 150, x0 = lab, x1 = width - 8;
        if (hb.saas) {
          const rows = hb.list.map((b, i) => { const c = D.customers[b.id], u = b.usage, n = u.length, X = j => x0 + (x1 - x0) * j / (n - 1), Y = v => 52 - Math.min(1.1, v) * 40, top = i * 82 + (lab ? 0 : 16);
            let p = ''; u.forEach((v, j) => { p += (j ? 'L' : 'M') + X(j).toFixed(1) + ' ' + (top + Y(v)).toFixed(1); });
            const now = (u[n - 1] + u[n - 2] + u[n - 3]) / 3, risk = now < st.k;
            return `${lab ? `<text x="0" y="${top + 26}" class="lbl">${esc(c.name.slice(0, 22))}</text><text x="0" y="${top + 42}" class="sm">${esc(t('cu.usageNow', { u: Fmt.pct(now, 0) }))}</text>` : `<text x="0" y="${top - 4}" class="lbl">${esc(c.name)} · ${esc(t('cu.usageNow', { u: Fmt.pct(now, 0) }))}</text>`}
              <line x1="${x0}" x2="${x1}" y1="${top + Y(st.k)}" y2="${top + Y(st.k)}" class="thr"/><path d="${p}" class="${risk ? 'beat bad' : 'beat'}"/>${risk ? `<text x="${x1}" y="${top + Y(now) - 8}" text-anchor="end" class="alarm">!</text>` : ''}`; }).join('');
          return `<svg class="ch hb" viewBox="0 0 ${width} ${hb.list.length * 82 + 20}" role="img" aria-label="${esc(t('cu.hbAria'))}">${rows}</svg>`;
        }
        const span = 180, from = hb.today - span, X = d => x0 + (x1 - x0) * (d - from) / span;
        const rows = hb.list.map((b, i) => { const c = D.customers[b.id], top = i * 74 + (lab ? 8 : 22), last = Math.max(...b.days), alarm = last + st.k * b.g, risk = hb.today - last > st.k * b.g;
          let s = lab ? `<text x="0" y="${top + 18}" class="lbl">${esc(c.name.slice(0, 22))}</text><text x="0" y="${top + 34}" class="sm">${esc(t('cu.rhythm', { g: b.g }))}</text>` : `<text x="0" y="${top - 6}" class="lbl">${esc(c.name)} · ${esc(t('cu.rhythm', { g: b.g }))}</text>`;
          s += `<line x1="${x0}" x2="${x1}" y1="${top + 24}" y2="${top + 24}" class="gr"/>`;
          b.days.filter(d => d >= from).forEach(d => { const x = X(d); s += `<path d="M${(x - 6).toFixed(1)} ${top + 24} L${(x - 2).toFixed(1)} ${top + 24} L${x.toFixed(1)} ${top + 6} L${(x + 2.5).toFixed(1)} ${top + 36} L${(x + 5).toFixed(1)} ${top + 24} L${(x + 8).toFixed(1)} ${top + 24}" class="beat${risk ? ' bad' : ''}"/>`; });
          if (alarm <= hb.today + 30) { const ax = Math.min(x1, X(Math.min(alarm, hb.today + 30))); s += `<line x1="${ax}" x2="${ax}" y1="${top + 2}" y2="${top + 44}" class="thr"/>`; }
          s += `<rect x="${X(last)}" y="${top + 40}" width="${Math.max(0, Math.min(x1, X(hb.today)) - X(last))}" height="4" class="${risk ? 'sil bad' : 'sil'}"/><text x="${Math.min(x1, X(hb.today))}" y="${top + 58}" text-anchor="end" class="${risk ? 'neg' : 'sm'}">${esc(t(risk ? 'cu.silentAlarm' : 'cu.silentOk', { s: hb.today - last, k: Fmt.num(st.k, 1), g: b.g }))}</text>`;
          return s; }).join('');
        return `<svg class="ch hb" viewBox="0 0 ${width} ${hb.list.length * 74 + 24}" role="img" aria-label="${esc(t('cu.hbAria'))}"><text x="${x1}" y="${hb.list.length * 74 + 20}" text-anchor="end" class="sm">${esc(t('cu.today'))}</text>${rows}</svg>`;
      }
      function draw() {
        const r = SO.atRisk(st.k);
        const rows = r.rows.slice(0, st.n).map(x => saas
          ? `<tr><td>${App.profLink('cust', x.id, D.customers[x.id].name)}</td><td class="r">${F.num('usageRisk', { u: x.u, th: st.k }, null, { noBadge: true })}</td><td class="r">${esc(t('cu.inMonths', { n: nextRenew(x.renew) }))}</td><td class="r">${Fmt.eurK(x.value)}</td></tr>`
          : `<tr><td>${App.profLink('cust', x.id, D.customers[x.id].name)}</td><td class="r">${F.num('atRisk', { s: x.s, g: x.g, kappa: st.k }, Fmt.num(x.ratio, 1) + '×', { noBadge: true })}</td><td class="r">${F.num('pAlive', { s: x.s, g: x.g })}</td><td class="r">${Fmt.eurK(x.value)}</td></tr>`).join('');
        const head = saas ? `<th>${esc(t('cu.customer'))}</th><th class="r">${esc(t('cu.usage3'))}</th><th class="r">${esc(t('cu.renewal'))}</th><th class="r">ARR</th>` : `<th>${esc(t('cu.customer'))}</th><th class="r">${esc(t('cu.silence'))}</th><th class="r">P(alive)</th><th class="r">${esc(valUnit())}</th>`;
        const ctrl = saas ? `<label for="rk-${slot.dataset.i}">${esc(t('cu.thr'))}</label><input id="rk-${slot.dataset.i}" type="range" min="0.3" max="0.85" step="0.05" value="${st.k}" data-k><output>${Fmt.pct(st.k, 0)}</output>`
          : `<label for="rk-${slot.dataset.i}">${esc(t('cu.kappa'))}</label><input id="rk-${slot.dataset.i}" type="range" min="1.2" max="5" step="0.1" value="${st.k}" data-k><output>${Fmt.num(st.k, 1)}×</output>`;
        slot.innerHTML = W.card({ title: t(saas ? 'cu.riskTitleS' : 'cu.riskTitle'), per: t('cu.riskPer', { n: Fmt.int(r.n), v: Fmt.eurK(r.value) }), chips: [W.chipLive(), W.chipAs()],
          body: `${beats()}<div class="ctrl">${ctrl}</div>
            <div class="tscroll"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>
            ${opts.mode === 'full' ? `<div class="acts"><button type="button" class="ib" data-csv>${esc(t('cu.csv'))}</button><button type="button" class="ib" data-n>${esc(t(st.n > 40 ? 'bd.top' : 'cu.showAll', { n: r.n }))}</button></div>` : ''}
            <p class="insight">${App.md(saas ? 'cu.riskInsS' : 'cu.riskIns', { n: `<b>${Fmt.int(r.n)}</b>`, v: `<b>${Fmt.eurK(r.value)}</b>`, k: Fmt.num(st.k, 1), th: Fmt.pct(st.k, 0) })}</p>` });
        const k = slot.querySelector('[data-k]'); k.addEventListener('input', () => { st.k = +k.value; W.redraw(slot, draw, '[data-k]'); });
        const csv = slot.querySelector('[data-csv]'); if (csv) csv.addEventListener('click', () => {
          const lines = [saas ? 'code;name;usage;renewal_in_months;arr' : 'code;name;days_silent;usual_gap;ratio;p_alive;revenue_12m'].concat(r.rows.map(x => { const c = D.customers[x.id]; return saas ? [c.code, c.name, x.u.toFixed(3), nextRenew(x.renew), Math.round(x.value)].join(';') : [c.code, c.name, x.s, x.g, x.ratio.toFixed(2), x.pAlive.toFixed(3), Math.round(x.value)].join(';'); }));
          const done = () => App.toast(t('cu.csvDone', { n: r.n }));
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lines.join('\n')).then(done, () => App.toast(t('cu.csvFail'))); else App.toast(t('cu.csvFail'));
        });
        const nb = slot.querySelector('[data-n]'); if (nb) nb.addEventListener('click', () => { st.n = st.n > 40 ? 40 : 100000; W.redraw(slot, draw, '[data-n]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- cohorts
  W.register('cohorts', {
    mount(slot) {
      const co = SO.cohorts(), ret = SO.retention();
      const cell = v => v == null ? '<td class="na0"></td>' : `<td class="hm" style="background:color-mix(in srgb, var(--ac) ${Math.round(Math.max(0, v - .4) / .6 * 85)}%, var(--card));color:${v > .75 ? 'var(--paper)' : 'var(--ink)'}">${Fmt.pct(v, 0)}</td>`;
      const rows = co.rows.map(r => `<tr><td>${esc(t('cu.coh.' + r.k, { y: r.y0 >= 0 ? Fmt.range(co.windows[r.y0][0], co.windows[r.y0][1]) : '' }))}</td><td class="r">${Fmt.int(r.n)}</td>${r.share.map(cell).join('')}</tr>`).join('');
      slot.innerHTML = W.card({ title: t('cu.cohTitle'), per: t('cu.cohPer'), chips: [W.chipLive()],
        body: `<div class="tscroll"><table class="tbl coh"><thead><tr><th>${esc(t('cu.cohort'))}</th><th class="r">n</th>${co.windows.map(w => `<th class="r">${esc(Fmt.range(w[0], w[1]))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
          <p class="insight">${App.md('cu.cohIns', { r: F.num('retention', { k: ret.kept, n: ret.N0 }) })}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- lifetime value calculator
  W.register('clv', {
    mount(slot) {
      const ret = SO.retention();
      const st = { gm: Math.round(ret.gm / 50) * 50, r: Math.round(ret.r * 100) / 100, d: State.a('delta'), T: 10 };
      function draw() {
        const inf = F.calc('clvInf', { GM: st.gm, delta: st.d, r: st.r });
        const up = Math.min(.99, st.r + .05), inf2 = F.calc('clvInf', { GM: st.gm, delta: st.d, r: up });
        const mx = Math.max(st.gm * 1.5, 500);
        slot.innerHTML = W.card({ title: t('cu.clvTitle'), per: t('cu.clvPer'), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="factors n3 kpis"><div class="fac kpi"><div class="k"><span>${esc(t('cu.clvT', { T: st.T }))}</span></div><div class="v">${F.num('clv', { GM: st.gm, r: st.r, delta: st.d, T: st.T })}</div></div>
            <div class="fac kpi"><div class="k"><span>${esc(t('cu.clvInf'))}</span></div><div class="v">${F.num('clvInf', { GM: st.gm, delta: st.d, r: st.r })}</div></div>
            <div class="fac kpi"><div class="k"><span>${esc(t('cu.clvUp', { r: Fmt.pct(up, 0) }))}</span></div><div class="v">${F.num('clvInf', { GM: st.gm, delta: st.d, r: up })}</div><div class="d pos">${Fmt.delta(inf2 / inf - 1)}</div></div></div>
            <div class="ctrl"><label for="cl-g-${slot.dataset.i}">${esc(t('cu.clvGm'))}</label><input id="cl-g-${slot.dataset.i}" type="range" min="50" max="${Math.round(mx / 50) * 50}" step="50" value="${st.gm}" data-c="gm"><output>${Fmt.eur(st.gm)}</output>
              <label for="cl-r-${slot.dataset.i}">${esc(t('cu.clvR'))}</label><input id="cl-r-${slot.dataset.i}" type="range" min="0.5" max="0.97" step="0.01" value="${st.r}" data-c="r"><output>${Fmt.pct(st.r, 0)}</output>
              <label for="cl-d-${slot.dataset.i}">${esc(t('wg.obj.delta'))}</label><input id="cl-d-${slot.dataset.i}" type="range" min="0" max="0.2" step="0.005" value="${st.d}" data-c="d"><output>${Fmt.pct(st.d, 1)}</output>
              <label for="cl-t-${slot.dataset.i}">${esc(t('wg.obj.years'))}</label><input id="cl-t-${slot.dataset.i}" type="range" min="1" max="30" step="1" value="${st.T}" data-c="T"><output>${st.T}</output></div>
            <p class="insight">${App.md('cu.clvIns', { gm: `<b>${Fmt.eur(ret.gm)}</b>`, r: F.num('retention', { k: ret.kept, n: ret.N0 }), up: `<b>${Fmt.delta(inf2 / inf - 1)}</b>` })}</p>` });
        slot.querySelectorAll('[data-c]').forEach(r => r.addEventListener('input', () => { st[r.dataset.c] = +r.value; W.redraw(slot, draw, `[data-c="${r.dataset.c}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- RFM matrix (Studio)
  W.register('rfm', {
    mount(slot) {
      const f = SO.rfm();
      if (!f.applicable) { slot.innerHTML = W.card({ title: t('cu.rfmTitle'), body: W.na(f.why) }); return { destroy() { } }; }
      const mx = Math.max(...f.grid.flat().map(g => g.n), 1);
      const grid = f.grid.map((row, i) => `<tr><th>R${5 - i}</th>${row.map((g, j) => `<td class="hm" style="background:color-mix(in srgb, var(--ac) ${Math.round(g.n / mx * 85)}%, var(--card));color:${g.n / mx > .5 ? 'var(--paper)' : 'var(--ink)'}" title="${esc(Fmt.eurK(g.m))}">${Fmt.int(g.n)}</td>`).join('')}</tr>`).join('');
      const segs = ['champ', 'core', 'newc', 'slip', 'sleep'].filter(k => f.segs[k]).map(k => `<tr><td><b>${esc(t('cu.rfm.' + k))}</b><br><span class="mut">${esc(t('cu.rfm.' + k + '.do'))}</span></td><td class="r">${Fmt.int(f.segs[k].n)}</td><td class="r">${Fmt.eurK(f.segs[k].m)}</td></tr>`).join('');
      slot.innerHTML = W.card({ title: t('cu.rfmTitle'), per: t('cu.rfmPer'), chips: [W.chipLive()],
        body: `<div class="split"><div><div class="tscroll"><table class="tbl rfm"><thead><tr><th></th>${[1, 2, 3, 4, 5].map(j => `<th>F${j}</th>`).join('')}</tr></thead><tbody>${grid}</tbody></table></div><p class="cap">${esc(t('cu.rfmCap'))}</p></div>
          <div><table class="tbl"><thead><tr><th>${esc(t('cu.rfmSeg'))}</th><th class="r">n</th><th class="r">${esc(valUnit())}</th></tr></thead><tbody>${segs}</tbody></table></div></div>` });
      return { destroy() { } };
    }
  });
})();
