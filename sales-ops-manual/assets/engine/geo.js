/* Sales Ops Manual · invented country on a hex grid (worker-safe).
   ~340 hex cells inside a seeded outline, 12 regions grown from capitals, terrain and business density per region.
   Distances are in km; one cell is ~12 km across. */
(function (G) {
  'use strict';
  const S = 7;              // hex circumradius in km
  const RAD = 12;           // grid radius in cells

  function build(rng, namer) {
    const cells = [];
    for (let q = -RAD; q <= RAD; q++) for (let r = -RAD; r <= RAD; r++) {
      const x = S * 1.5 * q, y = S * Math.sqrt(3) * (r + q / 2);
      const th = Math.atan2(y, x), d = Math.hypot(x / 1.22, y);
      const lim = S * RAD * .93 * (1 + .15 * Math.sin(3 * th + 1.1) + .08 * Math.sin(5 * th + 2.3) + .05 * Math.cos(7 * th + .4));
      if (d < lim) cells.push({ id: cells.length, q, r, x: +x.toFixed(2), y: +y.toFixed(2), reg: -1, w: 0, terrain: 0 });
    }
    // 12 region capitals, well spread
    const caps = [];
    let guard = 0;
    while (caps.length < 12 && guard++ < 5000) {
      const c = cells[Math.floor(rng() * cells.length)];
      const minD = 50 - guard / 200;
      if (caps.every(p => Math.hypot(p.x - c.x, p.y - c.y) > minD)) caps.push(c);
    }
    const terrainSeed = caps.map(() => rng());
    // grow regions: nearest capital with a little noise for organic borders
    cells.forEach(c => {
      let best = 0, bd = 1e9;
      caps.forEach((p, i) => { const dd = Math.hypot(p.x - c.x, p.y - c.y) * (1 + (rng() - .5) * .18); if (dd < bd) { bd = dd; best = i; } });
      c.reg = best;
    });
    // the most central capital is the metropolitan region
    let metro = 0, md = 1e9;
    caps.forEach((p, i) => { const d = Math.hypot(p.x, p.y); if (d < md) { md = d; metro = i; } });
    // terrain: 3-4 hilly regions (high), others low
    const order = terrainSeed.map((t, i) => [t, i]).sort((a, b) => b[0] - a[0]);
    const terrain = new Array(12).fill(0).map(() => .1 + rng() * .25);
    order.slice(0, 4).forEach(([, i]) => { if (i !== metro) terrain[i] = .6 + rng() * .35; });
    terrain[metro] = .08;
    // town sizes and density weight per cell
    const town = caps.map((p, i) => i === metro ? 4.5 : .8 + rng() * 1.8);
    cells.forEach(c => {
      let w = .25;
      caps.forEach((p, i) => { const d = Math.hypot(p.x - c.x, p.y - c.y); w += town[i] * Math.exp(-d * d / (2 * 16 * 16)); });
      c.w = +w.toFixed(3);
      c.terrain = +(terrain[c.reg] * (.85 + rng() * .3)).toFixed(3);
    });
    const regions = caps.map((p, i) => {
      const rc = cells.filter(c => c.reg === i);
      const wsum = rc.reduce((s, c) => s + c.w, 0);
      return {
        id: i, name: namer.place(), cap: p.id, x: p.x, y: p.y,
        cells: rc.length, terrain: +terrain[i].toFixed(2), metro: i === metro,
        businesses: Math.round(wsum * 260 * (i === metro ? 1.3 : 1)) // registered businesses in target industries
      };
    });
    const xs = cells.map(c => c.x), ys = cells.map(c => c.y);
    const pad = S + 4;
    return {
      hexR: S, cells, regions, metro,
      viewBox: [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad].map(v => +v.toFixed(1)),
      roadFactor: 1.3, speedKmh: 62
    };
  }

  // one-way drive time in hours between two cells, including road winding and terrain
  function driveH(geo, a, b) {
    const A = geo.cells[a], B = geo.cells[b];
    const d = Math.hypot(A.x - B.x, A.y - B.y) + 3;          // +3 km for local roads
    const t = (A.terrain + B.terrain) / 2;
    return d * geo.roadFactor * (1 + .7 * t) / geo.speedKmh;
  }

  function hexPoints(c, s, inset) {
    const k = s - (inset || 0); let p = '';
    for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; p += (c.x + k * Math.cos(a)).toFixed(1) + ',' + (c.y + k * Math.sin(a)).toFixed(1) + ' '; }
    return p.trim();
  }

  G.SOGeo = { build, driveH, hexPoints };
})(typeof self !== 'undefined' ? self : this);
