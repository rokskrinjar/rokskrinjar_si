/* Sales Ops Manual · diagram "careerSteps": the strategic career ladder and the quarterly self-test, with a small checklist. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('careerSteps', {
    mount(slot) {
      const st = { chk: [false, false, false] };
      function draw() {
        const narrow = W.width(slot) < 560;
        let s;
        if (!narrow) {
          const w = 720, h = 300, sw = 132, sh = 42, x0 = 20, base = 236;
          s = `<svg viewBox="0 0 ${w} ${h}" class="stairs" role="img" aria-label="${esc(t('career.aria'))}">`;
          for (let i = 0; i < 5; i++) {
            const x = x0 + i * (sw + 4), top = base - (i + 1) * sh, nm = W.wrap(t('career.' + i), 18).slice(0, 3);
            s += `<rect x="${x}" y="${top}" width="${sw}" height="${base - top}" class="${i === 4 ? 'stp top' : 'stp'}"/>`;
            s += W.lines(x + 9, top + (nm.length > 1 ? 17 : 25), nm, 'nm', null, 14);
            s += W.lines(x + 2, base + 18, W.wrap(t('career.' + i + '.d'), 21).slice(0, 3), 'ds', null, 13);
          }
          s += `<line x1="${x0}" x2="${x0 + 5 * (sw + 4) - 4}" y1="${base}" y2="${base}" class="ax"/><path d="M${x0 + 20} ${base - 2 * sh - 14} L${x0 + 4 * (sw + 4) - 20} ${base - 5 * sh - 12}" class="arr" marker-end="url(#cs-ar)"/><defs><marker id="cs-ar" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 7 4 1 7z" fill="var(--ink3)"/></marker></defs></svg>`;
        } else {
          const w = 360, rh = 64;
          s = `<svg viewBox="0 0 ${w} ${5 * rh + 6}" class="stairs" role="img" aria-label="${esc(t('career.aria'))}">`;
          for (let i = 4; i >= 0; i--) {
            const y = (4 - i) * rh, x = (4 - i) * 0 + i * 22;
            s += `<rect x="${x}" y="${y + 3}" width="${w - x}" height="${rh - 6}" rx="3" class="${i === 4 ? 'stp top' : 'stp'}"/>`;
            // long titles (the top step in Slovenian) wrap to two lines so they stay inside the step
            const nm = W.wrap(t('career.' + i), Math.floor((w - x - 20) / 7.4)).slice(0, 2);
            s += W.lines(x + 10, y + (nm.length > 1 ? 20 : 24), nm, 'nm', null, 15) + W.lines(x + 10, y + (nm.length > 1 ? 53 : 44), W.wrap(t('career.' + i + '.d'), Math.floor((w - x - 20) / 6.2)).slice(0, 1), 'ds');
          }
          s += '</svg>';
        }
        const n = st.chk.filter(Boolean).length;
        slot.innerHTML = `<figure class="dg">${s}<figcaption>${esc(t('career.cap'))}</figcaption>
          <div class="check"><div class="q">${App.md('career.q')}</div>${['alloc', 'price', 'target'].map((k, i) => `<label><input type="checkbox" data-c="${i}" ${st.chk[i] ? 'checked' : ''}> ${esc(t('career.c.' + k))}</label>`).join('')}
          <p class="res" aria-live="polite">${App.md(n === 0 ? 'career.r0' : n === 3 ? 'career.r3' : 'career.r1', { n })}</p></div></figure>`;
        slot.querySelectorAll('[data-c]').forEach(c => c.addEventListener('change', () => { st.chk[+c.dataset.c] = c.checked; W.redraw(slot, draw, `[data-c="${c.dataset.c}"]`); }));
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
