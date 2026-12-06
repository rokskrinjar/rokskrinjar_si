/* Sales Ops Manual · diagram "orgChart": where Sales Ops sits. Solid lines = reporting, dashed = the strongest working
   relationships. Click a box to read what that part of the company needs from Sales Ops. Head-counts come from the data. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const NODES = ['md', 'fin', 'sd', 'mkt', 'so', 'rm', 'fs', 'u1', 'u2', 'u3', 'desk'];
  const LAND = { w: 720, h: 430, nw: 170, nh: 46, chars: 24, pos: { md: [360, 30], fin: [110, 112], sd: [360, 112], mkt: [610, 112], so: [250, 208, 210, 50], rm: [560, 208], fs: [600, 300, 200], u1: [95, 310, 140, 42], u2: [250, 310, 140, 42], u3: [405, 310, 140, 42], desk: [250, 384, 450, 34] } };
  const PORT = { w: 360, h: 470, nw: 108, nh: 50, chars: 15, pos: { md: [180, 28, 300], fin: [60, 112], sd: [180, 112], mkt: [300, 112], so: [118, 206, 196, 50], rm: [296, 206, 112], fs: [296, 306, 112, 82], u1: [118, 272, 196, 40], u2: [118, 322, 196, 40], u3: [118, 372, 196, 40], desk: [180, 436, 330, 40] } };
  W.register('orgChart', {
    mount(slot) {
      const st = { sel: 'so' };
      const P = State.preset, roles = {}; D.reps.forEach(r => { if (r.left === null) roles[r.role] = (roles[r.role] || 0) + 1; });
      const fsTxt = Object.keys(roles).filter(r => r !== 'manager').map(r => roles[r] + ' ' + t('role.' + r + '.pl')).join(' · ');
      function draw() {
        const L = W.width(slot) < 560 ? PORT : LAND;
        const box = k => { const p = L.pos[k]; return { x: p[0], y: p[1], w: p[2] || L.nw, h: p[3] || L.nh }; };
        const label = k => k === 'fs' ? W.tp('org.fs') : k === 'rm' ? t('org.rm', { n: roles.manager || 0 }) : W.tp('org.' + k);
        let s = `<svg viewBox="0 0 ${L.w} ${L.h}" class="org" role="group" aria-label="${esc(t('org.aria'))}">`;
        const edge = (a, b) => { const A = box(a), B = box(b); return `<path class="es" d="M${A.x} ${A.y + A.h / 2} V${(A.y + A.h / 2 + B.y - B.h / 2) / 2} H${B.x} V${B.y - B.h / 2}"/>`; };
        s += edge('md', 'fin') + edge('md', 'sd') + edge('md', 'mkt') + edge('sd', 'so') + edge('sd', 'rm') + edge('rm', 'fs');
        const S = box('so'), D0 = box('desk'), U3 = box('u3');
        if (L === LAND) s += edge('so', 'u1') + edge('so', 'u2') + edge('so', 'u3') + `<path class="es" d="M${U3.x - U3.w / 2 - 8} ${U3.y + U3.h / 2 - 6} V${D0.y - D0.h / 2}"/>`;
        else { const x = S.x - S.w / 2 - 8; s += `<path class="es" d="M${S.x - S.w / 2} ${S.y} H${x} V${U3.y}"/>` + ['u1', 'u2', 'u3'].map(u => `<path class="es" d="M${x} ${box(u).y} H${box(u).x - box(u).w / 2}"/>`).join('') + `<path class="es" d="M${S.x} ${U3.y + U3.h / 2} V${D0.y - D0.h / 2}"/>`; }
        // dashed: the strongest day-to-day working relationships of Sales Ops
        const Fi = box('fin'), Mk = box('mkt'), Rm = box('rm');
        const dash = L === LAND
          ? [`M${S.x - S.w / 2} ${S.y} H${Fi.x} V${Fi.y + Fi.h / 2}`, `M${S.x + 70} ${S.y - S.h / 2} V${S.y - S.h / 2 - 12} H${Mk.x} V${Mk.y + Mk.h / 2}`, `M${S.x + S.w / 2} ${S.y} H${Rm.x - Rm.w / 2}`]
          : [`M${Fi.x} ${Fi.y + Fi.h / 2} V${S.y - S.h / 2}`, `M${Mk.x - 30} ${Mk.y + Mk.h / 2} V${S.y - S.h / 2 - 12} H${S.x + 70} V${S.y - S.h / 2}`, `M${S.x + S.w / 2} ${S.y} H${Rm.x - Rm.w / 2}`];
        s += dash.map(d => `<path class="ed" d="${d}"/>`).join('');
        NODES.forEach(k => {
          const b = box(k), lines = W.wrap(label(k), Math.round(L.chars * b.w / L.nw));
          const cls = 'nd' + (k === 'so' ? ' so' : '') + (k[0] === 'u' || k === 'desk' ? ' sub' : '') + (st.sel === k ? ' on' : '');
          s += `<g class="${cls}" role="button" tabindex="0" data-node="${k}" aria-pressed="${st.sel === k}" aria-label="${esc(label(k))}"><rect x="${b.x - b.w / 2}" y="${b.y - b.h / 2}" width="${b.w}" height="${b.h}" rx="5"/>`;
          s += W.lines(b.x, b.y - (Math.min(4, lines.length) - 1) * 6.5 + 4, lines.slice(0, 4), k === 'so' ? 'b' : '', 'middle', 13) + '</g>';
        });
        s += '</svg>';
        const k = st.sel, why = I18N.has('org.' + k + '.why.' + P) ? t('org.' + k + '.why.' + P) : t('org.' + k + '.why');
        slot.innerHTML = `<figure class="dg">${s}<figcaption>${esc(t('org.cap'))}</figcaption>
          <div class="pick" aria-live="polite"><div class="k">${esc(label(k))}</div><p>${esc(why)}</p>${k === 'fs' ? `<p class="mut">${esc(t('org.fsNow', { list: fsTxt }))}</p>` : ''}</div></figure>`;
        slot.querySelectorAll('[data-node]').forEach(g => g.addEventListener('click', () => { st.sel = g.dataset.node; W.redraw(slot, draw, `[data-node="${st.sel}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
