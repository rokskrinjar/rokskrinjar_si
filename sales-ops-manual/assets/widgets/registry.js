/* Sales Ops Manual · chapter 13 and Studio Formulas: registry (every formula with today's value for the chosen industry),
   cheatSheet (seventeen ideas on one page), glossary (English ↔ Slovenian). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);

  // live inputs for every formula: the first chapter that lists it wins
  function liveInputs() {
    const key = 'reg|' + State.preset + '|' + JSON.stringify(State.assume);
    if (liveInputs.k === key) return liveInputs.v;
    if (liveInputs.busy) return {};
    const map = {}; liveInputs.busy = true;
    // Part I and Part II; chapter 17 (the data model) and the appendix read this map themselves, so they are skipped
    for (let n = 1; n <= 22; n++) {
      const sp = App.chapters[n]; if (n === 17 || !sp || !sp.formulas) continue;
      let list = []; try { list = sp.formulas(); } catch (e) { list = []; }
      list.forEach(x => { if (x && x.id && !map[x.id]) map[x.id] = { inputs: x.inputs, ch: n }; });
    }
    liveInputs.busy = false; liveInputs.k = key; liveInputs.v = map; return map;
  }
  App.liveInputs = liveInputs;
  const valOf = (f, live) => { if (!live) return null; try { const v = f.calc(live.inputs); return isFinite(v) ? v : null; } catch (e) { return null; } };

  // ---------------------------------------------------------------- the register
  W.register('registry', {
    mount(slot, opts) {
      const st = { ch: 0, q: '' };
      function rows() {
        const live = liveInputs(), q = st.q.trim().toLowerCase();
        return F.list.filter(f => f.presets.indexOf(State.preset) >= 0 && (!st.ch || f.chapter === st.ch)).filter(f => !q || (f.id + ' ' + I18N.p(f.name) + ' ' + I18N.p(f.plain)).toLowerCase().indexOf(q) >= 0)
          .sort((a, b) => a.chapter - b.chapter);
      }
      function list() {
        const live = liveInputs(), r = rows();
        if (!r.length) return `<p class="na">${esc(t('reg.none'))}</p>`;
        return r.map(f => { const L = live[f.id], v = valOf(f, L);
          return `<button type="button" class="fi" data-f="${f.id}"${L ? ` data-in="${esc(JSON.stringify(L.inputs))}"` : ''}><span style="min-width:0"><span class="t"><span class="rc">${f.chapter}</span>${esc(I18N.p(f.name))}</span><span class="e">${F.html(f.id, null)}</span>${opts.mode === 'full' ? `<span class="pl">${esc(I18N.p(f.plain))}</span>` : ''}</span><span class="r">${v == null ? '<span class="sm">' + esc(t('reg.noLive')) + '</span>' : Fmt.unit(v, f.out.unit)}</span></button>`; }).join('');
      }
      function draw() {
        const all = F.list.filter(f => f.presets.indexOf(State.preset) >= 0), live = liveInputs(), nLive = all.filter(f => valOf(f, live[f.id]) != null).length;
        const chs = [...new Set(all.map(f => f.chapter))].sort((a, b) => a - b);
        slot.innerHTML = W.card({ title: t('reg.title'), per: t('reg.per', { n: all.length, l: nLive, p: t('preset.' + State.preset) }), chips: [W.chipLive()],
          body: `<div class="regf"><label class="sel">${esc(t('reg.chapter'))} <select data-ch><option value="0">${esc(t('reg.all'))}</option>${chs.map(n => `<option value="${n}"${n === st.ch ? ' selected' : ''}>${n} · ${esc(t('ch.' + n + '.title'))}</option>`).join('')}</select></label>
              <label class="sel srch"><span class="vh">${esc(t('reg.search'))}</span><input type="search" data-q value="${esc(st.q)}" placeholder="${esc(t('reg.search'))}"></label></div>
            <div class="flist reg" data-list>${list()}</div><p class="cap">${esc(t('reg.cap'))}</p>` });
        const sel = slot.querySelector('[data-ch]'), qi = slot.querySelector('[data-q]');
        sel.addEventListener('change', () => { st.ch = +sel.value; slot.querySelector('[data-list]').innerHTML = list(); });
        qi.addEventListener('input', () => { st.q = qi.value; slot.querySelector('[data-list]').innerHTML = list(); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });

  // ---------------------------------------------------------------- the cheat sheet: seventeen ideas
  const CS = [
    ['revenue', { distribution: 'revId', saas: 'arrId', projects: 'projId' }, 4], ['bridge', { distribution: 'bridge', saas: 'arrBridge', projects: 'dealBridge' }, 4], ['abc', 'gini', 5], ['wallet', 'sow', 5],
    ['atRisk', { distribution: 'atRisk', saas: 'usageRisk', projects: 'atRisk' }, 5], ['clv', 'clv', 5], ['sellers', 'nreps', 6], ['visits', 'vStar', 6], ['territories', 'cvOmega', 6],
    ['target', 'quota', 7], ['discount', 'breakEven', 8], ['leakage', 'leak', 8], ['forecast', 'fcst', 9], ['accuracy', 'mape', 9], ['pipeline', 'pipeCov', 9],
    ['reorder', 'rop', 10], ['test', 'tau', 12]
  ];
  W.register('cheatSheet', {
    mount(slot) {
      const live = liveInputs();
      const rows = CS.map(([k, fid, ch]) => {
        const id = typeof fid === 'string' ? fid : fid[State.preset], f = F.get(id), ok = f && f.presets.indexOf(State.preset) >= 0, L = ok ? live[id] : null, v = ok ? valOf(f, L) : null;
        return `<tr><th scope="row">${esc(t('cs.' + k))}</th><td>${App.md(W.tpk('cs.' + k + '.f'))}</td><td class="r">${ok ? `<button type="button" class="chip" data-f="${id}"${L ? ` data-in="${esc(JSON.stringify(L.inputs))}"` : ''}>${v == null ? 'F · ' + esc(id) : esc(Fmt.unit(v, f.out.unit))}</button>` : `<span class="sm">${esc(t('cs.na'))}</span>`}</td><td>${esc(t('cs.' + k + '.w'))}</td><td class="r"><a href="${App.chapterHref(ch)}">${ch}</a></td></tr>`;
      }).join('');
      slot.innerHTML = W.card({ title: t('cs.title'), per: t('preset.' + State.preset), chips: [W.chipLive()],
        body: `<div class="tscroll"><table class="tbl cs"><thead><tr><th>${esc(t('cs.concept'))}</th><th>${esc(t('cs.rough'))}</th><th class="r">${esc(t('cs.today'))}</th><th>${esc(t('cs.plain'))}</th><th class="r">${esc(t('cs.ch'))}</th></tr></thead><tbody>${rows}</tbody></table></div>` });
      return { destroy() { } };
    }
  });

  // ---------------------------------------------------------------- glossary English ↔ Slovenian (generic terms only)
  const GL = [
    ['active customer', 'aktivni kupec'], ['annual recurring revenue (ARR)', 'letni ponavljajoči prihodek (ARR)'], ['at-risk customer', 'ogroženi kupec'], ['backtest', 'preizkus za nazaj'],
    ['bias (of a forecast)', 'pristranskost (napovedi)'], ['bootstrap', 'ponovno vzorčenje (bootstrap)'], ['capacity', 'zmogljivost'], ['churn', 'odliv'], ['cohort', 'kohorta'],
    ['confidence interval', 'interval zaupanja'], ['contribution', 'prispevek'], ['control group', 'kontrolna skupina'], ['cost of selling', 'strošek prodaje'], ['cost to serve', 'strošek oskrbe'],
    ['coverage', 'pokritost'], ['cross-selling', 'navzkrižna prodaja'], ['customer lifetime value (CLV)', 'življenjska vrednost kupca (CLV)'], ['data quality', 'kakovost podatkov'],
    ['data warehouse', 'podatkovno skladišče'], ['difference in differences', 'razlika razlik'], ['discount', 'popust'], ['expansion', 'širitev'], ['forecast', 'napoved'], ['gross margin', 'bruto marža'],
    ['headcount', 'število prodajalcev'], ['incentive plan', 'načrt nagrajevanja'], ['installed base', 'nameščena baza'], ['key account', 'ključni kupec'], ['lagging indicator', 'zaostajajoči kazalnik'],
    ['leading indicator', 'vodilni kazalnik'], ['lift', 'dvig'], ['list price', 'cenikovna cena'], ['master data', 'matični podatki'], ['mix', 'sestava (mix)'],
    ['net revenue retention (NRR)', 'neto zadržani prihodek (NRR)'], ['opportunity', 'priložnost'], ['pipeline', 'lijak priložnosti'], ['pocket price', 'dejanska cena v žepu'], ['price leakage', 'uhajanje cene'],
    ['price realisation', 'realizacija cene'], ['quota', 'prodajni cilj (kvota)'], ['ramp-up', 'uvajanje'], ['reorder point', 'točka ponovnega naročila'], ['retention', 'zadržanje'],
    ['revenue bridge', 'most prihodka'], ['run-rate', 'tekoči posel'], ['safety stock', 'varnostna zaloga'], ['seasonality', 'sezonskost'], ['seller of record', 'pripisani prodajalec'],
    ['share of wallet', 'delež denarnice'], ['survival curve', 'krivulja preživetja'], ['target attainment', 'doseganje cilja'], ['territory', 'prodajno območje (teritorij)'], ['test group', 'testna skupina'],
    ['upsell', 'dodatna prodaja'], ['visit rhythm', 'ritem obiskov'], ['wallet (potential)', 'denarnica (potencial)'], ['win rate', 'delež dobljenih poslov'], ['workload', 'obremenitev']
  ];
  W.register('glossary', {
    mount(slot) {
      const st = { q: '' };
      function list() {
        const sl = I18N.lang === 'sl', q = st.q.trim().toLowerCase();
        const r = GL.map(([en, s]) => sl ? [s, en] : [en, s]).filter(([a, b]) => !q || (a + ' ' + b).toLowerCase().indexOf(q) >= 0).sort((x, y) => x[0].localeCompare(y[0], I18N.lang));
        return r.length ? r.map(([a, b]) => `<div class="gl-r"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('') : `<p class="na">${esc(t('reg.none'))}</p>`;
      }
      slot.innerHTML = W.card({ title: t('gl.title'), per: t('gl.per', { n: GL.length }), chips: [],
        body: `<div class="regf"><label class="sel srch"><span class="vh">${esc(t('reg.search'))}</span><input type="search" data-q placeholder="${esc(t('reg.search'))}"></label></div><dl class="gl" data-list>${list()}</dl>` });
      const qi = slot.querySelector('[data-q]'); qi.addEventListener('input', () => { st.q = qi.value; slot.querySelector('[data-list]').innerHTML = list(); });
      return { destroy() { } };
    }
  });
})();
