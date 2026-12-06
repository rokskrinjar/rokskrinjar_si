/* Sales Ops Manual · widget "breakdown": revenue by a dimension with drill-down region → seller → customer. Bars: this
   period (dark), comparison period (light tick), change, and plan attainment where a plan exists. SaaS shows ARR at month end.
   Studio Revenue. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const DIMS = ['region', 'seg', 'size', 'chan', 'cat', 'rep'];
  function label(dim, k) {
    const P = State.preset;
    if (dim === 'region') return D.regions[k] ? D.regions[k].name : String(k);
    if (dim === 'seg') return t('seg.' + P + '.' + D.segments[k]);
    if (dim === 'size') return t('size.' + ['S', 'M', 'L', 'KA'][k]);
    if (dim === 'chan') return t('chan.' + P + '.' + D.channels[k]);
    if (dim === 'cat') return t('cat.' + P + '.' + D.cats[k].key);
    if (dim === 'rep') return k === 255 || !D.reps[k] ? t('bd.noRep') : D.reps[k].name;
    if (dim === 'cust') return D.customers[k].name;
    return String(k);
  }
  W.register('breakdown', {
    mount(slot) {
      const st = { dim: 'region', per: 'ytd', path: [], all: false };
      function draw() {
        const cmp = st.per === 'l12' ? 'p12' : 'pytd', snap = State.preset === 'saas';
        // the drill path decides the dimension and the filter
        let dim = st.dim, filter = null;
        if (st.path.length === 1) { dim = 'rep'; filter = { region: st.path[0] }; }
        if (st.path.length === 2) { dim = 'cust'; filter = { region: st.path[0], rep: st.path[1] }; }
        const rows = SO.revBy(dim, { per: st.per, cmp, filter });
        const show = st.all ? rows : rows.slice(0, 25);
        const mx = Math.max(...rows.map(r => Math.max(r.v1, r.v0)), 1);
        const tot = rows.reduce((a, r) => (a.v1 += r.v1, a.v0 += r.v0, a), { v1: 0, v0: 0 });
        const drill = dim === 'region' || dim === 'rep' && st.path.length === 1 || dim === 'cust';
        const body = show.map(r => {
          const name = label(dim, r.key);
          const nm = dim === 'cust' ? App.profLink('cust', r.key, name) : drill ? `<button type="button" class="plink" data-drill="${r.key}">${esc(name)} ›</button>` : dim === 'rep' && r.key !== 255 ? App.profLink('rep', r.key, name) : esc(name);
          const att = r.pl ? F.num('attain', { R: r.v1, Q: r.pl }) : '';
          return `<tr><td class="nm">${nm}</td><td class="bar"><span class="b1" style="width:${(r.v1 / mx * 100).toFixed(1)}%"></span><span class="b0" style="left:${(r.v0 / mx * 100).toFixed(1)}%"></span></td>
            <td>${F.num('growth', { x1: r.v1, x0: r.v0 }, Fmt.eurK(r.v1))}</td><td class="${W.deltaCls(r.d)}">${r.d == null ? '–' : Fmt.delta(r.d)}</td>${rows.some(x => x.pl) ? `<td>${att}</td>` : ''}</tr>`;
        }).join('');
        const crumbs = [`<button type="button" class="plink" data-crumb="0">${esc(t('bd.all'))}</button>`].concat(st.path.map((k, i) => i === 0 ? `<button type="button" class="plink" data-crumb="1">${esc(label('region', k))}</button>` : `<span>${esc(label('rep', k))}</span>`)).join(' › ');
        const dimSel = st.path.length ? '' : `<label class="sel">${esc(t('bd.by'))} <select data-dim>${DIMS.map(d => `<option value="${d}"${d === st.dim ? ' selected' : ''}>${esc(t('bd.dim.' + d))}</option>`).join('')}</select></label>`;
        const perSel = `<div class="seg" role="group" aria-label="${esc(t('ui.period'))}"><button type="button" data-per="ytd" aria-pressed="${st.per === 'ytd'}">${esc(t('ui.ytd'))}</button><button type="button" data-per="l12" aria-pressed="${st.per === 'l12'}">${esc(t('ui.last12'))}</button></div>`;
        slot.innerHTML = W.card({ title: t(snap ? 'bd.titleS' : 'bd.title'), per: snap ? t('br.perSnap', { a: Fmt.month(D.meta.periods[cmp][1]), b: Fmt.month(D.meta.periods[st.per][1]) }) : t('wg.ff.per', { a: SO.label(st.per), b: SO.label(cmp) }), chips: [W.chipLive(), perSel],
          body: `<div class="bd-top">${dimSel}<nav class="crumbs" aria-label="${esc(t('bd.path'))}">${crumbs}</nav></div>
            <div class="tscroll"><table class="tbl bd"><thead><tr><th>${esc(t('bd.dim.' + dim))}</th><th class="bar"><span class="lg"><i class="b1"></i>${esc(t('br.lgAct'))} <i class="b0"></i>${esc(t('br.lgPrev'))}</span></th><th>${esc(t(snap ? 'bd.arr' : 'bd.rev'))}</th><th>Δ</th>${rows.some(x => x.pl) ? `<th>${esc(t('bd.plan'))}</th>` : ''}</tr></thead>
            <tbody>${body}</tbody><tfoot><tr><td>${esc(t('bd.total', { n: Fmt.int(rows.length) }))}</td><td></td><td>${esc(Fmt.eurK(tot.v1))}</td><td class="${W.deltaCls(tot.v1 / tot.v0 - 1)}">${Fmt.delta(tot.v1 / tot.v0 - 1)}</td>${rows.some(x => x.pl) ? '<td></td>' : ''}</tr></tfoot></table></div>
            ${rows.length > 25 ? `<div class="acts"><button type="button" class="ib" data-all>${esc(t(st.all ? 'bd.top' : 'bd.showAll', { n: rows.length }))}</button></div>` : ''}
            <p class="cap">${esc(t(st.path.length ? 'bd.capDrill' : 'bd.cap'))}</p>` });
        const sel = slot.querySelector('[data-dim]'); if (sel) sel.addEventListener('change', () => { st.dim = sel.value; st.all = false; W.redraw(slot, draw, '[data-dim]'); });
        slot.querySelectorAll('[data-drill]').forEach(b => b.addEventListener('click', () => {
          const k = +b.dataset.drill;
          if (dim === 'region') st.path = [k]; else if (dim === 'rep') st.path = [st.path[0], k];
          st.all = false; W.redraw(slot, draw, '[data-crumb="0"]');
        }));
        slot.querySelectorAll('[data-crumb]').forEach(b => b.addEventListener('click', () => { st.path = st.path.slice(0, +b.dataset.crumb); W.redraw(slot, draw, '[data-crumb="0"]'); }));
        slot.querySelectorAll('[data-per]').forEach(b => b.addEventListener('click', () => { st.per = b.dataset.per; W.redraw(slot, draw, `[data-per="${st.per}"]`); }));
        const al = slot.querySelector('[data-all]'); if (al) al.addEventListener('click', () => { st.all = !st.all; W.redraw(slot, draw, '[data-all]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
