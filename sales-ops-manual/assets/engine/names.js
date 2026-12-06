/* Sales Ops Manual · neutral name generator (worker-safe).
   Every company, person and place in the demo data is built from syllables here and checked against a blocklist,
   so no generated name can match a real brand or a city named in the project's forbidden list. */
(function (G) {
  'use strict';
  const BLOCK = new RegExp([
    'w(ü|ue|u)rth', 'orsy', 'adolf', 'reinhold', 'master ?line', 'kanban',
    'skofljic', 'škofljic', 'trzin', 'btc', 'ljublj', 'celj', 'koper', 'novo mesto', 'sencur', 'šenčur', 'slovenj', 'maribor', 'ptuj', 'kunzelsau', 'künzelsau',
    'sloven', 'netflix', 'amazon', 'spotify', 'rolls', 'royce', 'nespresso', 'uber', 'airbnb', 'duolingo', 'moneyball',
    'qlik', 'tableau', 'looker', 'snowflake', 'databricks', 'bigquery', 'anaplan', 'varicent', 'xactly', 'vendavo', 'zilliant',
    'sap', 'oracle', 'google', 'apple', 'tesla', 'bosch', 'siemens', 'hilti', 'makita', 'festo', 'volvo', 'audi', 'fiat', 'opel', 'nokia', 'ikea', 'lego',
    'kia', 'seat', 'skoda', 'dacia', 'mars', 'nike', 'puma', 'zara', 'shell', 'total', 'ford', 'bmw', 'vw',
    'sex', 'nazi', 'fuck', 'shit', 'kurac', 'pizd', 'jeb', 'drek', 'rit\\b', 'kurba', 'gov', 'pička'
  ].join('|'), 'i');

  const ON = ['b', 'br', 'd', 'dr', 'f', 'g', 'gr', 'h', 'k', 'kr', 'l', 'm', 'n', 'p', 'pr', 'r', 's', 'st', 't', 'tr', 'v', 'vr', 'z', 'j', 'sk', 'pl', 'kl', 'gl'];
  const VO = ['a', 'e', 'i', 'o', 'u', 'a', 'e', 'o'];
  const MID = ['l', 'n', 'r', 'v', 'm', 'd', 's', 't', 'k', 'nd', 'rn', 'lv', 'st'];
  const PLACE_END = ['a', 'en', 'ova', 'ara', 'ina', 'ec', 'ol', 'ik', 'an', 'ev', 'ije', 'ane', 'is', 'or'];
  const FIRST_END_F = ['a', 'ina', 'ela', 'ara', 'ija', 'ena'];
  const FIRST_END_M = ['an', 'el', 'en', 'or', 'ij', 'o', 'is'];
  const LAST_END = ['ar', 'ek', 'ič', 'en', 'ov', 'el', 'ak', 'ec', 'in', 'or', 'an', 'ik'];

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }

  function makeNamer(r) {
    const used = new Set();
    function word(nSyl, ends) {
      let w = pick(r, ON) + pick(r, VO);
      for (let i = 1; i < nSyl; i++) w += pick(r, MID) + pick(r, VO);
      w = w.slice(0, -1) + pick(r, ends);
      return w;
    }
    function unique(fn) {
      for (let k = 0; k < 400; k++) {
        const n = fn();
        if (!BLOCK.test(n) && !used.has(n.toLowerCase())) { used.add(n.toLowerCase()); return n; }
      }
      const n = fn() + ' ' + (used.size + 1); used.add(n.toLowerCase()); return n;
    }
    return {
      place: () => unique(() => cap(word(r() < .55 ? 2 : 3, PLACE_END))),
      person: () => unique(() => {
        const fem = r() < .5;
        return cap(word(r() < .7 ? 2 : 1, fem ? FIRST_END_F : FIRST_END_M)) + ' ' + cap(word(r() < .6 ? 2 : 3, LAST_END));
      }),
      company: (suffixes) => unique(() => {
        const base = cap(word(r() < .6 ? 2 : 3, PLACE_END));
        const sfx = pick(r, suffixes);
        return sfx ? base + ' ' + sfx : base;
      }),
      code: (prefix, n) => prefix + String(n).padStart(5, '0'),
      blocked: s => BLOCK.test(s)
    };
  }

  G.SONames = { makeNamer, BLOCK };
})(typeof self !== 'undefined' ? self : this);
