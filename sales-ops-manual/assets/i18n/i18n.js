/* Sales Ops Manual · i18n core and number formatting.
   Dictionaries live in en.js and sl.js (I18N.dict.en / .sl). Keys are structured: ui.*, chNN.*, lens.*, ins.*, f.* …
   A key with the suffix "@math" is the Math-tone variant of the same text. */
(function () {
  'use strict';
  const I = window.I18N = window.I18N || {};
  I.dict = I.dict || {};
  I.lang = 'en'; I.tone = 'plain';
  I.missing = new Set();
  const fill = (s, vars) => vars ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? vars[k] : m) : s;
  I.raw = (key, lang) => { const d = I.dict[lang || I.lang] || {}; return d[key]; };
  I.has = key => I.raw(key) != null;
  I.t = function (key, vars) {
    let s;
    if (I.tone === 'math') s = I.raw(key + '@math');
    if (s == null) s = I.raw(key);
    if (s == null) { I.missing.add(I.lang + ':' + key); s = I.raw(key, 'en'); if (s == null) return key; }
    return fill(s, vars);
  };
  // pick from an inline {en, sl} object
  I.p = o => o == null ? '' : typeof o === 'string' ? o : (o[I.lang] != null ? o[I.lang] : o.en);
  I.locale = () => I.lang === 'sl' ? 'sl-SI' : 'en-GB';
  I.check = function () {
    const en = Object.keys(I.dict.en || {}), sl = Object.keys(I.dict.sl || {});
    const se = new Set(en), ss = new Set(sl);
    return { missingInSl: en.filter(k => !ss.has(k)), missingInEn: sl.filter(k => !se.has(k)), runtimeMissing: [...I.missing] };
  };

  // ---------- formatting ----------
  const cache = {};
  function nf(d, extra) {
    const k = I.lang + '|' + d + '|' + JSON.stringify(extra || {});
    return cache[k] || (cache[k] = new Intl.NumberFormat(I.locale(), Object.assign({ minimumFractionDigits: d, maximumFractionDigits: d }, extra || {})));
  }
  const MINUS = '−';
  const fix = s => s.replace(/^-/, MINUS).replace('-', MINUS);
  const Fmt = window.Fmt = {
    num: (v, d = 0) => v == null || !isFinite(v) ? '–' : fix(nf(d).format(v)),
    int: v => Fmt.num(Math.round(v), 0),
    dec: (v, d = 2) => Fmt.num(v, d),
    eur: (v, d = 0) => v == null || !isFinite(v) ? '–' : fix(nf(d, { style: 'currency', currency: 'EUR' }).format(v)),
    eurK: (v, d) => {
      if (v == null || !isFinite(v)) return '–';
      const a = Math.abs(v), s = v < 0 ? MINUS : '';
      let n, u;
      if (a >= 1e6) { n = a / 1e6; u = 'm'; } else if (a >= 1e3) { n = a / 1e3; u = 'k'; } else { n = a; u = ''; }
      const dd = d != null ? d : (u === '' ? 0 : n >= 100 ? 0 : n >= 10 ? 1 : 2);
      const t = nf(dd).format(n);
      if (I.lang === 'sl') return s + t + (u === 'm' ? ' mio €' : u === 'k' ? ' tis. €' : ' €');
      return s + '€' + t + u;
    },
    pct: (f, d = 1) => f == null || !isFinite(f) ? '–' : fix(nf(d, { style: 'percent' }).format(f)),
    delta: (f, d = 1) => f == null || !isFinite(f) ? '–' : (f > 0 ? '+' : f < 0 ? MINUS : '±') + nf(d, { style: 'percent' }).format(Math.abs(f)),
    deltaNum: (v, d = 0) => v == null || !isFinite(v) ? '–' : (v > 0 ? '+' : v < 0 ? MINUS : '±') + nf(d).format(Math.abs(v)),
    deltaEur: v => v == null || !isFinite(v) ? '–' : (v > 0 ? '+' : v < 0 ? MINUS : '±') + Fmt.eurK(Math.abs(v)),
    pp: (f, d = 1) => (f > 0 ? '+' : f < 0 ? MINUS : '±') + nf(d).format(Math.abs(f * 100)) + (I.lang === 'sl' ? ' o. t.' : ' pp'),
    x: (v, d = 1) => Fmt.num(v, d) + '×',
    h: v => Fmt.num(v, v < 10 ? 2 : 0) + ' h',
    days: v => Fmt.num(v, 0) + (I.lang === 'sl' ? ' dni' : ' days'),
    month: i => { const m = window.D && D.meta ? D.meta.months[i] : null; if (!m) return ''; return new Intl.DateTimeFormat(I.locale(), { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(m.y, m.m, 1))); },
    mon: i => { const m = window.D && D.meta ? D.meta.months[i] : null; if (!m) return ''; return new Intl.DateTimeFormat(I.locale(), { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(m.y, m.m, 1))); },
    range: (a, b) => {
      const A = D.meta.months[a], B = D.meta.months[b];
      const mf = new Intl.DateTimeFormat(I.locale(), { month: 'short', timeZone: 'UTC' });
      const ma = mf.format(new Date(Date.UTC(A.y, A.m, 1))), mb = mf.format(new Date(Date.UTC(B.y, B.m, 1)));
      return A.y === B.y ? ma + '–' + mb + ' ' + B.y : ma + ' ' + A.y + ' – ' + mb + ' ' + B.y;
    },
    date: day => { const d = new Date(Date.UTC(2023, 11, 1) + day * 864e5); return new Intl.DateTimeFormat(I.locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d); },
    unit: (v, u) => u === 'eur' ? Fmt.eur(v) : u === 'eur2' ? Fmt.eur(v, 2) : u === 'months' ? Fmt.num(v, 1) + ' ' + I18N.t('ui.unit.months') :u === 'min' ? Fmt.num(v, v < 10 ? 1 : 0) + ' min' : u === 'eurK' ? Fmt.eurK(v) : u === 'pct' ? Fmt.pct(v) : u === 'x' ? Fmt.x(v) : u === 'h' ? Fmt.h(v) : u === 'days' ? Fmt.days(v) : u === 'int' ? Fmt.int(v) : u === 'dec' ? Fmt.dec(v, 2) : u === 'dec1' ? Fmt.dec(v, 1) : u === 'dec3' ? Fmt.dec(v, 3) : u === 'logpt' ? Fmt.num(v * 100, 2) : Fmt.num(v, Math.abs(v) < 10 ? 2 : 0)
  };
})();
