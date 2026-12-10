/* Sales Ops Manual · data widgets for Part II (chapters 16, 18, 19 and the Studio data module):
   sorMap (systems of record), matchFunnel (matching customers between the core system and the CRM), pipeLayers (layers of the
   pipeline with last night's rows), pipeRuns (90 nightly runs, click a night for its step log), lineage (from a number back to
   the source), catalog (metrics catalogue with CSV), dgRaci (who owns, stewards and keeps each entity), dqScore (six dimensions). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const sysName = s => t('dops.sys.' + s);
  const pctD = v => Fmt.pct(v, Math.abs(v * 100 - Math.round(v * 100)) > 1e-9 ? 1 : 0);
  const clock = h => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const dateL = d => new Intl.DateTimeFormat(I18N.locale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d);
  const dateW = d => new Intl.DateTimeFormat(I18N.locale(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d);

  // ------------------------------------------------------------ systems of record
  W.register('sorMap', {
    mount(slot) {
      const draw = () => {
        const E = DOPS.ENTITIES(), S = DOPS.SYSTEMS.filter(DOPS.sysOn);
        const head = `<tr><th>${esc(t('dops.entity'))}</th>${S.map(s => `<th class="c">${esc(sysName(s))}</th>`).join('')}</tr>`;
        const body = E.map(e => `<tr><th scope="row">${esc(t('dops.ent.' + e.k))}</th>${S.map(s => `<td class="c">${e.sor === s ? `<span class="sor" title="${esc(t('dops.sor'))}">●</span>` : e.copies.indexOf(s) >= 0 ? `<span class="cpy" title="${esc(t('dops.copy'))}">○</span>` : ''}</td>`).join('')}</tr>`).join('');
        const nCopies = E.reduce((a, e) => a + e.copies.length, 0);
        slot.innerHTML = W.card({ title: t('dops.sor.title'), per: t('preset.' + State.preset), chips: [W.chipSyn()],
          body: `<div class="tscroll"><table class="tbl sorm"><thead>${head}</thead><tbody>${body}</tbody></table></div>
            <div class="legend"><span><b class="sor">●</b>${esc(t('dops.sor'))}</span><span><b class="cpy">○</b>${esc(t('dops.copy'))}</span></div>
            <p class="insight">${App.md('dops.sor.ins', { e: E.length, c: nCopies })}</p>` });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ matching customers
  W.register('matchFunnel', {
    mount(slot) {
      const draw = () => {
        const s = SO.sources(), w = W.width(slot, 300) - 40;
        const rows = [['crm', s.crm, 'base'], ['exact', s.exact, 'ok'], ['byName', s.byName, 'ok'], ['review', s.review, 'warn']];
        const max = s.crm, lw = Math.min(210, w * .42), bw = w - lw - 70;
        let svg = `<svg class="ch mfun" viewBox="0 0 ${w} ${rows.length * 34 + 6}" role="img" aria-label="${esc(t('dops.match.title'))}">`;
        rows.forEach(([k, v, c], i) => { const y = 4 + i * 34, ww = Math.max(2, v / max * bw);
          svg += `<text class="ml" x="${lw - 10}" y="${y + 17}" text-anchor="end">${esc(t('dops.match.' + k))}</text><rect class="mb ${c}" x="${lw}" y="${y + 4}" width="${ww}" height="20" rx="3"/><text class="mv" x="${lw + ww + 8}" y="${y + 19}">${Fmt.int(v)}</text>`; });
        svg += '</svg>';
        const ex = s.examples.map(x => `<tr><td>${esc(x.a)}</td><td>${esc(x.b)}</td><td>${esc(t('dops.rule.' + x.rule))}</td><td>${x.other ? esc(t('dops.ex.other')) : '–'}</td></tr>`).join('');
        slot.innerHTML = W.card({ title: t('dops.match.title'), per: t('dops.match.per', { erp: Fmt.int(s.erp), crm: Fmt.int(s.crm) }), chips: [W.chipLive(), W.chipAs()],
          body: `${svg}
            <p class="insight">${App.md('dops.match.ins', { r: F.num('matchRate', { e: s.exact, m: s.byName, n: s.crm }, Fmt.pct(s.matchRate, 1)), d: F.num('dupShare', { d: s.dups, n: s.crm }, Fmt.pct(s.dupShare, 1)), q: Fmt.int(s.review), two: F.num('share', { x: s.revTwice, n: s.rv }, Fmt.eurK(s.revTwice)) })}</p>
            <div class="dm-sub">${esc(t('dops.ex.h'))}</div><div class="tscroll"><table class="tbl mex"><thead><tr><th>${esc(t('dops.ex.a'))}</th><th>${esc(t('dops.ex.b'))}</th><th>${esc(t('dops.ex.rule'))}</th><th>${esc(t('dops.ex.owner'))}</th></tr></thead><tbody>${ex}</tbody></table></div>
            <p class="cap">${esc(t('dops.match.cap'))}</p>` });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ layers of the pipeline
  W.register('pipeLayers', {
    mount(slot) {
      const draw = () => {
        const R = SO.pipeRuns(), last = R.days.filter(d => d.work).slice(-1)[0], rows = k => last.steps.find(x => x.k === k).rows;
        const L = [
          { k: 'src', n: DOPS.SYSTEMS.filter(DOPS.sysOn).length, u: 'dops.lay.u.sys' },
          { k: 'raw', n: rows('extract') + rows('crm'), u: 'dops.lay.u.rows' },
          { k: 'stage', n: rows('stage'), u: 'dops.lay.u.rows' },
          { k: 'model', n: DM.tables().length, u: 'dops.lay.u.tables' },
          { k: 'metrics', n: rows('metrics'), u: 'dops.lay.u.metrics' },
          { k: 'serve', n: rows('publish'), u: 'dops.lay.u.lists' }
        ];
        const html = `<div class="play">${L.map((x, i) => `${i ? '<span class="parr" aria-hidden="true">→</span>' : ''}<div class="pl-b pl-${x.k}"><div class="pl-t">${esc(t('dops.lay.' + x.k))}</div><div class="pl-d">${esc(t('dops.lay.' + x.k + '.d'))}</div><div class="pl-n"><b>${Fmt.int(x.n)}</b> ${esc(t(x.u))}</div></div>`).join('')}</div>
          <div class="pback"><span aria-hidden="true">↩</span> ${App.md('dops.lay.back', { n: Fmt.int(rows('publish')) })}</div>`;
        slot.innerHTML = W.card({ title: t('dops.lay.title'), per: t('dops.lay.per', { d: dateW(last.date) }), chips: [W.chipLive(), W.chipSyn()], body: html + `<p class="cap">${esc(t('dops.lay.cap'))}</p>` });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ 90 nightly runs
  W.register('pipeRuns', {
    mount(slot) {
      const st = { sel: null };
      const draw = () => {
        const R = SO.pipeRuns(), sla = State.a('slaHour');
        if (st.sel == null || !R.days.find(d => d.d === st.sel)) { const f = R.days.filter(d => d.status === 'failed').slice(-1)[0]; st.sel = (f || R.days[R.days.length - 1]).d; }
        const sel = R.days.find(d => d.d === st.sel);
        const cells = R.days.map(d => `<button type="button" class="rn rn-${d.status}${d.d === st.sel ? ' on' : ''}${d.work ? '' : ' we'}" data-rn="${d.d}" aria-label="${esc(dateW(d.date) + ': ' + t('dops.run.' + d.status))}" title="${esc(dateW(d.date) + ' · ' + t('dops.run.' + d.status))}"></button>`).join('');
        const log = sel.steps.map(x => `<tr class="${x.st}"><td>${esc(t('dops.step.' + x.k))}</td><td class="r">${Fmt.int(x.rows)}</td><td class="r">${x.st === 'skipped' ? '–' : F.num('loadTime', { r: x.rows, v: R.rate }, Fmt.num(x.min, x.min < 10 ? 1 : 0) + ' min', { noBadge: true })}</td><td><span class="stt-${x.st}">${esc(t('dops.st.' + x.st))}</span></td></tr>`).join('');
        const endTxt = sel.status === 'failed' ? t('dops.run.stale') : t('dops.run.end', { h: clock(sel.end) });
        slot.innerHTML = W.card({ title: t('dops.run.title'), per: t('dops.run.per', { n: R.N, sla: clock(sla) }), chips: [W.chipSyn(), W.chipAs()],
          body: `<div class="rns" role="group" aria-label="${esc(t('dops.run.title'))}">${cells}</div>
            <div class="legend"><span><i class="rn-ok"></i>${esc(t('dops.run.ok'))}</span><span><i class="rn-late"></i>${esc(t('dops.run.late'))}</span><span><i class="rn-failed"></i>${esc(t('dops.run.failed'))}</span></div>
            <p class="insight">${App.md('dops.run.ins', { f: F.num('freshness', { k: R.onTime, n: R.N }, Fmt.pct(R.fresh, 1)), late: R.late, failed: R.failed, bar: pctD(State.a('freshMin')) })}</p>
            <div class="dm-sub">${esc(dateW(sel.date))} · ${esc(t('dops.run.' + sel.status))} · ${esc(endTxt)}</div>
            <div class="tscroll"><table class="tbl rlog"><thead><tr><th>${esc(t('dops.step'))}</th><th class="r">${esc(t('dops.rows'))}</th><th class="r">${esc(t('dops.time'))}</th><th>${esc(t('path.gates.status'))}</th></tr></thead><tbody>${log}</tbody></table></div>
            <p class="cap">${esc(t('dops.run.cap'))}</p>` });
        slot.querySelectorAll('[data-rn]').forEach(b => b.addEventListener('click', () => { st.sel = +b.dataset.rn; W.redraw(slot, draw, `[data-rn="${st.sel}"]`); }));
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ lineage: from a number back to the source
  W.register('lineage', {
    mount(slot) {
      const st = { fid: State.LS.get('lineage') || 'shareAtTarget' };
      const draw = () => {
        const cat = SO.catalog().filter(x => x.data);
        if (!cat.find(x => x.id === st.fid)) st.fid = cat[0].id;
        const L = SO.lineage(st.fid), f = F.get(st.fid), E = DOPS.ENTITIES();
        const sel = `<label class="sel lin-pick">${esc(t('dops.lin.pick'))} <select data-lin>${cat.map(x => `<option value="${x.id}"${x.id === st.fid ? ' selected' : ''}>${x.ch} · ${esc(x.name)}</option>`).join('')}</select></label>`;
        const col = (h, items) => `<div class="lin-c"><div class="lin-h">${esc(t(h))}</div>${items.join('')}</div>`;
        const html = `<div class="lin">${col('dops.lin.kpi', [`<button type="button" class="lin-i kpi" data-f="${f.id}">${esc(I18N.p(f.name))}<small>${esc(t('dops.lin.owner'))}: ${esc(t('dops.role.' + (DOPS.CH_OWNER[f.chapter] || 'ops')))}</small></button>`])}
          <span class="parr" aria-hidden="true">←</span>${col('dops.lin.tables', L.tabs.map(x => `<div class="lin-i"><code>${esc(x)}</code></div>`))}
          <span class="parr" aria-hidden="true">←</span>${col('dops.lin.sys', L.sys.map(s => { const owns = E.filter(e => e.sor === s).map(e => t('dops.ent.' + e.k)); return `<div class="lin-i">${esc(sysName(s))}${owns.length ? `<small>${esc(t('dops.sor'))}: ${esc(owns.join(', '))}</small>` : ''}</div>`; }))}</div>`;
        slot.innerHTML = W.card({ title: t('dops.lin.title'), per: t('preset.' + State.preset), chips: [W.chipLive()], body: sel + html + `<p class="cap">${esc(t('dops.lin.cap'))}</p>` });
        slot.querySelector('[data-lin]').addEventListener('change', e => { st.fid = e.target.value; State.LS.set('lineage', st.fid); W.redraw(slot, draw, '[data-lin]'); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ metrics catalogue
  W.register('catalog', {
    mount(slot, opts) {
      const st = { q: '' };
      const draw = () => {
        const all = SO.catalog(), q = st.q.toLowerCase(), rows = all.filter(x => !q || (x.id + ' ' + x.name + ' ' + x.plain).toLowerCase().indexOf(q) >= 0);
        const lim = opts && opts.mode === 'full' ? rows.length : Math.min(rows.length, 14);
        const body = rows.slice(0, lim).map(x => `<tr><td><button type="button" class="plink" data-f="${x.id}">${esc(x.name)}</button><div class="cat-p">${esc(x.plain)}</div></td><td>${x.tabs.length ? x.tabs.map(tb => `<code>${esc(tb)}</code>`).join(' ') : `<span class="mut">${esc(t('dops.cat.noData'))}</span>`}</td><td>${esc(t('dops.role.' + x.owner))}</td><td class="r">${App.chapterInfo(x.ch) && App.chapterInfo(x.ch).ready ? `<a href="${App.chapterHref(x.ch)}">${x.ch}</a>` : x.ch}</td></tr>`).join('');
        slot.innerHTML = W.card({ title: t('dops.cat.title'), per: t('dops.cat.per', { n: all.length, d: all.filter(x => x.data).length }), chips: [W.chipLive()],
          body: `<div class="regf"><label class="sel">${esc(t('reg.search'))} <input type="search" data-cq value="${esc(st.q)}"></label><button type="button" class="ib" data-ccsv>${esc(t('dops.cat.csv'))}</button></div>
            <div class="tscroll"><table class="tbl cat"><thead><tr><th>${esc(t('dops.cat.metric'))}</th><th>${esc(t('dops.lin.tables'))}</th><th>${esc(t('dops.lin.owner'))}</th><th class="r">${esc(t('reg.chapter'))}</th></tr></thead><tbody>${body}</tbody></table></div>
            ${lim < rows.length ? `<p class="cap">${esc(t('dops.cat.more', { n: rows.length - lim }))}</p>` : ''}<p class="cap">${esc(t('dops.cat.cap'))}</p>` });
        const inp = slot.querySelector('[data-cq]');
        inp.addEventListener('input', () => { st.q = inp.value; const pos = inp.selectionStart; draw(); const n = slot.querySelector('[data-cq]'); n.focus(); n.setSelectionRange(pos, pos); });
        slot.querySelector('[data-ccsv]').addEventListener('click', () => {
          const q2 = s => '"' + String(s).replace(/"/g, '""') + '"';
          const csv = ['id;metric;definition;tables;source_systems;owner;chapter'].concat(all.map(x => [x.id, q2(x.name), q2(x.plain), x.tabs.join(','), x.sys.join(','), q2(t('dops.role.' + x.owner)), x.ch].join(';'))).join('\n');
          const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'metrics-catalogue-' + State.preset + '-' + State.lang + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ data roles per entity
  // owner (business), steward, custodian (keeps the system), user; roles: sales director, Sales Ops, finance, IT, marketing, HR
  const DEF = { customer: 'OSUCU-', product: '-SUCO-', price: 'USOCU-', employee: 'US-C-O', territory: 'OS-C-U', sale: 'USOCU-', opportunity: 'OSUCU-', target: 'OSUC--' };
  const CYC = ['', 'O', 'S', 'C', 'U'];
  W.register('dgRaci', {
    mount(slot) {
      const load = () => { const v = State.LS.get('dgRaci'); return DOPS.GENT.map(e => v && v[e] ? v[e].slice() : DEF[e].split('').map(c => c === '-' ? '' : c)); };
      const draw = () => {
        const m = load(), R = DOPS.ROLES;
        const probs = m.map((row, i) => { const o = row.filter(x => x === 'O').length, s = row.filter(x => x === 'S').length, c = row.filter(x => x === 'C').length; return o !== 1 ? t('dops.raci.needO', { e: t('dops.ent.' + DOPS.GENT[i]), n: o }) : !s ? t('dops.raci.needS', { e: t('dops.ent.' + DOPS.GENT[i]) }) : !c ? t('dops.raci.needC', { e: t('dops.ent.' + DOPS.GENT[i]) }) : null; }).filter(Boolean);
        const head = `<tr><th>${esc(t('dops.entity'))}</th>${R.map(r => `<th>${esc(t('dops.role.' + r))}</th>`).join('')}</tr>`;
        const body = m.map((row, i) => `<tr><td>${esc(t('dops.ent.' + DOPS.GENT[i]))}</td>${row.map((v, j) => `<td><button type="button" class="rc rc-${v || 'x'}" data-dr="${i}" data-dc="${j}" aria-label="${esc(t('dops.ent.' + DOPS.GENT[i]) + ' · ' + t('dops.role.' + R[j]) + ': ' + (v ? t('dops.raci.' + v) : t('raci.none')))}">${v || '·'}</button></td>`).join('')}</tr>`).join('');
        slot.innerHTML = W.card({ title: t('dops.raci.title'), per: t('dops.raci.per'), chips: [],
          body: `<div class="tscroll"><table class="tbl raci dgr"><thead>${head}</thead><tbody>${body}</tbody></table></div>
            <div class="legend">${CYC.slice(1).map(c => `<span><b class="rc rc-${c}">${c}</b>${esc(t('dops.raci.' + c))}</span>`).join('')}</div>
            ${probs.length ? `<div class="na warn">${probs.map(esc).join('<br>')}</div>` : `<p class="insight">${App.md('dops.raci.ok')}</p>`}
            <p class="cap">${esc(t('dops.raci.cap'))}</p><div class="acts"><button type="button" class="ib" data-drdef>${esc(t('ui.reset'))}</button></div>` });
        slot.querySelectorAll('[data-dr]').forEach(b => b.addEventListener('click', () => {
          const i = +b.dataset.dr, j = +b.dataset.dc, cur = load(); cur[i][j] = CYC[(CYC.indexOf(cur[i][j]) + 1) % CYC.length];
          const v = {}; DOPS.GENT.forEach((e, k) => v[e] = cur[k]); State.LS.set('dgRaci', v); W.redraw(slot, draw, `[data-dr="${i}"][data-dc="${j}"]`);
        }));
        slot.querySelector('[data-drdef]').addEventListener('click', () => { State.LS.del('dgRaci'); W.redraw(slot, draw, '[data-drdef]'); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ six dimensions of quality
  W.register('dqScore', {
    mount(slot) {
      const draw = () => {
        const dims = SO.dqDims(), sc = SO.dqScore(), bar = State.a('dqMin');
        const rows = dims.map(x => `<tr><th scope="row">${esc(t('dops.q.' + x.k))}</th><td>${esc(t('dops.q.' + x.k + '.d'))}</td><td class="r">${x.v == null ? `<span class="mut">${esc(t('dops.q.sample'))}</span>` : F.num(x.fid, x.inputs, Fmt.pct(x.v, 1))}</td>
          <td>${x.v == null ? '' : `<span class="qbar"><i style="width:${(x.v * 100).toFixed(1)}%"></i><b style="left:${(bar * 100).toFixed(1)}%"></b></span>`}</td><td>${x.pass == null ? '' : `<span class="${x.pass ? 'pos' : 'neg'}">${esc(t(x.pass ? 'path.gates.pass' : 'path.gates.fail'))}</span>`}</td></tr>`).join('');
        slot.innerHTML = W.card({ title: t('dops.q.title'), per: t('dops.q.per', { b: pctD(bar) }), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="tscroll"><table class="tbl dqs"><thead><tr><th>${esc(t('dops.q.dim'))}</th><th>${esc(t('dops.q.what'))}</th><th class="r">${esc(t('path.gates.value'))}</th><th></th><th>${esc(t('path.gates.status'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
            <p class="insight">${App.md('dops.q.ins', { q: F.num('dqScore', { s: sc.sum, n: sc.n }, Fmt.pct(sc.score, 1)), p: dims.filter(x => x.pass).length, n: sc.n })}</p><p class="cap">${esc(t('dops.q.cap'))}</p>` });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });
})();
