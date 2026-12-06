/* Sales Ops Manual · formula register F, a small TeX-subset renderer (no KaTeX/MathJax) and the formula drawer.
   A formula's tex uses @key placeholders: rendered as the input's symbol in the exact view and as the formatted value
   in the "with values" view. @= stands for the result symbol. */
(function () {
  'use strict';
  const F = window.F = { list: [], byId: {}, unknown: new Set() };

  // ------------------------------------------------------------------ renderer
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω' };
  const SYM = { cdot: '·', times: '×', le: '≤', ge: '≥', leq: '≤', geq: '≥', approx: '≈', ne: '≠', neq: '≠', to: '→', rightarrow: '→', Rightarrow: '⇒', infty: '∞', in: '∈', pm: '±', ldots: '…', cdots: '⋯', partial: '∂', lceil: '⌈', rceil: '⌉', lfloor: '⌊', rfloor: '⌋', mid: '|', propto: '∝', ll: '≪', gg: '≫', '%': '%', '{': '{', '}': '}', ',': ' ', ';': ' ', quad: ' ', qquad: '  ', ' ': ' ', '!': '' };
  const FUNCS = ['ln', 'log', 'exp', 'max', 'min', 'corr', 'sd', 'mean', 'arg'];
  const BIG = { sum: '∑', prod: '∏', int: '∫' };
  const OPS = '+-=<>·×≤≥≈≠→⇒∈±/,:|';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function tokenize(s) {
    const t = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        if (s[i + 1] === '\\') { t.push({ t: 'nl' }); i += 2; continue; }
        const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i)); t.push({ t: 'cmd', v: m[1] }); i += m[0].length;
        if (/^[A-Za-z]/.test(m[1])) while (s[i] === ' ') i++;
        continue;
      }
      if (c === '{' || c === '}' || c === '^' || c === '_' || c === '&') { t.push({ t: c }); i++; continue; }
      if (c === ' ') { i++; continue; }
      t.push({ t: 'ch', v: c }); i++;
    }
    return t;
  }
  function Parser(tokens) { this.k = tokens; this.i = 0; }
  Parser.prototype.peek = function () { return this.k[this.i]; };
  Parser.prototype.next = function () { return this.k[this.i++]; };
  Parser.prototype.group = function () {
    const tk = this.peek(); if (!tk) return '';
    if (tk.t === '{') { this.next(); const h = this.seq('}'); this.next(); return h; }
    return this.atom();
  };
  Parser.prototype.rawGroup = function () {
    if (!this.peek() || this.peek().t !== '{') return '';
    this.next(); let s = '', depth = 1;
    while (this.peek()) { const tk = this.next(); if (tk.t === '{') depth++; if (tk.t === '}' && !--depth) break; s += tk.t === 'ch' ? tk.v : tk.t === 'cmd' ? (SYM[tk.v] || GREEK[tk.v] || tk.v) : tk.t === '^' || tk.t === '_' ? tk.t : ''; }
    return s;
  };
  Parser.prototype.seq = function (until) {
    let h = '';
    while (this.peek() && this.peek().t !== until && !(until === '}' && this.peek().t === '}') && this.peek().t !== '&' && this.peek().t !== 'nl') {
      if (until === 'end' && this.peek().t === 'cmd' && this.peek().v === 'end') break;
      if (until === 'right' && this.peek().t === 'cmd' && this.peek().v === 'right') break;
      h += this.scripted(this.atom());
    }
    return h;
  };
  Parser.prototype.scripted = function (base, big) {
    let sup = null, sub = null;
    while (this.peek() && (this.peek().t === '^' || this.peek().t === '_')) { const t = this.next().t; const g = this.group(); if (t === '^') sup = g; else sub = g; }
    if (sup === null && sub === null) return base;
    if (big) return `<span class="m-big">${sup !== null ? `<span class="m-lim">${sup}</span>` : '<span class="m-lim"></span>'}<span class="m-bs">${base}</span>${sub !== null ? `<span class="m-lim">${sub}</span>` : '<span class="m-lim"></span>'}</span>`;
    if (sup !== null && sub !== null) return `${base}<span class="m-ss"><span>${sup}</span><span>${sub}</span></span>`;
    return base + (sup !== null ? `<sup>${sup}</sup>` : `<sub>${sub}</sub>`);
  };
  Parser.prototype.atom = function () {
    const tk = this.next(); if (!tk) return '';
    if (tk.t === '{') { const h = this.seq('}'); this.next(); return `<span class="m-g">${h}</span>`; }
    if (tk.t === 'ch') {
      const c = tk.v;
      if (/[A-Za-z]/.test(c)) return `<i>${c}</i>`;
      if (/[0-9.]/.test(c)) { let n = c; while (this.peek() && this.peek().t === 'ch' && /[0-9.]/.test(this.peek().v)) n += this.next().v; return `<span class="m-n">${n}</span>`; }
      if (c === '-') return '<span class="m-o">−</span>';
      if (c === '*') return '<span class="m-o">·</span>';
      if (c === '(' || c === ')' || c === '[' || c === ']') return `<span class="m-p">${c}</span>`;
      if (c === "'") return '′';
      if (OPS.indexOf(c) >= 0) return `<span class="m-o${c === ',' ? ' m-c' : ''}">${esc(c)}</span>`;
      return esc(c);
    }
    if (tk.t === 'cmd') {
      const v = tk.v;
      if (v === 'frac' || v === 'dfrac' || v === 'tfrac') { const a = this.group(), b = this.group(); return `<span class="m-frac"><span>${a}</span><span>${b}</span></span>`; }
      if (v === 'sqrt') { const a = this.group(); return `<span class="m-sqrt"><span class="m-rad">√</span><span class="m-sqc">${a}</span></span>`; }
      if (v === 'hat' || v === 'widehat') { const a = this.group(); return `<span class="m-acc">${a}<span class="m-hat">ˆ</span></span>`; }
      if (v === 'tilde') { const a = this.group(); return `<span class="m-acc">${a}<span class="m-hat">˜</span></span>`; }
      if (v === 'bar' || v === 'overline') { const a = this.group(); return `<span class="m-bar">${a}</span>`; }
      if (v === 'text' || v === 'mathrm' || v === 'textrm' || v === 'operatorname') { return `<span class="m-t">${esc(this.rawGroup())}</span>`; }
      if (v === 'val') { return `<span class="m-val">${esc(this.rawGroup())}</span>`; }
      if (v === 'mathbb') { const r = this.rawGroup(); return r === '1' ? '<span class="m-t">𝟙</span>' : `<span class="m-t">${esc(r)}</span>`; }
      if (v === 'underbrace') { const a = this.group(), b = this.group(); return `<span class="m-ub"><span>${a}</span><span class="m-ubr"></span><span class="m-ubl">${b}</span></span>`; }
      if (v === 'left' || v === 'right' || v === 'big' || v === 'Big' || v === 'bigl' || v === 'bigr') { const n = this.peek(); if (n && n.t === 'ch') { this.next(); return n.v === '.' ? '' : `<span class="m-p">${esc(n.v)}</span>`; } if (n && n.t === 'cmd') { this.next(); return `<span class="m-p">${SYM[n.v] || ''}</span>`; } return ''; }
      if (v === 'begin') {
        const env = this.rawGroup();
        const rows = []; let row = [];
        while (this.peek()) {
          const p = this.peek();
          if (p.t === 'cmd' && p.v === 'end') { this.next(); this.rawGroup(); break; }
          if (p.t === '&') { this.next(); continue; }
          if (p.t === 'nl') { this.next(); rows.push(row); row = []; continue; }
          row.push(this.seq('end'));
        }
        if (row.length) rows.push(row);
        const body = rows.map(r => `<span class="m-row">${r.map(c => `<span>${c}</span>`).join('')}</span>`).join('');
        return env === 'cases' ? `<span class="m-cases"><span class="m-brace">{</span><span class="m-rows">${body}</span></span>` : `<span class="m-rows">${body}</span>`;
      }
      if (BIG[v]) return this.scripted(`<span class="m-bigop${v === 'int' ? ' m-int' : ''}">${BIG[v]}</span>`, v !== 'int');
      if (FUNCS.indexOf(v) >= 0) return `<span class="m-f">${v}</span>`;
      if (GREEK[v]) return /^[A-Z]/.test(v) ? `<span class="m-t">${GREEK[v]}</span>` : `<i>${GREEK[v]}</i>`;
      if (SYM[v] !== undefined) { const s = SYM[v]; return OPS.indexOf(s) >= 0 || '→⇒≪≫∝'.indexOf(s) >= 0 ? `<span class="m-o">${s}</span>` : `<span class="m-s">${s}</span>`; }
      F.unknown.add(v);
      return `<span class="m-t">${esc(v)}</span>`;
    }
    if (tk.t === '^' || tk.t === '_') return '';
    return '';
  };
  F.tex = function (src, cls) {
    const p = new Parser(tokenize(src || ''));
    let h = '';
    while (p.peek()) { if (p.peek().t === '}' || p.peek().t === '&' || p.peek().t === 'nl') { p.next(); continue; } h += p.scripted(p.atom()); }
    return `<span class="mx${cls ? ' ' + cls : ''}">${h}</span>`;
  };

  // ------------------------------------------------------------------ register
  // def: {id, chapter, name{en,sl}, plain{en,sl}, tex, explain{en,sl}, inputs:[{k, sym, label{en,sl}, unit, src}], out:{sym, unit}, calc, sample, presets}
  F.add = function (def) {
    def.presets = def.presets || ['distribution', 'saas', 'projects'];
    def.inputs = def.inputs || [];
    def.out = def.out || { sym: '', unit: 'num' };
    F.list.push(def); F.byId[def.id] = def; return def;
  };
  F.get = id => F.byId[id];
  F.forChapter = ch => F.list.filter(f => f.chapter === ch && f.presets.indexOf(State.preset) >= 0);
  F.calc = (id, inputs) => { const f = F.byId[id]; return f.calc(inputs || {}); };
  const subst = (f, vals) => f.tex.replace(/@(=|[A-Za-z][A-Za-z0-9]*)/g, (m, k) => {
    if (k === '=') return vals ? `\\val{${Fmt.unit(f.calc(vals), f.out.unit)}}` : `{${f.out.sym}}`;
    const inp = f.inputs.find(x => x.k === k); if (!inp) return m;
    if (!vals) return `{${inp.sym}}`;
    const v = vals[k]; return `\\val{${typeof v === 'number' ? Fmt.unit(v, inp.unit) : v == null ? '–' : v}}`;
  });
  F.html = (id, vals) => { const f = F.byId[id]; return F.tex(subst(f, vals)); };
  F.plainHtml = id => { const f = F.byId[id]; return `<span class="f-plain">${esc(I18N.p(f.plain))}</span>`; };

  // a clickable derived number: <button class="fv" data-f data-in>text</button>
  F.num = function (id, inputs, text, extra) {
    const f = F.byId[id]; if (!f) throw new Error('unknown formula ' + id);
    const v = text != null ? text : Fmt.unit(f.calc(inputs), f.out.unit);
    const asm = f.inputs.some(x => x.src === 'assumption');
    return `<button type="button" class="fv${extra && extra.cls ? ' ' + extra.cls : ''}" data-f="${id}" data-in="${esc(JSON.stringify(inputs || {}))}" aria-label="${esc(I18N.p(f.name))}: ${esc(v)}">${v}${asm && !(extra && extra.noBadge) ? `<span class="badge as" title="${esc(I18N.t('ui.assumptionBadge'))}">${esc(I18N.t('ui.asShort'))}</span>` : ''}</button>`;
  };

  // ------------------------------------------------------------------ drawer
  F.open = function (id, inputs, opener) {
    const f = F.byId[id]; if (!f) return;
    const r = f.calc(inputs || {});
    const t = k => I18N.t('ui.f.' + k);
    const inRows = f.inputs.map(x => {
      const v = inputs ? inputs[x.k] : undefined;
      const badge = x.src === 'assumption' ? `<span class="badge as">${esc(I18N.t('ui.asShort'))}</span>` : x.src === 'synthetic' ? `<span class="badge syn">${esc(I18N.t('ui.synShort'))}</span>` : '';
      return `<tr><td>${F.tex(x.sym, 'mx-in')} · ${esc(I18N.p(x.label))} ${badge}</td><td>${v == null ? '–' : typeof v === 'number' ? Fmt.unit(v, x.unit) : esc(v)}</td></tr>`;
    }).join('');
    const math = State.tone === 'math';
    const rough = `<div class="dr-s"><div class="dr-t">${t('rough')}</div><div class="dr-rough">${esc(I18N.p(f.plain))}</div></div>`;
    const exact = `<div class="dr-s"><div class="dr-t">${t('exact')}</div>${F.tex(subst(f, null), 'mx-l')}</div>`;
    const html = (math ? exact + rough : rough + exact) +
      (inputs ? `<div class="dr-s"><div class="dr-t">${t('values')}</div>${F.tex(subst(f, inputs), 'mx-l mx-v')}</div>
      <div class="dr-s"><div class="dr-t">${t('result')}</div><div class="dr-res">${Fmt.unit(r, f.out.unit)}</div></div>
      <div class="dr-s"><div class="dr-t">${t('inputs')}</div><table class="dr-tab">${inRows}</table></div>` : '') +
      `<div class="dr-s"><div class="dr-t">${t('meaning')}</div><p>${esc(I18N.p(f.explain))}</p></div>`;
    const ch = App.chapterInfo(f.chapter);
    const foot = (ch && ch.ready ? `<a class="ib" href="${App.chapterHref(f.chapter)}">${esc(I18N.t('ui.f.chapterLink', { n: f.chapter }))}</a>` : '') + (App.studioReady ? `<a class="ib pri" href="${App.studioHref()}">${esc(I18N.t('ui.openStudio'))}</a>` : '');
    App.drawer.open({ kicker: I18N.t('ui.f.kicker', { n: f.chapter, id: f.id }), title: I18N.p(f.name), html, foot, opener });
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b || !b.dataset.f || !F.byId[b.dataset.f]) return;
    let inp = null; try { inp = b.dataset.in ? JSON.parse(b.dataset.in) : null; } catch (er) { inp = null; }
    F.open(b.dataset.f, inp, b);
  });

  // ------------------------------------------------------------------ self-test
  F.selfTest = function () {
    const res = [];
    F.list.forEach(f => {
      const errs = [];
      if (typeof f.calc !== 'function') errs.push('no calc');
      ['name', 'plain', 'explain'].forEach(k => { if (!f[k] || !f[k].en || !f[k].sl) errs.push('missing ' + k + ' en/sl'); });
      f.inputs.forEach(x => { if (!x.label || !x.label.en || !x.label.sl) errs.push('input ' + x.k + ' label'); if (!x.sym) errs.push('input ' + x.k + ' sym'); if (f.tex.indexOf('@' + x.k) < 0) errs.push('input ' + x.k + ' not in tex'); });
      let v = NaN; try { v = f.calc(f.sample || {}); } catch (e) { errs.push('calc threw ' + e.message); }
      if (!isFinite(v)) errs.push('result not finite');
      const before = F.unknown.size; F.html(f.id, f.sample); F.html(f.id, null);
      if (F.unknown.size > before) errs.push('unknown tex: ' + [...F.unknown].join(','));
      res.push({ id: f.id, ok: !errs.length, errs, v });
    });
    return { ok: res.every(r => r.ok), n: res.length, results: res };
  };
})();
