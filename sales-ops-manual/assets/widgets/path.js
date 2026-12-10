/* Sales Ops Manual · Part II widgets (chapters 13–14, Studio "Roadmap"):
   matLevels (five levels as a staircase), matMatrix (11 dimensions × 5 levels), matProfile (profile, evidence from the data, stage),
   matQuiz (self-assessment, kept in this browser), pathGantt (six phases as a Gantt chart, printable), pathSteps (phase by phase),
   pathGates (exit criteria: measured in the data or ticked by the reader). Everything reads SO.maturity / SO.roadmap / SO.gates. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const LV = [1, 2, 3, 4, 5];
  const who = src => t('mat.who.' + (src || MAT.source()));
  const dimName = k => t('mat.dim.' + k);
  const dimOf = k => MAT.DIMS[MAT.idx(k)];
  const stageNum = (m, text, own) => F.num('matStage', { med: m.med, f: m.floorMin }, text, own ? { noBadge: true } : null);
  // profile switch (demo / your company), shown once the reader has answered every question
  const srcSeg = () => MAT.youComplete() ? `<div class="seg" role="group" aria-label="${esc(t('mat.src'))}">${['demo', 'you'].map(s => `<button type="button" data-msrc="${s}" aria-pressed="${MAT.source() === s}">${esc(t('mat.who.' + s))}</button>`).join('')}</div>` : '';
  const sizeSeg = () => `<div class="seg" role="group" aria-label="${esc(t('path.size'))}">${MAT.SIZES.map(s => `<button type="button" data-psize="${s}" aria-pressed="${MAT.size() === s}">${esc(t('path.size.' + s))}</button>`).join('')}</div>`;
  const wireSegs = slot => {
    slot.querySelectorAll('[data-msrc]').forEach(b => b.addEventListener('click', () => { MAT.setSource(b.dataset.msrc); App.render(); }));
    slot.querySelectorAll('[data-psize]').forEach(b => b.addEventListener('click', () => { MAT.setSize(b.dataset.psize); App.render(); }));
  };
  const chLinks = chs => chs.map(n => { const c = App.chapterInfo(n); if (!c) return ''; return c.ready ? `<a class="chl" href="${App.chapterHref(n)}">${esc(t('path.steps.chLink', { n: c.label }))}</a>` : `<span class="chl off">${esc(t('path.steps.coming', { n: c.label }))}</span>`; }).join(' ');
  const pctD = v => Fmt.pct(v, Math.abs(v * 100 - Math.round(v * 100)) > 1e-9 ? 1 : 0);
  const barText = e => e.better === 'band' ? t('mat.bar.band', { lo: pctD(e.bar[0]), hi: pctD(e.bar[1]) }) : t('mat.bar.' + e.better, { b: pctD(e.bar) });
  const months = v => Fmt.num(v, 1) + ' ' + t('ui.unit.months');

  // ------------------------------------------------------------ five levels
  W.register('matLevels', {
    mount(slot) {
      const draw = () => {
        const m = SO.maturity();
        const steps = LV.map(l => `<div class="mlv-s${l === m.stage ? ' on' : ''}" style="--i:${l - 1}">
          <div class="mlv-n" aria-hidden="true">${l}</div><div class="mlv-t">${esc(t('mat.lvl.' + l))}</div><div class="mlv-m">${esc(t('mat.lvl.' + l + '.motto'))}</div>
          ${l === m.stage ? `<div class="mlv-here">${stageNum(m, esc(who()))}</div>` : ''}</div>`).join('');
        const signs = LV.map(l => `<div class="mlv-d${l === m.stage ? ' on' : ''}"><span class="lvn">${l}</span><span><b>${esc(t('mat.lvl.' + l))}.</b> ${esc(t('mat.lvl.' + l + '.sign'))}</span></div>`).join('');
        slot.innerHTML = W.card({ title: t('mat.levels.title'), per: who(), chips: [srcSeg(), W.chipAs()], body: `<div class="mlv">${steps}</div><div class="mlv-ds">${signs}</div>` });
        wireSegs(slot);
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ the matrix: 11 dimensions × 5 levels
  W.register('matMatrix', {
    mount(slot) {
      const draw = () => {
        const L = MAT.levels();
        const head = `<tr><th scope="col">${esc(t('mat.matrix.dim'))}</th>${LV.map(l => `<th scope="col"><span class="lvn">${l}</span> ${esc(t('mat.lvl.' + l))}</th>`).join('')}</tr>`;
        const body = ['design', 'data', 'run'].map(g => `<tr class="mg"><th colspan="6" scope="rowgroup">${esc(t('mat.grp.' + g))}</th></tr>` + MAT.DIMS.map((d, i) => d.grp !== g ? '' : `<tr><th scope="row"><span class="code">${d.code}</span>${esc(dimName(d.k))}</th>${LV.map(l => `<td class="mc${l === L[i] ? ' on' : l === L[i] + 1 ? ' nx' : l < L[i] ? ' past' : ''}">${esc(t('mat.c.' + d.k + '.' + l))}</td>`).join('')}</tr>`).join('')).join('');
        slot.innerHTML = W.card({ title: t('mat.matrix.title'), per: t('mat.matrix.per', { who: who() }), chips: [srcSeg()],
          body: `<div class="tscroll"><table class="tbl mmx"><thead>${head}</thead><tbody>${body}</tbody></table></div>
            <div class="legend"><span><i class="mx-on"></i>${esc(t('mat.matrix.per', { who: who() }))}</span><span><i class="mx-nx"></i>${esc(t('path.steps.need'))}</span></div><p class="cap">${esc(t('mat.matrix.cap'))}</p>` });
        wireSegs(slot);
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ profile with evidence from the data
  W.register('matProfile', {
    mount(slot) {
      const draw = () => {
        const src = MAT.source(), m = SO.maturity(), ev = SO.evidence();
        let agree = 0;
        const rows = MAT.DIMS.map((d, i) => {
          const l = m.L[i], e = ev.find(x => x.dim === d.k);
          const dots = `<span class="mdots" role="img" aria-label="${esc(t('mat.level', { n: l }))}">${LV.map(x => `<i class="${x <= l ? 'f' : ''}"></i>`).join('')}<b>${l}</b></span>`;
          let evc = `<span class="mut">${esc(t('mat.v.none'))}</span>`, vc = '';
          if (e) {
            const v = SO.evidenceVerdict(e, l); if (v === 'agree') agree++;
            evc = `<span class="mev"><span class="mev-l">${esc(t('mat.ev.' + e.k))}</span> ${F.num(e.fid, e.inputs, Fmt.pct(e.v, 1))} <span class="mut">${esc(barText(e))}</span></span>`;
            vc = `<span class="chip mv-${v}">${esc(t('mat.v.' + v))}</span>`;
          }
          return `<tr${d.grp === 'data' ? ' class="mdata"' : ''}><th scope="row"><span class="code">${d.code}</span>${esc(dimName(d.k))}</th><td>${dots}</td><td>${evc}</td><td>${vc}</td></tr>`;
        }).join('');
        const sand = m.sand.length ? m.sand.map(x => `<div class="na warn">${App.md('mat.profile.sand', { d: esc(dimName(x.k)), l: x.l, f: m.floorMin })}</div>`).join('') : `<p class="cap">${esc(t('mat.profile.noSand'))}</p>`;
        slot.innerHTML = W.card({ title: t('mat.profile.title'), per: t('mat.profile.per', { who: who(), p: t('preset.' + State.preset) }), chips: [srcSeg(), W.chipLive(), W.chipAs()],
          body: `<div class="tscroll"><table class="tbl mpr"><thead><tr><th>${esc(t('mat.matrix.dim'))}</th><th>${esc(t('mat.profile.self'))}</th><th>${esc(t('mat.profile.ev'))}</th><th>${esc(t('mat.profile.verdict'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
            <p class="insight">${App.md('mat.profile.insight', { s: stageNum(m, String(m.stage)), name: esc(t('mat.lvl.' + m.stage)), w: esc(dimName(m.weakest.k)), n: ev.length, a: agree })}</p>${sand}<p class="cap">${esc(t('mat.profile.cap'))}</p>` });
        wireSegs(slot);
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ self-assessment
  W.register('matQuiz', {
    mount(slot) {
      const draw = () => {
        const v = MAT.you(), n = v.filter(x => x).length, N = MAT.DIMS.length, done = n === N;
        const qs = MAT.DIMS.map((d, i) => `<fieldset class="mq"><legend><span class="code">${d.code}</span>${esc(t('mat.q.' + d.k))}</legend>
          ${LV.map(l => `<label class="mq-o${v[i] === l ? ' on' : ''}"><input type="radio" name="mq-${i}" value="${l}"${v[i] === l ? ' checked' : ''} data-mq="${i}"><span class="mq-l">${l}</span><span>${esc(t('mat.c.' + d.k + '.' + l))}</span></label>`).join('')}</fieldset>`).join('');
        const m = done ? SO.maturity(v) : null;
        slot.innerHTML = W.card({ title: t('mat.quiz.title'), per: t('mat.quiz.per', { n, N }), chips: [],
          body: `<p class="${done ? 'insight' : 'cap'}">${done ? App.md('mat.quiz.done', { s: stageNum(m, String(m.stage), true) }) : esc(t('mat.quiz.todo'))}</p>
            <div class="mqs">${qs}</div><div class="acts"><button type="button" class="ib" data-mcopy>${esc(t('mat.quiz.copy'))}</button><button type="button" class="ib" data-mclear>${esc(t('mat.quiz.clear'))}</button></div>` });
        slot.querySelectorAll('[data-mq]').forEach(r => r.addEventListener('change', () => {
          const cur = MAT.you().slice(); cur[+r.dataset.mq] = +r.value; MAT.setYou(cur);
          if (MAT.youComplete()) { MAT.setSource('you'); App.render(); } else W.redraw(slot, draw, `[name="mq-${r.dataset.mq}"][value="${r.value}"]`);
        }));
        slot.querySelector('[data-mcopy]').addEventListener('click', () => { MAT.setYou(MAT.demo()); MAT.setSource('you'); App.render(); });
        slot.querySelector('[data-mclear]').addEventListener('click', () => { State.LS.del('matYou'); MAT.setSource('demo'); App.render(); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ Gantt chart of the six phases
  W.register('pathGantt', {
    mount(slot, opts) {
      const draw = () => {
        const R = SO.roadmap(), w = W.width(slot, 300) - 36, narrow = w < 560;
        const lw = narrow ? 0 : 190, rowH = narrow ? 46 : 36, top = 8, x0 = lw + 4, x1 = w - 70;
        const span = Math.max(R.total, ...R.phases.map(p => p.done ? p.start + p.Tbar * p.s : p.end), 1);
        const step = span > 30 ? 6 : 3, max = Math.ceil(span / step) * step, xs = v => x0 + v / max * (x1 - x0);
        const H = top + R.phases.length * rowH + 30;
        let s = `<svg class="ch gantt" viewBox="0 0 ${w} ${H}" role="img" aria-label="${esc(t('path.gantt.title'))}">`;
        for (let v = 0; v <= max + 1e-9; v += step) s += `<line class="gl" x1="${xs(v)}" x2="${xs(v)}" y1="${top}" y2="${H - 24}"/><text class="sm" x="${xs(v)}" y="${H - 8}" text-anchor="middle">${Fmt.num(v, 0)}</text>`;
        s += `<text class="sm" x="${x1 + 8}" y="${H - 8}">${esc(t('path.gantt.month'))}</text>`;
        R.phases.forEach((p, i) => {
          const y = top + i * rowH, by = narrow ? y + 20 : y + 8, bh = narrow ? 18 : 20, name = `${i} · ${t('path.' + p.k + '.name')}`;
          s += narrow ? `<text class="gn" x="${x0}" y="${y + 13}">${esc(name)}</text>` : W.lines(lw - 10, y + 22 - (W.wrap(name, 26).length - 1) * 7, W.wrap(name, 26), 'gn', 'end', 14);
          const inp = esc(JSON.stringify({ Tb: p.Tbar, s: p.s, no: p.unmet.length, n: p.n }));
          if (p.done) {
            const ww = Math.max(4, xs(p.start + p.Tbar * p.s) - xs(p.start));
            s += `<rect class="gb pl" x="${xs(p.start)}" y="${by}" width="${ww}" height="${bh}" rx="3" role="button" tabindex="0" data-f="phaseDur" data-in="${inp}" aria-label="${esc(name + ': ' + t('path.gantt.reached'))}"/><text class="sm" x="${xs(p.start) + ww + 6}" y="${by + bh / 2 + 4}">${esc(t('path.gantt.reached'))}</text>`;
          } else {
            const ww = Math.max(3, xs(p.end) - xs(p.start));
            s += `<rect class="gb${i === 5 ? ' open' : ''}" x="${xs(p.start)}" y="${by}" width="${ww}" height="${bh}" rx="3" role="button" tabindex="0" data-f="phaseDur" data-in="${inp}" aria-label="${esc(name + ': ' + months(p.T))}"/><text class="sm v" x="${xs(p.end) + 6}" y="${by + bh / 2 + 4}">${esc(Fmt.num(p.T, 1))}${i === 5 ? ' →' : ''}</text>`;
          }
        });
        s += '</svg>';
        const tot = F.num('roadTotal', Object.fromEntries(R.phases.map((p, i) => ['t' + i, p.T])), months(R.total));
        const print = opts && opts.mode === 'full' ? `<button type="button" class="ib" data-pprint>${esc(t('path.print'))}</button>` : '';
        slot.innerHTML = W.card({ title: t('path.gantt.title'), per: t('path.gantt.per', { size: t('path.size.' + R.size), who: who() }), chips: [sizeSeg(), srcSeg(), W.chipAs()],
          body: `${s}<div class="gsum"><span>${esc(t('path.gantt.total'))}: <b>${tot}</b></span>${print}</div>
            <div class="legend gantt-leg"><span><i class="pA"></i>${esc(t('path.steps.need'))}</span><span><i class="pl"></i>${esc(t('path.gantt.reached'))}</span></div><p class="cap">${esc(t('path.gantt.cap'))}</p>` });
        wireSegs(slot);
        const pb = slot.querySelector('[data-pprint]');
        if (pb) pb.addEventListener('click', () => { const ds = [...document.querySelectorAll('.psteps details')], was = ds.map(d => d.open); ds.forEach(d => d.open = true); document.body.classList.add('print-path'); setTimeout(() => { window.print(); document.body.classList.remove('print-path'); ds.forEach((d, i) => d.open = was[i]); }, 30); });
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ phase by phase
  W.register('pathSteps', {
    mount(slot) {
      const draw = () => {
        const R = SO.roadmap(), all = State.LS.get('pathAll') === 1, first = R.phases.findIndex(p => p.T > 0 && p.i > 0);
        const gates = MAT.GATES;
        const ph = R.phases.map((p, i) => {
          const need = p.steps.filter(x => x.need), shown = all ? p.steps : need;
          const byLv = {}; p.targets.forEach(([k, l]) => (byLv[l] = byLv[l] || []).push(k));
          const tgt = p.targets.length ? Object.keys(byLv).map(l => t('path.steps.target', { dims: byLv[l].map(k => dimOf(k).code).join(', '), l })).join(' ') : t('path.steps.always');
          const list = shown.length ? `<ol class="pst">${shown.map(x => `<li class="${x.need ? '' : 'done'}">${x.dim ? `<span class="code" title="${esc(dimName(x.dim))}">${dimOf(x.dim).code}</span>` : '<span class="code">·</span>'}<span class="tx">${esc(t('path.st.' + x.k))} ${chLinks(x.ch)}</span></li>`).join('')}</ol>` : `<p class="cap">${esc(t(p.done ? 'path.steps.reachedAll' : 'path.steps.none'))}</p>`;
          const g = gates.filter(x => x.ph === p.k).map(x => esc(t('path.gate.' + x.k))).join(' · ');
          const meta = p.done ? t('path.gantt.reached') : months(p.T);
          return `<details${i === Math.max(0, first) ? ' open' : ''}><summary><span class="rs-n">${i}</span><span class="rs-t">${esc(t('path.' + p.k + '.name'))}</span><span class="rs-m">${esc(meta)} · ${esc(t('path.steps.count', { n: need.length }))}</span></summary>
            <div class="rs-b"><p class="rs-g">${esc(t('path.' + p.k + '.goal'))} <span class="mut">${esc(tgt)}</span></p>${list}
            <p class="rs-o"><b>${esc(t('path.steps.out'))}:</b> ${esc(t('path.' + p.k + '.out'))}</p><p class="rs-o"><b>${esc(t('path.steps.gate'))}:</b> ${g}</p></div></details>`;
        }).join('');
        slot.innerHTML = W.card({ title: t('path.steps.title'), per: who(), chips: [`<div class="seg" role="group" aria-label="${esc(t('path.steps.title'))}"><button type="button" data-pall="0" aria-pressed="${!all}">${esc(t('path.steps.need'))}</button><button type="button" data-pall="1" aria-pressed="${all}">${esc(t('path.steps.all'))}</button></div>`],
          body: `<div class="psteps">${ph}</div>` });
        slot.querySelectorAll('[data-pall]').forEach(b => b.addEventListener('click', () => { State.LS.set('pathAll', +b.dataset.pall); W.redraw(slot, draw, `[data-pall="${b.dataset.pall}"]`); }));
      };
      draw(); return { update: draw, destroy() { } };
    }
  });

  // ------------------------------------------------------------ gates
  W.register('pathGates', {
    mount(slot) {
      const draw = () => {
        const G = SO.gates(), p = G.filter(g => g.pass).length;
        const rows = MAT.PHASES.map((ph, i) => {
          const gs = G.filter(g => g.ph === ph.k); if (!gs.length) return '';
          return `<tr class="mg"><th colspan="3" scope="rowgroup">${i} · ${esc(t('path.' + ph.k + '.name'))}</th></tr>` + gs.map(g => {
            const val = g.m ? `${F.num(g.fid, g.inputs, Fmt.pct(g.v, 1))} <span class="mut">${esc(barText(g))}</span>` : `<button type="button" class="chip btn" data-gate="${g.k}" aria-pressed="${g.pass}">${g.pass ? '✓ ' : ''}${esc(t('path.gates.tick'))}</button>`;
            return `<tr><td>${esc(t('path.gate.' + g.k))}${g.m ? ` <span class="chip">${esc(t('path.gates.measured'))}</span>` : ''}</td><td>${val}</td><td><span class="${g.pass ? 'pos' : 'neg'}">${esc(t(g.pass ? 'path.gates.pass' : 'path.gates.fail'))}</span></td></tr>`;
          }).join('');
        }).join('');
        slot.innerHTML = W.card({ title: t('path.gates.title'), per: t('path.gates.per', { p, n: G.length }), chips: [W.chipLive(), W.chipAs()],
          body: `<div class="tscroll"><table class="tbl pgt"><thead><tr><th>${esc(t('path.gates.gate'))}</th><th>${esc(t('path.gates.value'))}</th><th>${esc(t('path.gates.status'))}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="cap">${esc(t('path.gates.cap'))}</p>` });
        slot.querySelectorAll('[data-gate]').forEach(b => b.addEventListener('click', () => { SO.setGate(b.dataset.gate, b.getAttribute('aria-pressed') !== 'true'); W.redraw(slot, draw, `[data-gate="${b.dataset.gate}"]`); }));
      };
      draw(); return { update: draw, destroy() { } };
    }
  });
})();
