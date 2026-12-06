/* Sales Ops Manual · Studio Annual plan: planWizard (segmentation → capacity → territories → quotas → incentives → summary,
   with a printable one-page summary) and planScenarios (save, load, compare two plans, export / import JSON).
   The numbers come from SO.planSummary(decisions); decisions are kept per industry in localStorage (som.v1.plan.<preset>). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const P = () => State.preset;
  const KEY = () => 'plan.' + P();
  const getDec = () => Object.assign(SO.planDefaults(), State.LS.get(KEY()) || {});
  const setDec = d => State.LS.set(KEY(), d);
  App.planDec = getDec;
  const STEPS = ['seg', 'cap', 'terr', 'quota', 'pay', 'sum'];
  const monthName = m => new Intl.DateTimeFormat(I18N.locale(), { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2001, m - 1, 1)));
  const kpi = (label, val, sub, cls) => `<div class="pk${cls ? ' ' + cls : ''}"><small>${esc(label)}</small><b>${val}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  const sl = (id, k, label, min, max, step, val, out) => `<label for="${id}">${esc(label)}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-k="${k}"><output>${out}</output>`;

  // the figures every step and the summary share
  function strip(s) {
    return `<div class="pstrip" aria-label="${esc(t('pl.strip'))}">
      ${kpi(t('pl.k.rev'), F.num('planRev', { R0: s.R0, g: s.g }, Fmt.eurK(s.R)), esc(Fmt.delta(s.g - 1)))}
      ${kpi(t('pl.k.team'), `${Fmt.int(s.head + s.dec.hires)}`, esc(s.dec.hires ? t('pl.k.teamSub', { d: Fmt.deltaNum(s.dec.hires) }) : t('pl.k.teamSame')))}
      ${kpi(t('pl.k.util'), F.num('util', { Hr: s.cap.Hreq, Ha: s.hAvail }), esc(t('pl.k.utilSub')), s.util > 1 ? 'warn' : '')}
      ${kpi(t('pl.k.cv'), F.num('cvOmega', { sd: s.sdO, mu: s.muO }), esc(t('pl.k.cvSub')))}
      ${kpi(t('pl.k.quota'), F.num('quotaSum', { Qt: s.q.pool, b: s.q.buffer }), esc(t('pl.k.quotaSub', { b: Fmt.pct(s.q.buffer - 1, 1) })))}
      ${kpi(t('pl.k.cos'), F.num('cos', { base: s.payroll, pay: s.payYear, trav: s.travel, R: s.R }), esc(t('pl.k.cosSub', { v: Fmt.pct(s.cosNow, 1) })))}
    </div>`;
  }

  // ---------------------------------------------------------------- steps
  function stepSeg(s, i) {
    const abc = SO.abc(), d = s.dec, pv = s.pv, cls = ['A', 'B', 'C'];
    const rows = [0, 1, 2].map(k => { const b = s.cap.by[k];
      return `<tr><th scope="row">${cls[k]}</th><td class="r">${Fmt.int(b.n)}</td><td class="r">${Fmt.pct(abc.rev[k] / abc.tot, 0)}</td><td class="r">${Fmt.num(pv.today[k], 1)}</td><td class="r">${Fmt.num(pv.opt[k], 1)}</td>
        <td class="r"><label class="vh" for="pv-${i}-${k}">${esc(t('pl.seg.plan'))} ${cls[k]}</label><input id="pv-${i}-${k}" class="num" type="number" min="0" max="52" step="0.5" value="${+s.vis[k].toFixed(1)}" data-vis="${k}"></td>
        <td class="r">${Fmt.h(b.n * b.vPlan * (s.tau + b.theta))}</td></tr>`; }).join('');
    const H0 = SO.capacity(pv.today).Hreq;
    return `<p>${App.md('pl.seg.p')}</p>
      <div class="seg" role="group" aria-label="${esc(t('pl.seg.mode'))}">${(P() === 'projects' ? ['today', 'custom'] : ['today', 'opt', 'custom']).map(m => `<button type="button" data-mode="${m}" aria-pressed="${d.visMode === m}">${esc(t('pl.seg.' + m))}</button>`).join('')}</div>
      <div class="tscroll"><table class="tbl plt"><thead><tr><th>${esc(t('pl.seg.cls'))}</th><th class="r">${esc(t('pl.seg.n'))}</th><th class="r">${esc(t('pl.seg.rev'))}</th><th class="r">${esc(t('pl.seg.vToday'))}</th><th class="r">${esc(t('pl.seg.vOpt'))}</th><th class="r">${esc(t('pl.seg.plan'))}</th><th class="r">${esc(t('pl.seg.h'))}</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td colspan="6">${esc(t('pl.seg.tot'))}</td><td class="r">${F.num('hReq', { V: s.Vplan, tau: s.tau, theta: s.theta })}</td></tr></tfoot></table></div>
      ${P() === 'projects' ? `<p class="cap">${esc(t('pl.seg.noOpt'))}</p>` : ''}
      <p class="insight">${App.md('pl.seg.ins', { h: `<b>${Fmt.h(s.cap.Hreq)}</b>`, d: `<b>${Fmt.delta(H0 ? s.cap.Hreq / H0 - 1 : 0)}</b>` })}</p>`;
  }
  function stepCap(s, i) {
    const d = s.dec, h = State.a('h'), u = State.a('u'), y = s.year;
    const months = Array.from({ length: 12 }, (_, k) => `<option value="${k + 1}"${d.hireM === k + 1 ? ' selected' : ''}>${esc(monthName(k + 1))} ${y}</option>`).join('');
    const sug = s.suggest > 0 && s.suggest !== d.hires ? `<button type="button" class="ib" data-sug="${s.suggest}">${esc(t('pl.cap.sug', { n: s.suggest }))}</button>` : '';
    const nAll = s.head + Math.max(0, d.hires);
    return `<p>${App.md('pl.cap.p')}</p>
      <div class="pkg">${kpi(t('pl.cap.need'), F.num('hReq', { V: s.Vplan, tau: s.tau, theta: s.theta }), esc(t('pl.cap.needSub')))}
        ${kpi(t('pl.cap.fte'), F.num('nreps', { Hr: s.cap.Hreq, h, u }), esc(t('pl.cap.fteSub', { n: Fmt.int(s.head) })))}
        ${kpi(t('pl.cap.avail'), F.num('hAvail', { n: s.neffNext, h, u }), esc(t('pl.cap.availSub', { n: Fmt.num(s.neffNext, 1) })))}
        ${kpi(t('pl.k.util'), F.num('util', { Hr: s.cap.Hreq, Ha: s.hAvail }), esc(t(s.util > 1 ? 'pl.cap.short' : s.util < .8 ? 'pl.cap.slack' : 'pl.cap.ok')), s.util > 1 ? 'warn' : '')}</div>
      <div class="ctrl">${sl('pc-h-' + i, 'hires', t('pl.cap.change'), -15, 15, 1, d.hires, esc(Fmt.deltaNum(d.hires)))}
        <label for="pc-m-${i}">${esc(t('pl.cap.month'))}</label><select id="pc-m-${i}" data-hm>${months}</select><span></span></div>
      <div class="acts">${sug}</div>
      ${d.hires > 0 ? `<p>${App.md('pl.cap.ramp', { n: `<b>${Fmt.int(d.hires)}</b>`, f: F.num('neff', { n: nAll, lost: nAll - s.neffNext }), l: F.num('rampLoss', { T: 13 - d.hireM, tau: State.a('rampTau') }) })}</p>` : d.hires < 0 ? `<p>${App.md('pl.cap.less', { n: `<b>${Fmt.int(-d.hires)}</b>` })}</p>` : ''}
      <p class="insight">${App.md(s.gapFte > 0 ? 'pl.cap.insShort' : 'pl.cap.insSlack', { g: `<b>${Fmt.num(Math.abs(s.gapFte), 1)}</b>` })}</p>`;
  }
  function terrRow(key, own, sel, label) {
    const ev = SO.terrEval(own), st = sdMu(ev.Om), sh = sdMu(ev.H);
    return `<tr${sel ? ' class="on"' : ''}><td><label class="rb"><input type="radio" name="terr" value="${key}"${sel ? ' checked' : ''} data-terr> ${esc(label)}</label></td><td class="r">${F.num('cvOmega', { sd: st.sd, mu: st.mu }, null, { noBadge: true })}</td><td class="r">${F.num('cvH', { sd: sh.sd, mu: sh.mu }, null, { noBadge: true })}</td><td class="r">${F.num('share', { x: ev.moved, n: ev.total }, Fmt.pct(ev.D, 1), { noBadge: true })}</td></tr>`;
  }
  function sdMu(arr) { const a = Array.from(arr), mu = a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; return { mu, sd: Math.sqrt(a.length ? a.reduce((x, y) => x + (y - mu) * (y - mu), 0) / a.length : 0) }; }
  function stepTerr(s) {
    const d = s.dec, T = SO.terrBase(), saved = SO.terrSaved();
    let rows = terrRow('current', T.owner, d.terr === 'current', t('pl.terr.today'));
    if (saved) rows += terrRow('saved', saved, d.terr === 'saved', t('pl.terr.saved'));
    if (d.own && d.terr === 'balanced') rows += terrRow('balanced', Int16Array.from(d.own), true, t('pl.terr.bal'));
    return `<p>${App.md('pl.terr.p', { k: `<b>${Fmt.pct(1 - State.a('keepShare'), 0)}</b>` })}</p>
      <div class="tscroll"><table class="tbl plt"><thead><tr><th>${esc(t('pl.terr.map'))}</th><th class="r">${esc(t('pl.terr.cvO'))}</th><th class="r">${esc(t('pl.terr.cvH'))}</th><th class="r">${esc(t('pl.terr.D'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="acts"><button type="button" class="ib pri" data-bal>${esc(t('pl.terr.run'))}</button><a class="ib" href="${App.studioHref('coverage/territories')}">${esc(t('pl.terr.edit'))}</a></div>
      <p class="insight">${App.md('pl.terr.ins', { o: `<b>${Fmt.pct(s.ev.cvO, 0)}</b>`, h: `<b>${Fmt.pct(s.ev.cvH, 0)}</b>`, dd: `<b>${Fmt.pct(s.ev.D, 1)}</b>` })}</p>`;
  }
  function stepQuota(s, i) {
    const d = s.dec, rows = s.q.rows.slice().sort((a, b) => b.Q - a.Q), show = rows.slice(0, 8);
    return `<p>${App.md('pl.q.p')}</p>
      <div class="ctrl">${sl('pq-a-' + i, 'alpha', t('tg.alpha'), 0, 1, .05, d.alpha, Fmt.pct(d.alpha, 0))}${sl('pq-b-' + i, 'buffer', t('tg.buffer'), 1, 1.15, .005, d.buffer, Fmt.pct(d.buffer, 1))}</div>
      <div class="pkg">${kpi(t('pl.q.pool'), F.num('quotaSum', { Qt: s.q.pool, b: s.q.buffer }), esc(t('pl.q.poolSub', { n: Fmt.int(rows.length) })))}
        ${kpi(t('pl.q.range'), `${esc(Fmt.delta(s.dqMin, 0))} … ${esc(Fmt.delta(s.dqMax, 0))}`, esc(t('pl.q.rangeSub')))}
        ${kpi(t('pl.q.up'), Fmt.int(s.nUp), esc(t('pl.q.upSub')), s.nUp ? 'warn' : '')}
        ${kpi(t('pl.q.down'), Fmt.int(s.nDown), esc(t('pl.q.downSub')))}</div>
      <div class="tscroll"><table class="tbl plt"><thead><tr><th>${esc(t('cu.seller'))}</th><th class="r">${esc(t('tg.hist'))}</th><th class="r">${esc(t('tg.target'))}</th><th class="r">${esc(t('tg.vsLast'))}</th></tr></thead>
        <tbody>${show.map(x => `<tr><td>${App.profLink('rep', x.rep, D.reps[x.rep].name)}</td><td class="r">${Fmt.eurK(x.hist)}</td><td class="r">${Fmt.eurK(x.Q)}</td><td class="r ${W.deltaCls(x.dQ)}">${x.dQ == null ? '–' : Fmt.delta(x.dQ)}</td></tr>`).join('')}</tbody></table></div>
      <p class="cap">${esc(t('pl.q.cap', { n: Fmt.int(rows.length - show.length) }))}</p>`;
  }
  function curve(s, w) {
    const H = 150, x0 = 34, x1 = w - 8, y0 = 10, y1 = H - 24, X = a => x0 + a / 1.6 * (x1 - x0), Y = v => y1 - v / 2.2 * (y1 - y0);
    let g = `<svg class="ch" viewBox="0 0 ${w} ${H}" role="img" aria-label="${esc(t('tg.attAria'))}">`;
    [0, 1, 2].forEach(v => { g += `<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/><text x="${x0 - 6}" y="${Y(v) + 4}" text-anchor="end" class="sm">${Fmt.pct(v, 0)}</text>`; });
    [0, .5, 1, 1.5].forEach(a => { g += `<text x="${X(a)}" y="${H - 6}" text-anchor="middle" class="sm">${Fmt.pct(a, 0)}</text>`; });
    let dd = ''; for (let a = 0; a <= 1.6001; a += .01) dd += (a ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Y(SO.payoutF(a, s.p)).toFixed(1);
    g += `<path d="${dd}" fill="none" stroke="var(--ac)" stroke-width="2.2"/>`;
    s.py.rows.forEach(x => { const a = Math.min(1.6, x.A); g += `<circle cx="${X(a).toFixed(1)}" cy="${Y(SO.payoutF(a, s.p)).toFixed(1)}" r="3" class="pt"/>`; });
    return g + '</svg>';
  }
  function stepPay(s, i, slot) {
    const d = s.dec, w = Math.min(560, W.width(slot) - 40);
    return `<p>${App.md('pl.pay.p')}</p>
      ${curve(s, w)}<div class="legend"><span><i style="background:var(--ac)"></i>${esc(t('tg.lgCurve'))}</span><span><i style="background:var(--ink3);border-radius:50%"></i>${esc(t('pl.pay.dots'))}</span></div>
      <div class="ctrl">${sl('pp-a0-' + i, 'A0', t('as.A0'), 0, .9, .05, d.A0, Fmt.pct(d.A0, 0))}${sl('pp-p0-' + i, 'pi0', t('as.pi0'), 0, .8, .05, d.pi0, Fmt.pct(d.pi0, 0))}${sl('pp-l-' + i, 'lambda', t('as.lambda'), 1, 4, .1, d.lambda, Fmt.num(d.lambda, 1) + '×')}${sl('pp-c-' + i, 'Ac', t('as.Ac'), 1.05, 2, .05, d.Ac, Fmt.pct(d.Ac, 0))}${sl('pp-v-' + i, 'V', t('as.varPay'), 0, 60000, 500, d.V, Fmt.eurK(d.V))}</div>
      <div class="pkg">${kpi(t('pl.pay.tot'), Fmt.eurK(s.payYear), esc(t('pl.pay.totSub')))}
        ${kpi(t('pl.k.cos'), F.num('cos', { base: s.payroll, pay: s.payYear, trav: s.travel, R: s.R }), esc(t('pl.k.cosSub', { v: Fmt.pct(s.cosNow, 1) })))}
        ${kpi(t('pl.pay.at'), F.num('shareAtTarget', { k: s.k100, n: s.nAt }), esc(t('pl.pay.atSub')))}
        ${kpi(t('pl.pay.below'), Fmt.int(s.kBelow), esc(t('pl.pay.belowSub', { a: Fmt.pct(d.A0, 0) })), s.kBelow > s.nAt * .25 ? 'warn' : '')}</div>
      <p class="cap">${esc(t('pl.pay.cap'))}</p>`;
  }
  function summaryHtml(s) {
    const d = s.dec, ch = State.changedA(), mapK = d.terr === 'balanced' ? 'pl.terr.bal' : d.terr === 'saved' ? 'pl.terr.saved' : 'pl.terr.today';
    const row = (k, v) => `<tr><th scope="row">${esc(t(k))}</th><td class="r">${v}</td></tr>`;
    const sec = (h, rows) => `<section class="ps-s"><h4>${esc(t(h))}</h4><table class="tbl ps-t"><tbody>${rows}</tbody></table></section>`;
    return `<div class="psum" data-print>
      <div class="ps-h"><div><div class="kicker">${esc(t('pl.sum.kick'))}</div><h3>${esc(t('pl.sum.title', { y: s.year }))}</h3><p>${esc(t('pl.sum.sub', { p: t('preset.' + P()), per: SO.label('l12') }))}</p></div></div>
      ${strip(s)}
      <div class="ps-g">
        ${sec('pl.sum.rev', row('pl.k.rev', F.num('planRev', { R0: s.R0, g: s.g }, Fmt.eurK(s.R))) + row('pl.sum.gm', Fmt.eurK(s.gm)) + row('pl.k.quota', F.num('quotaSum', { Qt: s.q.pool, b: s.q.buffer })) + row('pl.sum.alpha', Fmt.pct(d.alpha, 0)))}
        ${sec('pl.sum.cust', ['A', 'B', 'C'].map((c, k) => `<tr><th scope="row">${esc(t('pl.sum.visits', { c }))}</th><td class="r">${Fmt.num(s.vis[k], 1)}</td></tr>`).join('') + row('pl.seg.h', F.num('hReq', { V: s.Vplan, tau: s.tau, theta: s.theta })))}
        ${sec('pl.sum.team', row('pl.sum.today', Fmt.int(s.head)) + row('pl.cap.change', esc(Fmt.deltaNum(d.hires)) + (d.hires ? ' · ' + esc(monthName(d.hireM)) : '')) + row('pl.sum.neff', Fmt.num(s.neffNext, 1)) + row('pl.k.util', F.num('util', { Hr: s.cap.Hreq, Ha: s.hAvail })))}
        ${sec('pl.sum.terr', row('pl.terr.map', esc(t(mapK))) + row('pl.terr.cvO', F.num('cvOmega', { sd: s.sdO, mu: s.muO })) + row('pl.terr.cvH', F.num('cvH', { sd: s.sdH, mu: s.muH })) + row('pl.terr.D', F.num('share', { x: s.ev.moved, n: s.ev.total }, Fmt.pct(s.ev.D, 1))))}
        ${sec('pl.sum.pay', row('pl.sum.curve', esc(t('pl.sum.curveV', { a: Fmt.pct(d.A0, 0), p: Fmt.pct(d.pi0, 0), l: Fmt.num(d.lambda, 1), c: Fmt.pct(d.Ac, 0) }))) + row('as.varPay', Fmt.eurK(d.V)) + row('pl.pay.tot', Fmt.eurK(s.payYear)) + row('pl.pay.at', F.num('shareAtTarget', { k: s.k100, n: s.nAt })))}
        ${sec('pl.sum.cost', row('pl.sum.payroll', F.num('payroll', { n: s.fte + s.hireFte, c: State.a('repCost') })) + row('pl.sum.travel', F.num('travelCost', { V: s.Vplan, c: State.a('cTravel') })) + row('pl.pay.tot', Fmt.eurK(s.payYear)) + row('pl.k.cos', F.num('cos', { base: s.payroll, pay: s.payYear, trav: s.travel, R: s.R })))}
      </div>
      <p class="cap">${esc(t(ch.length ? 'pl.sum.asCh' : 'pl.sum.asNone', { n: ch.length }))} ${esc(t('pl.sum.foot'))}</p>
    </div>`;
  }

  // ---------------------------------------------------------------- the wizard
  W.register('planWizard', {
    mount(slot) {
      const i = slot.dataset.i;
      function draw() {
        const d = getDec(), s = SO.planSummary(d), k = Math.min(6, Math.max(1, d.step || 1)), id = STEPS[k - 1];
        const nav = STEPS.map((x, j) => `<li><button type="button" data-step="${j + 1}"${j + 1 === k ? ' aria-current="step"' : ''}><span class="n">${j + 1}</span>${esc(t('pl.s.' + x))}</button></li>`).join('');
        const body = id === 'seg' ? stepSeg(s, i) : id === 'cap' ? stepCap(s, i) : id === 'terr' ? stepTerr(s) : id === 'quota' ? stepQuota(s, i) : id === 'pay' ? stepPay(s, i, slot) : summaryHtml(s);
        const foot = `<div class="wz-foot">${k > 1 ? `<button type="button" class="ib" data-go="${k - 1}">← ${esc(t('pl.back'))}</button>` : '<span></span>'}
          ${k < 6 ? `<button type="button" class="ib pri" data-go="${k + 1}">${esc(t('pl.next', { s: t('pl.s.' + STEPS[k]) }))} →</button>` : `<span class="wz-end"><label class="vh" for="pn-${i}">${esc(t('pl.sc.name'))}</label><input id="pn-${i}" type="text" data-name placeholder="${esc(t('pl.sc.name'))}" value="${esc(t('pl.sc.def', { y: s.year }))}"><button type="button" class="ib" data-save>${esc(t('pl.sc.save'))}</button><button type="button" class="ib pri" data-print-btn>${esc(t('pl.print'))}</button></span>`}</div>`;
        slot.innerHTML = W.card({ title: t('pl.title', { y: s.year }), per: t('pl.per', { k, s: t('pl.s.' + id) }), chips: [W.chipLive(), W.chipAs()], cls: 'wz',
          body: `<ol class="wz-steps">${nav}</ol>${k < 6 ? strip(s) : ''}<div class="wz-b"><h4 class="wz-h">${k} · ${esc(t('pl.s.' + id))}</h4>${body}</div>${foot}` });
      }
      const upd = (patch, focus) => { const d = Object.assign(getDec(), patch); setDec(d); W.redraw(slot, draw, focus); };
      slot.addEventListener('click', e => {
        const b = e.target.closest('[data-step],[data-go]'); if (b) { upd({ step: +(b.dataset.step || b.dataset.go) }); slot.scrollIntoView({ block: 'start' }); const f = slot.querySelector('.wz-h'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } return; }
        const m = e.target.closest('[data-mode]'); if (m) { const pv = SO.planVisits(), cur = getDec(); upd({ visMode: m.dataset.mode, vis: m.dataset.mode === 'custom' ? (cur.vis || pv.today.slice()) : cur.vis }, `[data-mode="${m.dataset.mode}"]`); return; }
        const sg = e.target.closest('[data-sug]'); if (sg) { upd({ hires: +sg.dataset.sug }, '[data-k="hires"]'); return; }
        if (e.target.closest('[data-bal]')) {
          const T = SO.terrBase(), start = SO.terrSaved() || T.owner, res = SO.terrBalance(start, 400);
          upd({ terr: 'balanced', own: Array.from(res.owner) }, '[data-bal]'); App.toast(t('pl.terr.done', { n: res.steps })); return;
        }
        if (e.target.closest('[data-save]')) { const n = (slot.querySelector('[data-name]').value || '').trim(); if (!n) return; saveScenario(n); App.toast(t('pl.sc.saved', { n })); return; }
        if (e.target.closest('[data-print-btn]')) { document.body.classList.add('print-plan'); setTimeout(() => { window.print(); document.body.classList.remove('print-plan'); }, 30); }
      });
      slot.addEventListener('input', e => {
        const r = e.target.closest('input[type=range][data-k]'); if (!r) return;
        upd({ [r.dataset.k]: +r.value }, `[data-k="${r.dataset.k}"]`);
      });
      slot.addEventListener('change', e => {
        const v = e.target.closest('[data-vis]'); if (v) { const d = getDec(), pv = SO.planVisits(), cur = (d.visMode === 'custom' && d.vis ? d.vis : d.visMode === 'opt' ? pv.opt : pv.today).slice(); const x = parseFloat(v.value); if (isFinite(x) && x >= 0) cur[+v.dataset.vis] = Math.min(52, x); upd({ visMode: 'custom', vis: cur }, `[data-vis="${v.dataset.vis}"]`); return; }
        const hm = e.target.closest('[data-hm]'); if (hm) { upd({ hireM: +hm.value }, '[data-hm]'); return; }
        const tr = e.target.closest('[data-terr]'); if (tr) { const d = getDec(); upd({ terr: tr.value, own: tr.value === 'saved' ? Array.from(SO.terrSaved() || []) : tr.value === 'current' ? null : d.own }, `[data-terr][value="${tr.value}"]`); }
      });
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- scenarios
  function saveScenario(name) {
    const d = getDec(), own = SO.planOwner(d);
    State.scenarios.save(name, Object.assign({}, d, { own: d.terr === 'current' ? null : Array.from(own) }));
  }
  const METRICS = [
    ['pl.k.rev', s => s.R, 'eurK', 1], ['pl.k.quota', s => s.q.sum, 'eurK', 0], ['pl.k.team', s => s.head + s.dec.hires, 'int', 0],
    ['pl.seg.h', s => s.cap.Hreq, 'h', 0], ['pl.k.util', s => s.util, 'pct', 0], ['pl.terr.cvO', s => s.ev.cvO, 'pct', -1], ['pl.terr.cvH', s => s.ev.cvH, 'pct', -1],
    ['pl.terr.D', s => s.ev.D, 'pct', -1], ['pl.pay.tot', s => s.payYear, 'eurK', -1], ['pl.sc.costEur', s => s.payroll + s.travel + s.payYear, 'eurK', -1], ['pl.sc.costPct', s => s.cos, 'pct', -1], ['pl.pay.at', s => s.nAt ? s.k100 / s.nAt : 0, 'pct', 0]
  ];
  W.register('planScenarios', {
    mount(slot) {
      const i = slot.dataset.i, st = { a: '__base', b: '__cur', imp: false };
      function list() { return State.scenarios.list(); }
      function resolve(k) {
        if (k === '__base') return { name: t('pl.sc.base'), preset: P(), assume: {}, decisions: {} };
        if (k === '__cur') return { name: t('pl.sc.cur'), preset: P(), assume: Object.assign({}, State.assume), decisions: getDec() };
        return list().find(x => x.name === k && x.preset === P()) || null;
      }
      function draw() {
        const all = list(), mine = all.filter(x => x.preset === P()), other = all.length - mine.length;
        const opts = sel => [['__base', t('pl.sc.base')], ['__cur', t('pl.sc.cur')]].concat(mine.map(x => [x.name, x.name])).map(([v, l]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`).join('');
        if (!resolve(st.a)) st.a = '__base'; if (!resolve(st.b)) st.b = '__cur';
        const A = SO.planScenario(resolve(st.a)), B = SO.planScenario(resolve(st.b));
        const fmt = (v, u) => u === 'pct' ? Fmt.pct(v, 1) : u === 'int' ? Fmt.int(v) : u === 'h' ? Fmt.h(v) : Fmt.eurK(v);
        const dl = (a, b, u) => u === 'pct' ? Fmt.pp(b - a, 1) : u === 'int' ? Fmt.deltaNum(b - a) : u === 'h' ? Fmt.deltaNum(b - a) + ' h' : Fmt.deltaEur(b - a);
        const cmp = A && B ? METRICS.map(([k, f, u, good]) => { const a = f(A), b = f(B); return `<tr><th scope="row">${esc(t(k))}</th><td class="r">${fmt(a, u)}</td><td class="r">${fmt(b, u)}</td><td class="r ${good ? W.goodCls(b - a, good) : ''}">${Math.abs(b - a) < 1e-9 ? '±0' : dl(a, b, u)}</td></tr>`; }).join('') : '';
        const rows = mine.length ? mine.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(new Intl.DateTimeFormat(I18N.locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(x.at)))}</td><td class="r">${esc(t('pl.sc.nAs', { n: Object.keys(x.assume || {}).length }))}</td><td class="r"><button type="button" class="ib" data-load="${esc(x.name)}">${esc(t('pl.sc.load'))}</button> <button type="button" class="ib" data-del="${esc(x.name)}" aria-label="${esc(t('pl.sc.delA', { n: x.name }))}">${esc(t('pl.sc.del'))}</button></td></tr>`).join('') : `<tr><td colspan="4" class="mut">${esc(t('pl.sc.none'))}</td></tr>`;
        slot.innerHTML = W.card({ title: t('pl.sc.title'), per: t('preset.' + P()), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="ctrl"><label for="sa-${i}">${esc(t('pl.sc.a'))}</label><select id="sa-${i}" data-ab="a">${opts(st.a)}</select><span></span><label for="sb-${i}">${esc(t('pl.sc.b'))}</label><select id="sb-${i}" data-ab="b">${opts(st.b)}</select><span></span></div>
            <div class="tscroll"><table class="tbl plt cmpt"><thead><tr><th>${esc(t('pl.sc.metric'))}</th><th class="r">A · ${esc(resolve(st.a).name)}</th><th class="r">B · ${esc(resolve(st.b).name)}</th><th class="r">B − A</th></tr></thead><tbody>${cmp}</tbody></table></div>
            <p class="cap">${esc(t('pl.sc.cap'))}</p>
            <h4 class="wz-h">${esc(t('pl.sc.saved2'))}</h4>
            <div class="acts"><label class="vh" for="sn-${i}">${esc(t('pl.sc.name'))}</label><input id="sn-${i}" type="text" data-name placeholder="${esc(t('pl.sc.name'))}"><button type="button" class="ib pri" data-save>${esc(t('pl.sc.saveCur'))}</button></div>
            <div class="tscroll"><table class="tbl plt"><thead><tr><th>${esc(t('pl.sc.name'))}</th><th>${esc(t('pl.sc.at'))}</th><th class="r">${esc(t('pl.sc.as'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
            ${other ? `<p class="cap">${esc(t('pl.sc.other', { n: other }))}</p>` : ''}
            <h4 class="wz-h">${esc(t('pl.sc.io'))}</h4><p>${esc(t('pl.sc.ioP'))}</p>
            <div class="acts"><button type="button" class="ib" data-exp>${esc(t('pl.sc.exp'))}</button><button type="button" class="ib" data-imp-open>${esc(t('pl.sc.imp'))}</button></div>
            ${st.imp ? `<div class="imp"><label for="si-${i}">${esc(t('pl.sc.impL'))}</label><textarea id="si-${i}" rows="6" data-imp-text></textarea><div class="acts"><button type="button" class="ib pri" data-imp>${esc(t('pl.sc.impGo'))}</button></div></div>` : ''}` });
      }
      slot.addEventListener('change', e => { const s = e.target.closest('[data-ab]'); if (s) { st[s.dataset.ab] = s.value; W.redraw(slot, draw, `[data-ab="${s.dataset.ab}"]`); } });
      slot.addEventListener('click', e => {
        if (e.target.closest('[data-save]')) { const n = (slot.querySelector('[data-name]').value || '').trim(); if (!n) { slot.querySelector('[data-name]').focus(); return; } saveScenario(n); st.b = n; App.toast(t('pl.sc.saved', { n })); W.redraw(slot, draw); return; }
        const l = e.target.closest('[data-load]'); if (l) { const s = list().find(x => x.name === l.dataset.load && x.preset === P()); if (!s) return; setDec(Object.assign(SO.planDefaults(), s.decisions || {})); App.toast(t('pl.sc.loaded', { n: s.name })); State.scenarios.load(s.name); return; }
        const d = e.target.closest('[data-del]'); if (d) { State.scenarios.remove(d.dataset.del); if (st.a === d.dataset.del) st.a = '__base'; if (st.b === d.dataset.del) st.b = '__cur'; W.redraw(slot, draw); return; }
        if (e.target.closest('[data-exp]')) {
          const txt = State.scenarios.exportJSON();
          const done = () => App.toast(t('pl.sc.copied', { n: list().length }));
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => { st.imp = true; W.redraw(slot, draw); const ta = slot.querySelector('[data-imp-text]'); ta.value = txt; ta.select(); App.toast(t('pl.sc.copyManual')); });
          else { st.imp = true; W.redraw(slot, draw); const ta = slot.querySelector('[data-imp-text]'); ta.value = txt; ta.select(); App.toast(t('pl.sc.copyManual')); }
          return;
        }
        if (e.target.closest('[data-imp-open]')) { st.imp = !st.imp; W.redraw(slot, draw, '[data-imp-text]'); return; }
        if (e.target.closest('[data-imp]')) { try { const n = State.scenarios.importJSON(slot.querySelector('[data-imp-text]').value); st.imp = false; App.toast(t('pl.sc.imported', { n })); W.redraw(slot, draw); } catch (err) { App.toast(t('pl.sc.impErr')); } }
      });
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
