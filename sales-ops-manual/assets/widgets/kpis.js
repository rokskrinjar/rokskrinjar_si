/* Sales Ops Manual · chapter 11 and Studio KPIs: windscreen (leading and lagging), kpiLevels (who looks at what),
   dataQuality (a damaged copy of the master data), rhythm (tree rings with an automatic agenda), toolHouse. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const fv = (v, unit) => unit === 'delta' ? Fmt.delta(v, 0) : unit === 'int' ? Fmt.int(v) : unit === 'pct' ? Fmt.pct(v, 0) : unit === 'eurK' ? Fmt.eurK(v) : unit === 'eur' ? Fmt.eur(v) : unit === 'x' ? Fmt.x(v, 2) : Fmt.num(v, v < 10 ? 2 : 0);
  const kpiLbl = (side, k) => W.tp('kp.' + side + '.' + k);
  const tile = (side, x) => `<div class="kt"><span class="kl">${esc(kpiLbl(side, x.k))}</span><span class="kv">${F.num(x.fid, x.inputs, fv(x.v, x.unit))}</span>${x.d != null ? `<span class="kd ${W.goodCls(x.d, x.good || 1)}">${Fmt.delta(x.d)}</span>` : ''}</div>`;

  // ---------------------------------------------------------------- the windscreen and the rear-view mirror
  W.register('windscreen', {
    mount(slot) {
      const ws = SO.windscreen();
      slot.innerHTML = `<figure class="dg"><div class="wscr">
          <div class="mirror"><div class="mh">${esc(t('kp.mirror'))} <small>${esc(t('kp.mirrorSub'))}</small></div><div class="kts">${ws.lag.map(x => tile('lag', x)).join('')}</div></div>
          <div class="screen"><div class="mh">${esc(t('kp.screen'))} <small>${esc(t('kp.screenSub'))}</small></div><div class="kts">${ws.lead.map(x => tile('lead', x)).join('')}</div></div>
          <div class="dash" aria-hidden="true"></div>
        </div><figcaption>${App.md('kp.wsCap', { per: SO.label('l12') })}</figcaption></figure>`;
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- who looks at what: KPIs per level
  function levelRows() {
    const ws = SO.windscreen(), L = k => ws.lead.find(x => x.k === k), G = k => ws.lag.find(x => x.k === k);
    const lf = SO.lift(), w = SO.wallet(), at = SO.attainment(), p = SO.payouts(), bt = SO.backtest(), dq = SO.dq(), C = SO.corridors(), id = SO.identity();
    const T = SO.terrBase(), ev = SO.terrEval(SO.terrSaved() || T.owner), Om = Array.from(ev.Om).filter(x => x > 0), muO = Om.length ? Om.reduce((a, b) => a + b, 0) / Om.length : 0, sdO = Om.length ? Math.sqrt(Om.reduce((a, b) => a + (b - muO) ** 2, 0) / Om.length) : 0;
    const As = at.rows.map(r => r.A).filter(x => x != null), muA = As.length ? As.reduce((a, b) => a + b, 0) / As.length : 0, sdA = As.length ? Math.sqrt(As.reduce((a, b) => a + (b - muA) ** 2, 0) / As.length) : 0;
    const it = (k, v, unit, fid, inputs, good) => ({ k, v, unit, fid, inputs, good });
    return [
      { k: 'company', lead: [L('newCust'), L('digital'), L('programme')].map(x => Object.assign({ side: 'lead' }, x)), lag: [G('revenue'), G('margin')].map(x => Object.assign({ side: 'lag' }, x)).concat([it('cos', p.cos, 'pct', 'cos', { base: p.base, pay: p.pay, trav: p.travel, R: p.net }, -1)]) },
      { k: 'division', lead: [it('crossSell', lf.lift, 'x', 'lift', { pBA: lf.pBA, pB: lf.pB })], lag: [it('growth', id.d, 'delta', 'growth', { x1: id.R1, x0: id.R0 }), it('attSpread', muA ? sdA / muA : 0, 'pct', 'cvRep', { sd: sdA, mu: muA, n: As.length }, -1)] },
      { k: 'region', lead: [L('rhythm'), L('saved')].map(x => Object.assign({ side: 'lead' }, x)), lag: [Object.assign({ side: 'lag' }, G('churn')), it('sow', w.W ? w.R / w.W : 0, 'pct', 'sow', { R: w.R, W: w.W }), Object.assign({ side: 'lag' }, G('realisation'))] },
      { k: 'seller', lead: [L('gapVisits'), L('depth')].map(x => Object.assign({ side: 'lead' }, x)), lag: [Object.assign({ side: 'lag' }, G('atTarget')), it('leakShare', C.share, 'pct', 'share', { x: C.flagged, n: C.lines }, -1)] },
      { k: 'salesops', lead: [it('dq', dq.dq, 'pct', 'dq', { v: dq.valid, F: dq.F, N: dq.N })], lag: [it('mape', bt.wmape, 'pct', 'mape', { E: bt.ae, A: bt.A }, -1), it('balance', muO ? sdO / muO : 0, 'pct', 'cvOmega', { sd: sdO, mu: muO }, -1)] }
    ];
  }
  W.register('kpiLevels', {
    mount(slot) {
      const rows = levelRows(), cell = list => list.map(x => `<div class="kc"><span>${esc(x.side ? kpiLbl(x.side, x.k) : W.tp('kp.x.' + x.k))}</span><b>${F.num(x.fid, x.inputs, fv(x.v, x.unit), { noBadge: true })}</b></div>`).join('');
      slot.innerHTML = W.card({ title: t('kp.levTitle'), per: SO.label('l12'), chips: [W.chipLive()],
        body: `<div class="tscroll"><table class="tbl klev"><thead><tr><th>${esc(t('kp.level'))}</th><th>${esc(t('kp.leadCol'))}</th><th>${esc(t('kp.lagCol'))}</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(W.tp('kp.lv.' + r.k))}</th><td data-h="${esc(t('kp.leadCol'))}">${cell(r.lead)}</td><td data-h="${esc(t('kp.lagCol'))}">${cell(r.lag)}</td></tr>`).join('')}</tbody></table></div>
          <p class="cap">${esc(t('kp.levCap'))}</p>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- data quality on a damaged copy of the master data
  W.register('dataQuality', {
    mount(slot, opts) {
      const st = { r: State.a('dqCorrupt') };
      function draw() {
        const q = SO.dq(st.r), base = SO.dq(0), wd = W.width(slot), narrow = wd < 520;
        const bars = q.fields.map(f => { const miss = 1 - f.share; return `<div class="dqr"><span class="dql">${esc(t('kp.dq.f.' + f.k))}</span><span class="dqb"><i style="width:${(f.share * 100).toFixed(1)}%"></i></span><span class="dqv">${Fmt.pct(f.share, 1)}</span><span class="dqm ${miss > .05 ? 'neg' : ''}">${Fmt.int(q.N - f.valid)}</span></div>`; }).join('');
        slot.innerHTML = W.card({ title: t('kp.dqTitle'), per: t('kp.dqPer', { n: Fmt.int(q.N) }), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="dqh"><span class="dql"></span><span class="sm">${esc(t('kp.dqValid'))}</span><span class="dqv sm">%</span><span class="dqm sm">${esc(t('kp.dqMissing'))}</span></div>${bars}
            <div class="ctrl"><label for="dq-r-${slot.dataset.i}">${esc(t('kp.dqSl'))}</label><input id="dq-r-${slot.dataset.i}" type="range" min="0" max="0.3" step="0.01" value="${st.r}" data-r><output>${Fmt.pct(st.r, 0)}</output></div>
            <div class="kpis3"><div><small>${esc(t('kp.dqScore'))}</small><b>${F.num('dq', { v: q.valid, F: q.F, N: q.N }, Fmt.pct(q.dq, 1))}</b></div>
              <div><small>${esc(t('kp.dqNoRep'))}</small><b class="${q.revShare > .02 ? 'neg' : ''}">${F.num('share', { x: q.revNoRep, n: q.rv }, Fmt.eurK(q.revNoRep))}</b></div>
              <div><small>${esc(W.tp('kp.dqNoWallet'))}</small><b class="${q.noWallet ? 'neg' : ''}">${Fmt.int(q.noWallet)}</b></div></div>
            <p class="insight">${App.md(W.tpk('kp.dqIns'), { s: `<b>${Fmt.pct(q.revShare, 1)}</b>`, w: `<b>${Fmt.int(q.noWallet)}</b>`, d: `<b>${Fmt.pct(q.dq, 1)}</b>`, b: Fmt.pct(base.dq, 0) })}</p>
            ${opts.mode === 'full' && !narrow ? `<p class="cap">${esc(t('kp.dqHow'))}</p>` : ''}` });
        const r = slot.querySelector('[data-r]'); r.addEventListener('input', () => { st.r = +r.value; W.redraw(slot, draw, '[data-r]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- rhythm: tree rings with an automatic agenda
  const LEVELS = ['week', 'month', 'quarter', 'year'];
  function agendaHtml(level) {
    const items = SO.agenda(level), li = (k, v) => `<li>${App.md(W.tpk('kp.ag.' + k), v)}</li>`;
    return items.map(x => {
      if (x.k === 'flash') { const d = x.pl ? x.act / x.pl - 1 : 0; return li('flash', { m: Fmt.month(35), a: `<b>${Fmt.eurK(x.act)}</b>`, p: Fmt.eurK(x.pl), d: `<b class="${W.deltaCls(d)}">${Fmt.delta(d)}</b>` }); }
      if (x.k === 'quiet') return li('quiet', { list: x.rows.length ? x.rows.map(r => App.profLink('cust', r.id, D.customers[r.id].name) + ` (${Fmt.eurK(r.value)})`).join(', ') : '–' });
      if (x.k === 'pipe') return li('pipe', { c: `<b>${Fmt.int(x.created)}</b>`, cv: Fmt.eurK(x.cv), w: `<b>${Fmt.int(x.won)}</b>`, wv: Fmt.eurK(x.wv), l: Fmt.int(x.lost) });
      if (x.k === 'bridge') { const mv = x.br.bars.filter(b => !b.tot).slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0], d = x.br.R0 ? x.br.R1 / x.br.R0 - 1 : 0; return li('bridge', { d: `<b class="${W.deltaCls(d)}">${Fmt.delta(d)}</b>`, k: esc(t('br.' + x.br.kind + '.' + mv.k, { a: SO.label('pytd'), b: SO.label('ytd'), ma: Fmt.month(x.br.m0 || 0), mb: Fmt.month(x.br.m1 || 0) })), v: F.num(mv.fid, mv.inputs, Fmt.deltaEur(mv.v)) }); }
      if (x.k === 'fcUpdate') { const d = x.fc.last12 ? x.fc.sumFc / x.fc.last12 - 1 : 0; return li('fcUpdate', { f: `<b>${Fmt.eurK(x.fc.sumFc)}</b>`, d: `<b class="${W.deltaCls(d)}">${Fmt.delta(d)}</b>`, b: Fmt.pct(x.fc.band, 0) }); }
      if (x.k === 'leak') return li('leak', { l: F.num('leakMoney', { L: x.C.leak, n: x.C.flagged }), s: Fmt.pct(x.C.share, 0) });
      if (x.k === 'attain') return li('attain', { s: F.num('shareAtTarget', { k: x.at.k, n: x.at.n }), k: Fmt.int(x.at.k), n: Fmt.int(x.at.n) });
      if (x.k === 'coverage') return li('coverage', { o: `<b>${Fmt.pct(x.e.cvO, 0)}</b>`, h: `<b>${Fmt.pct(x.e.cvH, 0)}</b>` });
      if (x.k === 'tweaks') return li('tweaks', { n: `<b>${Fmt.int(x.steps)}</b>`, o: `<b class="pos">${Fmt.pct(x.after.cvO, 0)}</b>` });
      if (x.k === 'segments') return li('segments', { a: `<b>${Fmt.int(x.a.n[0])}</b>`, s: `<b>${Fmt.pct(x.a.top20, 0)}</b>` });
      if (x.k === 'capacity') return li('capacity', { need: `<b>${Fmt.num(x.c.need, 1)}</b>`, n: Fmt.int(x.c.nreps) });
      if (x.k === 'quotas') return li('quotas', { q: `<b>${Fmt.eurK(x.q.sum)}</b>`, g: Fmt.delta(x.q.g - 1), b: Fmt.pct(x.q.buffer - 1, 0) });
      if (x.k === 'comp') return li('comp', { p: `<b>${Fmt.eurK(x.p.pay)}</b>`, c: F.num('cos', { base: x.p.base, pay: x.p.pay, trav: x.p.travel, R: x.p.net }) });
      return '';
    }).join('');
  }
  W.register('rhythm', {
    mount(slot, opts) {
      const st = { l: 'week' };
      function draw() {
        const sz = 260, c = sz / 2, R = [34, 62, 90, 118];
        let s = `<svg viewBox="0 0 ${sz} ${sz}" class="rings" role="group" aria-label="${esc(t('kp.ringsAria'))}">`;
        for (let i = LEVELS.length - 1; i >= 0; i--) {
          const l = LEVELS[i], on = l === st.l;
          s += `<g role="button" tabindex="0" data-l="${l}" aria-pressed="${on}" aria-label="${esc(t('kp.rh.' + l))}"><circle cx="${c}" cy="${c}" r="${R[i]}" class="ring${on ? ' on' : ''}"/>`;
          s += `<text x="${c}" y="${i === 0 ? c + 4 : c - R[i] + 18}" text-anchor="middle" class="rl${on ? ' on' : ''}">${esc(t('kp.rh.' + l))}</text></g>`;
        }
        s += '</svg>';
        slot.innerHTML = W.card({ title: t('kp.rhTitle'), per: t('kp.rhPer'), chips: [W.chipLive()],
          body: `<div class="rhy">${s}<div class="agd"><div class="dr-t">${esc(t('kp.agFor', { l: t('kp.rh.' + st.l) }))}</div><p class="sm">${esc(t('kp.rhWhat.' + st.l))}</p><ol class="agl">${agendaHtml(st.l)}</ol></div></div>
            <p class="cap">${esc(t('kp.rhCap'))}</p>` });
        slot.querySelectorAll('[data-l]').forEach(g => g.addEventListener('click', () => { st.l = g.dataset.l; W.redraw(slot, draw, `[data-l="${st.l}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- the house of tools
  W.register('toolHouse', {
    mount(slot) {
      const q = SO.dq(), fl = (k, items) => `<div class="hf hf-${k}"><b>${esc(t('kp.th.' + k))}</b><span>${items.map(i => esc(W.tp('kp.th.' + k + '.' + i))).join(' · ')}</span></div>`;
      slot.innerHTML = `<figure class="dg"><div class="house" role="img" aria-label="${esc(t('kp.thAria'))}">
          <div class="roof"><b>${esc(t('kp.th.ai'))}</b><span>${['fc', 'nbp', 'assist'].map(i => esc(W.tp('kp.th.ai.' + i))).join(' · ')}</span></div>
          ${fl('bi', ['bi', 'code', 'sheet'])}
          ${fl('dp', ['dwh', 'master'])}
          <div class="hf hf-ops"><b>${esc(t('kp.th.ops'))}</b><span class="sys">${['erp', 'crm', 'web', 'iot'].map(i => `<i>${esc(W.tp('kp.th.ops.' + i))}</i>`).join('')}</span></div>
          <div class="found">${App.md('kp.th.found', { d: F.num('dq', { v: q.valid, F: q.F, N: q.N }) })}</div>
        </div><figcaption>${App.md('kp.thCap')}</figcaption></figure>`;
      return { destroy() { } };
    }
  });
})();
