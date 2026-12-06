/* Sales Ops Manual · diagram + what-if "box": revenue as a box whose sides are the factors of the identity. Stretch a side
   with its slider and the volume grows; because the factors multiply, their percentage changes roughly add up.
   Distribution: width N, depth f, height L̄·v̄ (two stacked parts). SaaS: N × s̄ × p̄. Projects: N_won × Ā plus a separate
   service block (it adds, it does not multiply). Chapter 4; Studio Revenue. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('box', {
    mount(slot) {
      const id = SO.identity(), P = State.preset;
      const fac = id.factors, st = { s: fac.map(() => 0) };
      function iso(x, y, z) { const c = Math.cos(Math.PI / 6), s = .5; return [(x - y) * c, (x + y) * s - z]; }
      function boxSvg() {
        const g = k => 1 + st.s[k];
        let W0, D0, H1, svc = 0;
        if (P === 'distribution') { W0 = 130 * g(0); D0 = 90 * g(1); H1 = 104 * g(2) * g(3); }
        else if (P === 'saas') { W0 = 130 * g(0); D0 = 95 * g(1); H1 = 95 * g(2); }
        else { W0 = 150 * g(0); D0 = 40; H1 = 95 * g(1); svc = 95 * g(2) * fac[2].v1 / (fac[0].v1 * fac[1].v1) * 1.6; }
        const ox = 215, oy = 175;
        const P2 = (x, y, z) => { const p = iso(x, y, z); return (ox + p[0]).toFixed(1) + ',' + (oy + p[1]).toFixed(1); };
        const faces = (x0, w, d, z0, h, cls) => {
          const top = [P2(x0, 0, z0 + h), P2(x0 + w, 0, z0 + h), P2(x0 + w, d, z0 + h), P2(x0, d, z0 + h)], front = [P2(x0, d, z0), P2(x0 + w, d, z0), P2(x0 + w, d, z0 + h), P2(x0, d, z0 + h)], side = [P2(x0 + w, 0, z0), P2(x0 + w, d, z0), P2(x0 + w, d, z0 + h), P2(x0 + w, 0, z0 + h)];
          return `<polygon class="bf ${cls}" points="${front.join(' ')}"/><polygon class="bs ${cls}" points="${side.join(' ')}"/><polygon class="bt ${cls}" points="${top.join(' ')}"/>`;
        };
        let s = `<svg viewBox="0 0 460 330" class="box" role="img" aria-label="${esc(t('box.aria'))}">`;
        // ghost of the original box (100 %)
        const ghost = P === 'distribution' ? [130, 90, 104] : P === 'saas' ? [130, 95, 95] : [150, 40, 95];
        s += `<g class="ghost">${faces(0, ghost[0], ghost[1], 0, ghost[2], '')}</g>`;
        s += faces(0, W0, D0, 0, H1, 'b1');
        if (svc) s += faces(W0 + 18, 34, D0, 0, Math.min(150, svc), 'b2');
        // edge labels
        const lab = (x, y, z, txt, anchor) => { const p = iso(x, y, z); return `<text x="${(ox + p[0]).toFixed(1)}" y="${(oy + p[1]).toFixed(1)}" text-anchor="${anchor || 'middle'}" class="el">${esc(txt)}</text>`; };
        s += lab(W0 / 2, D0 + 6, -14, fac[0].k === 'Nw' ? t('fac.Nw') : t('fac.N'));
        if (P !== 'projects') s += lab(W0 + 8, D0 / 2, -10, t('fac.' + fac[1].k), 'start');
        s += lab(-6, D0, H1 / 2, t(P === 'distribution' ? 'box.height' : 'fac.' + fac[P === 'saas' ? 2 : 1].k), 'end');
        if (svc) s += lab(W0 + 35, D0 + 6, -14, t('fac.svc'));
        return s + '</svg>';
      }
      function draw() {
        const mult = fac.filter(f => !f.additive);
        const R1 = id.additive ? (id.book1 * (1 + st.s[0]) * (1 + st.s[1]) + fac[2].v1 * (1 + st.s[2])) : id.R1 * mult.reduce((p, f, i) => p * (1 + st.s[i]), 1);
        const exact = R1 / id.R1 - 1, approx = id.additive ? null : st.s.reduce((a, b) => a + b, 0), logs = st.s.reduce((a, b) => a + Math.log(1 + b), 0);
        const ctrls = fac.map((f, i) => `<label for="bx-${i}-${slot.dataset.i}">${esc(t('fac.' + f.k))} <span class="mut">${esc(Fmt.unit(f.v1 * (1 + st.s[i]), f.unit === 'eur2' ? 'eur' : f.unit))}</span></label><input id="bx-${i}-${slot.dataset.i}" type="range" min="-0.2" max="0.2" step="0.01" value="${st.s[i]}" data-s="${i}"><output>${Fmt.delta(st.s[i])}</output>`).join('');
        const R1txt = F.num(id.fid, id.fid === 'revId' ? { N: fac[0].v1 * (1 + st.s[0]), f: fac[1].v1 * (1 + st.s[1]), L: fac[2].v1 * (1 + st.s[2]), v: fac[3].v1 * (1 + st.s[3]) } : id.fid === 'arrId' ? { N: fac[0].v1 * (1 + st.s[0]), s: fac[1].v1 * (1 + st.s[1]), p: fac[2].v1 * (1 + st.s[2]) } : { Nw: fac[0].v1 * (1 + st.s[0]), A: fac[1].v1 * (1 + st.s[1]), Rs: fac[2].v1 * (1 + st.s[2]) });
        const res = id.additive ? App.md('box.resP', { R: R1txt, d: `<b class="${W.deltaCls(exact)}">${Fmt.delta(exact)}</b>` })
          : App.md('box.res', { R: R1txt, d: `<b class="${W.deltaCls(exact)}">${Fmt.delta(exact)}</b>`, sum: `<b>${Fmt.delta(approx)}</b>`, log: `<b>${Fmt.num(logs * 100, 2)}</b>` });
        slot.innerHTML = W.card({ title: t('box.title'), per: id.snapshot ? Fmt.month(id.m1) : SO.label('ytd'), chips: [W.chipLive()],
          body: `<div class="boxwrap">${boxSvg()}<div class="ctrl box-c">${ctrls}</div></div><p class="insight">${res}</p>
            <div class="acts"><button type="button" class="ib" data-reset-box>${esc(t('ui.reset'))}</button></div>` });
        slot.querySelectorAll('[data-s]').forEach(r => r.addEventListener('input', () => { st.s[+r.dataset.s] = +r.value; W.redraw(slot, draw, `[data-s="${r.dataset.s}"]`); }));
        slot.querySelector('[data-reset-box]').addEventListener('click', () => { st.s = fac.map(() => 0); W.redraw(slot, draw, '[data-reset-box]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
