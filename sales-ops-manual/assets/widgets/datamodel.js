/* Sales Ops Manual · chapter 14 and Studio Data model: dmMap (relationship map with a table card), dmBus (facts × dimensions),
   dmRecipe (tick the tables you have, see which formulas open), dmTests (key and field checks on the demo company).
   The model itself is in engine/model-defs.js (DM). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v), p = o => I18N.p(o);
  const P = () => State.preset;
  const SQL = { int: 'INTEGER', code: 'VARCHAR(40)', text: 'VARCHAR(200)', date: 'DATE', money: 'DECIMAL(14,2)', num: 'DECIMAL(14,4)', pct: 'DECIMAL(7,4)', bool: 'BOOLEAN' };
  const kindLab = k => t('dm.kind.' + k);
  const has = (tb) => DM.tables().some(x => x.id === tb);

  // ------------------------------------------------------------ demo statistics per table (cached per dataset)
  function stats(tb) {
    const c = D._dm || (D._dm = {}), k = 'st|' + tb.id;
    if (c[k]) return c[k];
    const n = tb.n(), cols = DM.cols(tb), fill = {};
    cols.forEach(col => {
      if (col.demo !== 'full' || !col.req || !n) return;
      let x = 0; for (let i = 0; i < n; i++) { const v = col.d(i); if (v != null && v !== '') x++; }
      fill[col.name] = { x, n };
    });
    return (c[k] = { n, fill });
  }
  const fmtVal = (v, type) => {
    if (v == null || v === '') return '<span class="nul">∅</span>';
    if (type === 'bool') return v ? 'true' : 'false';
    if (type === 'money') return esc(Fmt.num(v, 2));
    if (type === 'pct') return esc(Fmt.pct(v, 1));
    if (type === 'num') return esc(Fmt.num(v, Math.abs(v - Math.round(v)) > 1e-9 ? 2 : 0));
    return esc(String(v));
  };
  const keyHtml = col => {
    const pk = DM.isPk(col), fk = DM.fkTarget(col);
    return (pk ? '<span class="kb pk">PK</span>' : '') + (fk ? `<button type="button" class="kb fk" data-go="${fk}">FK → <code>${esc(fk)}</code></button>` : '');
  };

  // ------------------------------------------------------------ relationship map
  const LAYOUT = [
    ['territory', 'branch', 'customer', 'programme_membership'],
    ['customer_owner', 'activity', 'opportunity', 'opportunity_history'],
    ['employee', 'sales_line', 'target', 'calendar'],
    ['channel', 'product', 'price_list', 'installed_unit', 'subscription_month', 'event_log']
  ];
  const BW = 160, CX = 30, CG = 188, RH = 16, HH = 28, FH = 18, GAP = 24;
  function layout() {
    const vis = new Set(DM.tables().map(x => x.id)), box = {};
    let H = 0;
    LAYOUT.forEach((col, ci) => {
      let y = 12;
      col.filter(id => vis.has(id)).forEach(id => {
        const tb = DM.get(id), keys = DM.cols(tb).filter(c => DM.isPk(c) || DM.fkTarget(c));
        const h = HH + keys.length * RH + FH;
        box[id] = { id, tb, x: CX + ci * CG, y, w: BW, h, keys, ci };
        y += h + GAP;
      });
      H = Math.max(H, y);
    });
    return { box, W: CX + 3 * CG + BW + 30, H: H + 4 };
  }
  function links(L) {
    const out = [];
    Object.values(L.box).forEach(b => b.keys.forEach((col, ri) => {
      const to = DM.fkTarget(col); if (!to || to === b.id || col.line === false || col.poly || !L.box[to]) return;
      out.push({ from: b.id, to, ri, cal: to === 'calendar' });
    }));
    return out;
  }
  function erdSvg(L, sel) {
    const nb = new Set([sel]); const lk = links(L);
    lk.forEach(l => { if (l.from === sel) nb.add(l.to); if (l.to === sel) nb.add(l.from); });
    let s = `<svg class="erd" viewBox="0 0 ${L.W} ${L.H}" role="group" aria-label="${esc(t('dm.map.aria'))}"><g class="lks">`;
    lk.forEach(l => {
      const a = L.box[l.from], b = L.box[l.to];
      const sy = a.y + HH + l.ri * RH + RH / 2;
      const pkRow = Math.max(0, b.keys.findIndex(c => DM.isPk(c)));
      const ty = b.y + HH + pkRow * RH + RH / 2;
      let sx, tx, d, dir;
      if (b.ci > a.ci) { sx = a.x + a.w; tx = b.x; dir = 1; }
      else if (b.ci < a.ci) { sx = a.x; tx = b.x + b.w; dir = -1; }
      else { sx = a.x; tx = b.x; dir = 0; }
      if (dir) { const dx = Math.max(24, Math.abs(tx - sx) / 2); d = `M${sx} ${sy}C${sx + dir * dx} ${sy},${tx - dir * dx} ${ty},${tx} ${ty}`; }
      else { const bx = 18 + Math.abs(ty - sy) * .06; d = `M${sx} ${sy}C${sx - bx} ${sy},${tx - bx} ${ty},${tx} ${ty}`; }
      const on = l.from === sel || l.to === sel;
      const e = dir === 1 ? 1 : -1, te = dir === -1 ? 1 : -1;
      // many end (crow's foot) at the key, one end (bar) at the table it describes
      const crow = `M${sx + e * 9} ${sy}L${sx} ${sy - 4.5}M${sx + e * 9} ${sy}L${sx} ${sy}M${sx + e * 9} ${sy}L${sx} ${sy + 4.5}`;
      const bar = `M${tx + te * 6} ${ty - 4.5}L${tx + te * 6} ${ty + 4.5}`;
      s += `<g class="lk${l.cal ? ' cal' : ''}${on ? ' on' : sel ? ' off' : ''}"><path d="${d}"/><path class="cf" d="${crow}${bar}"/></g>`;
    });
    s += '</g>';
    Object.values(L.box).forEach(b => {
      const tb = b.tb, n = DM.cols(tb).length - b.keys.length, st = stats(tb);
      const cls = 'bx ' + tb.kind + (b.id === sel ? ' sel' : nb.has(b.id) ? ' nb' : sel ? ' off' : '');
      s += `<g class="${cls}" role="button" tabindex="0" data-t="${b.id}" aria-label="${esc(b.id + ' · ' + p(tb.name))}" aria-pressed="${b.id === sel}">
        <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="5"/><path class="hd" d="M${b.x} ${b.y + 5}a5 5 0 0 1 5 -5h${b.w - 10}a5 5 0 0 1 5 5v${HH - 5}h${-b.w}z"/>
        <text class="tn" x="${b.x + 8}" y="${b.y + 18}">${esc(b.id)}</text>`;
      b.keys.forEach((c, i) => {
        const y = b.y + HH + i * RH + 12, pk = DM.isPk(c);
        s += `<text class="kt" x="${b.x + 8}" y="${y}"><tspan class="kk">${pk ? 'PK' : 'FK'}</tspan> ${esc(c.name)}</text>`;
      });
      s += `<text class="ft" x="${b.x + 8}" y="${b.y + b.h - 6}">${esc(t('dm.boxFoot', { n, r: st.n ? Fmt.int(st.n) : '–' }))}</text></g>`;
    });
    return s + '</svg>';
  }
  function cardHtml(tb, opts) {
    const st = stats(tb), cols = DM.cols(tb), full = opts.mode === 'full';
    const live = App.liveInputs ? App.liveInputs() : {};
    const colRows = cols.map(c => {
      let dm;
      if (c.demo === 'none') dm = `<span class="mut">${esc(t('dm.notDemo'))}</span>`;
      else if (c.demo === 'part') dm = `<span class="mut">${esc(t('dm.partDemo'))}</span>`;
      else if (st.fill[c.name]) { const f = st.fill[c.name]; dm = F.num('share', { x: f.x, n: f.n }, Fmt.pct(f.x / f.n, 1)); }
      else dm = `<span class="mut">${esc(t(st.n ? 'dm.kept' : 'dm.notDemo'))}</span>`;
      return `<tr><td><code>${esc(c.name)}</code></td><td><code class="ty">${SQL[c.type]}</code></td><td>${keyHtml(c)}</td><td class="c">${c.req ? `<span class="crit" title="${esc(t('dm.req'))}">●</span><span class="vh">${esc(t('dm.req'))}</span>` : ''}</td><td>${esc(p(c.desc))}</td><td class="r">${dm}</td></tr>`;
    }).join('');
    // sample rows from the demo company
    let sample = '';
    if (st.n) {
      const idx = [...new Set([Math.floor(st.n * .97), Math.floor(st.n * .55), Math.floor(st.n * .12)].map(i => Math.min(st.n - 1, Math.max(0, i))))];
      sample = `<div class="dm-sub">${esc(t('dm.sample', { n: Fmt.int(st.n) }))}</div><div class="tscroll"><table class="tbl dms"><thead><tr>${cols.map(c => `<th><code>${esc(c.name)}</code></th>`).join('')}</tr></thead><tbody>${idx.map(i => `<tr>${cols.map(c => `<td>${c.demo === 'none' ? '<span class="nul">·</span>' : fmtVal(c.d(i), c.type)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    // what the table feeds
    const fs = DM.feeds(tb.id), byCh = {};
    fs.forEach(f => (byCh[f.chapter] = byCh[f.chapter] || []).push(f));
    const chs = Object.keys(byCh).map(Number).sort((a, b) => a - b);
    const feeds = fs.length ? `<p class="dm-fd">${esc(t('dm.feedsN', { n: fs.length, c: chs.length }))}</p><div class="dm-chs">${chs.map(n => `<a class="chip" href="${App.chapterHref(n)}">${n} · ${esc(t('ch.' + n + '.title'))} <b>${byCh[n].length}</b></a>`).join('')}</div>
      <details class="dm-fl"${full ? ' open' : ''}><summary>${esc(t('dm.showF'))}</summary><div class="dm-chs">${fs.map(f => { const L = live[f.id]; return `<button type="button" class="chip" data-f="${f.id}"${L ? ` data-in="${esc(JSON.stringify(L.inputs))}"` : ''}>${esc(p(f.name))}</button>`; }).join('')}</div></details>`
      : `<p class="dm-fd">${esc(t('dm.noFeeds'))}</p>`;
    return `<div class="dm-h"><h4><code>${esc(tb.id)}</code> <span>${esc(p(tb.name))}</span></h4><span class="kp ${tb.kind}">${esc(kindLab(tb.kind))}</span><span class="kp">${esc(t('dm.step', { n: DM.step(tb) }))}</span><span class="kp">${esc(st.n ? t('dm.rows', { n: Fmt.int(st.n) }) : t('dm.rowsNone'))}</span></div>
      <dl class="dm-m"><div><dt>${esc(t('dm.grain'))}</dt><dd>${esc(p(tb.grain))}</dd></div><div><dt>${esc(t('dm.why'))}</dt><dd>${esc(p(tb.why))}</dd></div><div><dt>${esc(t('dm.source'))}</dt><dd>${esc(p(tb.source))}</dd></div>${tb.demoNote ? `<div><dt>${esc(t('dm.demo'))}</dt><dd>${esc(p(tb.demoNote))}</dd></div>` : ''}</dl>
      <div class="dm-sub">${esc(t('dm.cols', { n: cols.length }))}</div>
      <div class="tscroll"><table class="tbl dmc"><thead><tr><th>${esc(t('dm.col'))}</th><th>${esc(t('dm.type'))}</th><th>${esc(t('dm.key'))}</th><th class="c">${esc(t('dm.reqS'))}</th><th>${esc(t('dm.desc'))}</th><th class="r">${esc(t('dm.fill'))}</th></tr></thead><tbody>${colRows}</tbody></table></div>
      ${sample}<div class="dm-sub">${esc(t('dm.feeds'))}</div>${feeds}${appViews(tb.id)}`;
  }
  // downloads: SQL schema and data dictionary in the reader's language
  const ORDER = ['calendar', 'territory', 'branch', 'channel', 'customer', 'employee', 'product', 'installed_unit', 'price_list', 'customer_owner', 'programme_membership', 'sales_line', 'activity', 'opportunity', 'opportunity_history', 'target', 'event_log', 'subscription_month'];
  function sqlText() {
    const tbs = ORDER.map(DM.get).filter(x => x && x.presets.indexOf(P()) >= 0);
    let s = `-- ${t('ui.brand')} · ${t('dm.sqlHead', { p: t('preset.' + P()) })}\n-- ${t('dm.sqlNote')}\n\n`;
    tbs.forEach(tb => {
      const cols = DM.cols(tb), pk = cols.filter(DM.isPk).map(c => c.name);
      s += `-- ${p(tb.name)}: ${p(tb.grain)}\nCREATE TABLE ${tb.id} (\n`;
      const lines = cols.map(c => `  ${c.name.padEnd(22)} ${SQL[c.type].padEnd(14)}${c.req || DM.isPk(c) ? ' NOT NULL' : '         '}, -- ${p(c.desc)}`);
      lines.push(`  PRIMARY KEY (${pk.join(', ')})`);
      cols.forEach(c => { const to = DM.fkTarget(c); if (!to || c.poly || !has(to)) return; const tt = DM.get(to), tpk = DM.cols(tt).filter(DM.isPk).map(x => x.name); lines.push(`  FOREIGN KEY (${c.name}) REFERENCES ${to} (${tpk[0]})`); });
      s += lines.map((l, i) => i < lines.length - 1 && !/,\s--/.test(l) ? l + ',' : l).join('\n') + '\n);\n\n';
    });
    return s;
  }
  function csvText() {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const head = ['table', 'column', 'type', 'key', 'critical', 'meaning', 'grain'].map(k => q(t('dm.csv.' + k)));
    const rows = DM.tables().flatMap(tb => DM.cols(tb).map(c => [tb.id, c.name, SQL[c.type], ((DM.isPk(c) ? 'PK ' : '') + (DM.fkTarget(c) ? 'FK ' + DM.fkTarget(c) : '')).trim(), c.req ? t('dm.yes') : '', p(c.desc), p(tb.grain)].map(q)));
    return '﻿' + [head].concat(rows).map(r => r.join(',')).join('\r\n');
  }
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  App.dmSql = sqlText; App.dmCsv = csvText;

  // views of the Sales Ops App that read a table
  const appViews = id => { if (!DM.appFeeds) return ''; const vs = DM.appFeeds(id).filter(v => { const [pg, tab] = v.split('/'); return I18N.has('app.pg.' + pg) && (!tab || I18N.has('app.tab.' + pg + '.' + tab)) && !(pg === 'customers' && tab === 'renew' && State.preset !== 'saas'); });
    return vs.length ? `<div class="dm-sub">${esc(t('dm.appViews'))}</div><div class="dm-chs">${vs.map(v => { const [pg, tab] = v.split('/'); return `<a class="chip" href="${App.appHref(v)}">${esc(t('app.pg.' + pg))}${tab ? ' · ' + esc(t('app.tab.' + pg + '.' + tab)) : ''}</a>`; }).join('')}</div>` : ''; };
  W.register('dmMap', {
    mount(slot, opts) {
      const st = { sel: (opts && opts.sel) || 'sales_line' };
      function draw() {
        if (!has(st.sel)) st.sel = 'sales_line';
        const L = layout(), tb = DM.get(st.sel), tbs = DM.tables();
        const cnt = k => tbs.filter(x => x.kind === k).length;
        slot.innerHTML = W.card({ title: t('dm.map.title'), per: t('dm.map.per', { n: tbs.length, p: t('preset.' + P()) }), chips: [W.chipLive()],
          body: `<div class="dm-leg"><span class="lg fact">${esc(t('dm.leg.fact', { n: cnt('fact') }))}</span><span class="lg dim">${esc(t('dm.leg.dim', { n: cnt('dim') }))}</span><span class="lg hist">${esc(t('dm.leg.hist', { n: cnt('hist') }))}</span><span class="lg rel">${esc(t('dm.leg.rel'))}</span></div>
            <div class="erd-w">${erdSvg(L, st.sel)}</div>
            <div class="dm-pick"><label class="sel">${esc(t('dm.pick'))} <select data-pick>${tbs.map(x => `<option value="${x.id}"${x.id === st.sel ? ' selected' : ''}>${esc(x.id)} · ${esc(p(x.name))}</option>`).join('')}</select></label>
              <span class="sp"></span><span class="dm-dl">${esc(t('dm.dl'))} <button type="button" class="ib" data-dl="sql">${esc(t('dm.dlSql'))}</button><button type="button" class="ib" data-dl="csv">${esc(t('dm.dlCsv'))}</button></span></div>
            <div class="dm-p" data-card>${cardHtml(tb, opts)}</div>` });
        slot.querySelector('[data-pick]').addEventListener('change', e => { st.sel = e.target.value; W.redraw(slot, draw, '[data-pick]'); });
      }
      slot.addEventListener('click', e => {
        const g = e.target.closest('[data-t]'); if (g) { st.sel = g.dataset.t; W.redraw(slot, draw, `[data-t="${st.sel}"]`); return; }
        const go = e.target.closest('[data-go]'); if (go) { st.sel = go.dataset.go; W.redraw(slot, draw); const sv = slot.querySelector('.erd-w'); sv && sv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
        const dl = e.target.closest('[data-dl]'); if (dl) { const base = t('dm.file'); if (dl.dataset.dl === 'sql') download(base + '-' + P() + '.sql', sqlText(), 'text/plain;charset=utf-8'); else download(base + '-' + P() + '.csv', csvText(), 'text/csv;charset=utf-8'); }
      });
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ facts × dimensions
  W.register('dmBus', {
    mount(slot) {
      const tbs = DM.tables();
      const rows = tbs.filter(x => x.kind !== 'dim' || x.id === 'installed_unit');
      const dims = tbs.filter(x => x.kind === 'dim' && x.id !== 'installed_unit' && rows.some(r => DM.cols(r).some(c => DM.fkTarget(c) === x.id)));
      const body = rows.map(r => {
        const fk = new Set(DM.cols(r).map(DM.fkTarget).filter(Boolean));
        return `<tr><th scope="row"><code>${esc(r.id)}</code><small>${esc(p(r.grain))}</small></th>${dims.map(d => `<td class="c">${fk.has(d.id) ? `<span class="dot" aria-label="${esc(t('dm.yes'))}">●</span>` : ''}</td>`).join('')}</tr>`;
      }).join('');
      slot.innerHTML = W.card({ title: t('dm.bus.title'), per: t('dm.bus.per', { p: t('preset.' + P()) }), chips: [],
        body: `<div class="tscroll"><table class="tbl bus"><thead><tr><th>${esc(t('dm.bus.fact'))}</th>${dims.map(d => `<th class="c"><code>${esc(d.id)}</code></th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div><p class="cap">${esc(t('dm.bus.cap'))}</p>` });
      return { destroy() { } };
    }
  });

  // ------------------------------------------------------------ the recipe: which formulas open with the tables you have
  W.register('dmRecipe', {
    mount(slot, opts) {
      const st = { have: null };
      const upTo = n => new Set(DM.tables().filter(x => DM.step(x) <= n).map(x => x.id));
      function draw() {
        const tbs = DM.tables(); if (!st.have) st.have = upTo(1);
        const fs = DM.dataFormulas(), openF = fs.filter(f => DM.open(f, st.have));
        const chs = [...new Set(fs.map(f => f.chapter))].sort((a, b) => a - b);
        const per = chs.map(n => { const a = fs.filter(f => f.chapter === n), o = a.filter(f => DM.open(f, st.have)); return { n, a: a.length, o: o.length }; });
        const full = per.filter(x => x.o === x.a).length;
        // the table that opens most formulas on its own next
        let best = null; tbs.filter(x => !st.have.has(x.id)).forEach(x => { const h = new Set(st.have); h.add(x.id); const g = fs.filter(f => DM.open(f, h)).length - openF.length; if (!best || g > best.g) best = { x, g }; });
        const steps = [1, 2, 3, 4].map(s => {
          const list = tbs.filter(x => DM.step(x) === s);
          return `<fieldset class="dm-st"><legend><b>${esc(t('dm.step', { n: s }))}</b> ${esc(t('dm.rec.s' + s))}</legend>${list.map(x => `<label class="dm-ck"><input type="checkbox" data-tb="${x.id}"${st.have.has(x.id) ? ' checked' : ''}><span><code>${esc(x.id).replace(/_/g, '_<wbr>')}</code><small>${esc(p(x.name))}</small></span></label>`).join('')}</fieldset>`;
        }).join('');
        const cur = [1, 2, 3, 4].find(n => { const u = upTo(n); return u.size === st.have.size && [...u].every(x => st.have.has(x)); });
        const btns = [1, 2, 3, 4].map(n => `<button type="button" class="ib" data-up="${n}" aria-pressed="${cur === n}">${esc(n === 1 ? t('dm.step', { n: 1 }) : n === 4 ? t('dm.rec.all') : t('dm.rec.upto', { n }))}</button>`).join('');
        const bars = per.map(x => `<div class="hbr"><span>${x.n} · ${esc(t('ch.' + x.n + '.title'))}</span><span class="hbb"><i class="ac" style="width:${(x.o / x.a * 100).toFixed(1)}%"></i></span><span class="hbv">${x.o} / ${x.a}</span></div>`).join('');
        slot.innerHTML = W.card({ title: t('dm.rec.title'), per: t('preset.' + P()), chips: [W.chipLive()],
          body: `<div class="dm-btns" role="group" aria-label="${esc(t('dm.rec.quick'))}">${btns}</div><div class="dm-steps">${steps}</div>
            <div class="kpis3"><div><small>${esc(t('dm.rec.k1'))}</small><b>${F.num('share', { x: openF.length, n: fs.length }, Fmt.pct(openF.length / fs.length, 0))}</b> <span class="mut">${esc(t('dm.rec.of', { a: openF.length, b: fs.length }))}</span></div>
              <div><small>${esc(t('dm.rec.k2'))}</small><b>${full} / ${chs.length}</b></div>
              <div><small>${esc(t('dm.rec.k3'))}</small><b class="nx">${best && best.g > 0 ? `<code>${esc(best.x.id)}</code> <span class="pos">+${best.g}</span>` : esc(best ? t('dm.rec.none') : t('dm.rec.done'))}</b></div></div>
            <div class="dm-sub">${esc(t('dm.rec.bars'))}</div><div class="hbar">${bars}</div><p class="cap">${esc(t('dm.rec.cap'))}</p>` });
      }
      slot.addEventListener('change', e => { const c = e.target.closest('[data-tb]'); if (!c) return; if (c.checked) st.have.add(c.dataset.tb); else st.have.delete(c.dataset.tb); W.redraw(slot, draw, `[data-tb="${c.dataset.tb}"]`); });
      slot.addEventListener('click', e => { const b = e.target.closest('[data-up]'); if (!b) return; st.have = upTo(+b.dataset.up); W.redraw(slot, draw, `[data-up="${b.dataset.up}"]`); });
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ data tests on the demo company
  // rate > 0: the same checks on a copy where that share of values is damaged (blanked or pointing nowhere), as in chapter 11
  function tests(rate) {
    const r = rate || 0, c = D._dm || (D._dm = {}), ck = 'tests|' + r; if (c[ck]) return c[ck];
    const ok_ = (i, k) => !(r > 0 && (Math.imul(i + 1, 2654435761) ^ Math.imul(k + 7, 40503)) >>> 0 < r * 4294967296);
    const Ln = D.lines, nC = D.customers.length, nP = D.products.length, nR = D.reps.length, out = [];
    const T = (id, kind, x, n, only) => { if (!only || only.indexOf(P()) >= 0) out.push({ id, kind, x, n }); };
    let a = 0, b = 0, s = 0, l = 0, k = 0, d = 0;
    for (let i = 0; i < Ln.n; i++) {
      if (Ln.cust[i] < nC && ok_(i, 1)) a++; if (Ln.prod[i] < nP && ok_(i, 2)) b++; if (Ln.rep[i] !== 255 && Ln.rep[i] < nR && ok_(i, 3)) s++;
      if (Ln.net[i] <= Ln.list[i] * (1 + 1e-6) && ok_(i, 4)) l++; if (Ln.cost[i] > 0 && ok_(i, 5)) k++; if (Ln.day[i] < D.meta.nDays && ok_(i, 6)) d++;
    }
    T('lineCust', 'key', a, Ln.n); T('lineProd', 'key', b, Ln.n); T('calCover', 'key', d, Ln.n);
    T('lineSeller', 'min', s, Ln.n); T('lineList', 'min', l, Ln.n); T('lineCost', 'min', k, Ln.n);
    const C = D.customers, act = C.filter(x => x.churned == null);
    T('custSeg', 'min', C.filter(x => x.segment != null && x.size && ok_(x.id, 11)).length, C.length);
    T('custTerr', 'min', C.filter(x => x.region != null && ok_(x.id, 12)).length, C.length);
    T('custOwner', 'min', act.filter(x => (x.rep !== 255 || (x.csm != null && x.csm !== 255)) && ok_(x.id, 13)).length, act.length);
    T('custWallet', 'min', C.filter(x => x.potential > 0 && ok_(x.id, 14)).length, C.length, ['distribution', 'saas']);
    const M = 36; let ok = 0, tot = 0;
    C.forEach(x => { let f = -1; for (let m = 0; m < M; m++) if (D.cube.custMonth[x.id * M + m] > 0) { f = m; break; } if (f < 0) return; tot++; if (x.acquired <= f && ok_(x.id, 15)) ok++; });
    T('custAcq', 'min', ok, tot);
    const sellers = D.reps.filter(x => x.role !== 'manager');
    T('empMgr', 'key', sellers.filter(x => x.manager != null && D.reps[x.manager] && ok_(x.id, 21)).length, sellers.length);
    T('empDates', 'key', D.reps.filter(x => (x.left == null || x.left >= x.hired) && ok_(x.id, 22)).length, nR);
    T('oppOwner', 'min', D.opps.filter(o => o.rep != null && D.reps[o.rep] && ok_(o.id, 31)).length, D.opps.length);
    const cl = D.opps.filter(o => o.status !== 'open'), lost = D.opps.filter(o => o.status === 'lost');
    T('oppClosed', 'min', cl.filter(o => o.closed != null && ok_(o.id, 32)).length, cl.length);
    T('oppLost', 'min', lost.filter(o => o.lostReason && ok_(o.id, 33)).length, lost.length);
    return (c[ck] = out);
  }
  App.dmTests = tests;
  W.register('dmTests', {
    mount(slot) {
      const st = { dmg: false };
      function draw() {
      const min = State.a('dqMin'), rate = State.a('dqCorrupt'), rs = tests(st.dmg ? rate : 0).map(r => Object.assign({ pass: r.n ? (r.kind === 'key' ? r.x === r.n : r.x / r.n >= min - 1e-12) : true }, r));
      const nOk = rs.filter(r => r.pass).length;
      const tabs = W.tabs('dmg', st.dmg ? 'd' : 'c', [['c', t('dm.t.clean')], ['d', t('dm.t.dmg', { r: Fmt.pct(rate, 0) })]]);
      const rows = rs.map(r => `<tr><th scope="row">${esc(t('dm.t.' + r.id))}<small>${esc(t('dm.t.' + r.id + '.w'))}</small></th><td>${esc(r.kind === 'key' ? t('dm.t.key') : t('dm.t.min', { min: Fmt.pct(min, 0) }))}</td><td class="r">${r.n ? F.num('share', { x: r.x, n: r.n }, Fmt.pct(r.x / r.n, 1)) : '–'}<small class="mut">${esc(t('dm.t.of', { x: Fmt.int(r.x), n: Fmt.int(r.n) }))}</small></td><td><span class="dmt ${r.pass ? 'ok' : 'no'}">${r.pass ? '✓' : '!'} ${esc(t(r.pass ? 'dm.t.ok' : 'dm.t.no'))}</span></td></tr>`).join('');
      slot.innerHTML = W.card({ title: t('dm.t.title'), per: t('dm.t.per', { ok: nOk, n: rs.length, p: t('preset.' + P()) }), chips: [W.chipLive(), W.chipAs()],
        body: `${tabs}<div class="tscroll"><table class="tbl dmt-t"><thead><tr><th>${esc(t('dm.t.check'))}</th><th>${esc(t('dm.t.rule'))}</th><th class="r">${esc(t('dm.t.value'))}</th><th>${esc(t('dm.t.status'))}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="cap">${esc(t('dm.t.cap'))}</p>` });
      }
      slot.addEventListener('click', e => { const b = e.target.closest('[data-tab="dmg"]'); if (!b) return; st.dmg = b.dataset.v === 'd'; W.redraw(slot, draw, `[data-tab="dmg"][data-v="${b.dataset.v}"]`); });
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
