/* Sales Ops Manual · diagram "raceTrack": the Sales Ops control loop as a race track with six stations and a pit stop.
   Each station shows a live value from the demo data and opens its formula. Landscape on wide screens, portrait on phones. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('raceTrack', {
    mount(slot) {
      const st = SO.stations();
      const P = D.meta.preset;
      const val = s => {
        if (s.k === 'strategy') return t('st.strategy.v', { segs: s.segs, cust: Fmt.int(s.cust) });
        if (s.k === 'plan') return t('st.plan.v', { att: Fmt.pct(s.att, 1) });
        if (s.k === 'execute') return t(P === 'saas' ? 'st.execute.vS' : 'st.execute.v', { d: Fmt.delta(s.d) });
        if (s.k === 'measure') return t('st.measure.v', { d: Fmt.delta(s.d) });
        if (s.k === 'analyse') return t('st.analyse.v', { f: t('fac.' + s.factor.k), d: Fmt.delta(s.factor.d) });
        return t('st.decide.v', { d: Fmt.delta(s.d) });
      };
      const fOf = s => s.k === 'analyse' ? { fid: s.factor.fid, inputs: s.factor.inputs1 } : s.k === 'strategy' ? { fid: 'activeN', inputs: { n: s.cust } } : { fid: s.fid, inputs: s.inputs };
      const w = W.width(slot);
      const portrait = w < 560;
      const V = portrait ? { w: 360, h: 640, tr: [60, 96, 240, 460, 110] } : { w: 640, h: 390, tr: [70, 92, 500, 220, 110] };
      const [x, y, tw, th, rx] = V.tr;
      // station positions (clockwise from top-left) and label anchors; side labels sit inside the track
      const pos = portrait
        ? [[x, y + 70, 'start', 20, 4], [x + tw / 2, y, 'middle', 0, -62], [x + tw, y + 150, 'end', -20, 4], [x + tw, y + th - 70, 'end', -20, 4], [x + tw / 2, y + th, 'middle', 0, 30], [x, y + th - 150, 'start', 20, 4]]
        : [[x + 120, y, 'middle', 0, -62], [x + tw - 120, y, 'middle', 0, -62], [x + tw, y + th / 2, 'end', -20, 4], [x + tw - 120, y + th, 'middle', 0, 30], [x + 120, y + th, 'middle', 0, 30], [x, y + th / 2, 'start', 20, 4]];
      const order = ['strategy', 'plan', 'execute', 'measure', 'analyse', 'decide'];
      let svg = `<svg viewBox="0 0 ${V.w} ${V.h}" class="track" role="group" aria-label="${esc(t('st.aria'))}">
        <defs><marker id="rt-ar" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 7 4 1 7z" fill="var(--ink3)"/></marker></defs>
        <rect class="tr" x="${x}" y="${y}" width="${tw}" height="${th}" rx="${rx}"/><rect class="tr2" x="${x}" y="${y}" width="${tw}" height="${th}" rx="${rx}"/>`;
      if (!portrait) svg += `<path d="M${x + tw / 2 - 10} ${y} h20" stroke="var(--ink3)" stroke-width="1.2" marker-end="url(#rt-ar)"/><path d="M${x + tw / 2 + 10} ${y + th} h-20" stroke="var(--ink3)" stroke-width="1.2" marker-end="url(#rt-ar)"/>`;
      else svg += `<path d="M${x + tw} ${y + th / 2 - 10} v20" stroke="var(--ink3)" stroke-width="1.2" marker-end="url(#rt-ar)"/><path d="M${x} ${y + th / 2 + 10} v-20" stroke="var(--ink3)" stroke-width="1.2" marker-end="url(#rt-ar)"/>`;
      const cx = x + tw / 2, cy = y + th / 2;
      svg += `<rect class="pit" x="${cx - 64}" y="${cy - 40}" width="128" height="80" rx="12"/><text x="${cx}" y="${cy - 12}" text-anchor="middle" class="nm">${esc(t('st.pit'))}</text><text x="${cx}" y="${cy + 8}" text-anchor="middle" class="ds">${esc(t('st.pit1'))}</text><text x="${cx}" y="${cy + 24}" text-anchor="middle" class="ds">${esc(t('st.pit2'))}</text>`;
      order.forEach((k, i) => {
        const s = st.find(z => z.k === k), [px, py, anc, dx, dy] = pos[i], f = fOf(s);
        const tx = px + dx, ty = py + dy;
        svg += `<g class="stn" role="button" tabindex="0" data-f="${f.fid}" data-in="${esc(JSON.stringify(f.inputs || {}))}" aria-label="${esc(t('st.' + k) + ': ' + val(s))}">
          <circle class="st" cx="${px}" cy="${py}" r="11"/><circle cx="${px}" cy="${py}" r="4.5" class="dot-${s.status}"/>
          <text x="${tx}" y="${ty}" text-anchor="${anc}" class="nm">${esc(t('st.' + k))}</text>
          <text x="${tx}" y="${ty + 15}" text-anchor="${anc}" class="vl">${esc(val(s))}</text>
          <text x="${tx}" y="${ty + 29}" text-anchor="${anc}" class="ds">${esc(t('st.' + k + '.ds.' + P))}</text></g>`;
      });
      // the car: we are in the "analyse" leg of the loop
      const car = [x + rx - rx * .7071, y + th - rx + rx * .7071];
      svg += `<circle class="ring" cx="${car[0]}" cy="${car[1]}" r="12"/><circle class="car" cx="${car[0]}" cy="${car[1]}" r="6.5"/></svg>`;
      slot.innerHTML = `<figure class="dg">${svg}<figcaption>${App.md('st.cap')}</figcaption></figure>`;
      return { destroy() { } };
    }
  });
})();
