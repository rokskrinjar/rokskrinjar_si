/* Sales Ops Manual · diagram + widget "bucket": active customers as water in a bucket. New and returning customers pour in,
   lost customers leak out of holes in the bottom. Live from the demo data, with why customers left and the year before.
   Chapter 4; Studio Revenue. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('bucket', {
    mount(slot) {
      function draw() {
        const P = State.preset, b = SO.bucket();
        const prev = P === 'saas' ? SO.bucket({ w0: [11, 11], w1: [23, 23] }) : SO.bucket({ w0: [0, 11], w1: [12, 23] });
        const inp = { N0: b.N0, Nw: b.nw, Rt: b.ret, Lo: b.lost };
        const narrow = W.width(slot) < 560;
        const Wd = narrow ? 360 : 660, cx = narrow ? 180 : 300, top = 96, bot = 268, tw = 230, bw = 170;
        const cap = Math.max(b.N0, b.N1) * 1.18, lvl = n => bot - (bot - top) * n / cap;
        const xAt = (y, side) => cx + side * (bw / 2 + (tw - bw) / 2 * (bot - y) / (bot - top));
        const y1 = lvl(b.N1), y0 = lvl(b.N0);
        let s = `<svg viewBox="0 0 ${Wd} ${narrow ? 352 : 330}" class="bucket" role="group" aria-label="${esc(t('bk.aria'))}">`;
        s += `<polygon class="water" points="${xAt(y1, -1)},${y1} ${xAt(y1, 1)},${y1} ${cx + bw / 2},${bot} ${cx - bw / 2},${bot}"/>`;
        s += `<path class="pail" d="M${cx - tw / 2} ${top} L${cx - bw / 2} ${bot} H${cx + bw / 2} L${cx + tw / 2} ${top}"/><path class="rim" d="M${cx - tw / 2 - 6} ${top} H${cx + tw / 2 + 6}"/>`;
        s += `<line x1="${xAt(y0, -1) + 4}" x2="${xAt(y0, 1) - 4}" y1="${y0}" y2="${y0}" class="lvl0"/><text x="${xAt(y0, 1) + 6}" y="${y0 + 4}" class="sm">${esc(t('bk.before', { n: Fmt.int(b.N0) }))}</text>`;
        s += `<g role="button" tabindex="0" data-f="bucket" data-in="${esc(JSON.stringify(inp))}"><text x="${cx}" y="${(y1 + bot) / 2 + 2}" text-anchor="middle" class="nbig">${esc(Fmt.int(b.N1))}</text><text x="${cx}" y="${(y1 + bot) / 2 + 22}" text-anchor="middle" class="nsm">${esc(t('bk.level'))}</text></g>`;
        // inflows
        const tap = (x, k, n, r, f) => `<g role="button" tabindex="0" data-f="${f.id}" data-in="${esc(JSON.stringify(f.inputs))}"><path class="pipe" d="M${x} 20 V${top - 22}"/><path class="flow" d="M${x} ${top - 22} V${Math.max(top + 8, y1 - 4)}"/>
          <text x="${x + (x < cx ? -10 : 10)}" y="30" text-anchor="${x < cx ? 'end' : 'start'}" class="lbl">${esc(t('bk.' + k))} +${esc(Fmt.int(n))}</text><text x="${x + (x < cx ? -10 : 10)}" y="46" text-anchor="${x < cx ? 'end' : 'start'}" class="sm">${esc(Fmt.eurK(r))}${P === 'saas' ? ' ARR' : ''}</text></g>`;
        s += tap(cx - 60, 'new', b.nw, b.Rnew, { id: 'bucket', inputs: inp });
        if (P !== 'saas' || b.ret) s += tap(cx + 60, 'ret', b.ret, b.Rret, { id: 'bucket', inputs: inp });
        // leaks
        const holes = [-50, 0, 50];
        holes.forEach(dx => { s += `<circle cx="${cx + dx}" cy="${bot - 1}" r="3.2" class="hole"/><path class="drip" d="M${cx + dx} ${bot + 4} q -4 9 0 13 q 4 -4 0 -13z"/>`; });
        s += `<g role="button" tabindex="0" data-f="bucket" data-in="${esc(JSON.stringify(inp))}"><text x="${cx}" y="${bot + 42}" text-anchor="middle" class="lbl neg">${esc(t('bk.lost'))} −${esc(Fmt.int(b.lost))}</text><text x="${cx}" y="${bot + 58}" text-anchor="middle" class="sm">−${esc(Fmt.eurK(-b.Rlost))}${P === 'saas' ? ' ARR' : ''}</text></g>`;
        s += '</svg>';
        // why they left
        const causes = Object.keys(b.causes).map(k => [k, b.causes[k]]).sort((x, y) => y[1] - x[1]);
        const mx = Math.max(...causes.map(c => c[1]), 1);
        const why = causes.map(([k, n]) => `<div class="row"><span>${esc(t('cause.' + k))}</span><span class="bar"><i style="width:${(n / mx * 100).toFixed(1)}%;background:var(--q4)"></i></span><span class="v">${F.num('share', { x: n, n: b.lost }, Fmt.int(n))}</span></div>`).join('');
        const per = b.snap ? t('bk.perSnap', { a: Fmt.month(b.w0[1]), b: Fmt.month(b.w1[1]) }) : t('bk.per', { a: Fmt.range(b.w1[0], b.w1[1]), b: Fmt.range(b.w0[0], b.w0[1]) });
        const Rin = b.Rnew + b.Rret, ratio = Rin > 0 ? -b.Rlost / Rin : 0;
        const ins = App.md(b.nw + b.ret >= b.lost ? 'bk.insUp' : 'bk.insDown', { nw: `<b>${Fmt.int(b.nw + b.ret)}</b>`, lo: `<b>${Fmt.int(b.lost)}</b>`, share: F.num('share', { x: -b.Rlost, n: Rin }, Fmt.pct(ratio, 0)) });
        const prevRow = `<table class="kv cmp"><tbody><tr><td></td><td>${esc(t('bk.new'))}</td><td>${esc(t('bk.ret'))}</td><td>${esc(t('bk.lost'))}</td><td>N</td></tr>
          <tr><td>${esc(prev.snap ? Fmt.month(prev.w1[1]) : Fmt.range(prev.w1[0], prev.w1[1]))}</td><td>${Fmt.int(prev.nw)}</td><td>${Fmt.int(prev.ret)}</td><td>${Fmt.int(prev.lost)}</td><td>${Fmt.int(prev.N1)}</td></tr>
          <tr><td>${esc(b.snap ? Fmt.month(b.w1[1]) : Fmt.range(b.w1[0], b.w1[1]))}</td><td>${Fmt.int(b.nw)}</td><td>${Fmt.int(b.ret)}</td><td>${Fmt.int(b.lost)}</td><td>${Fmt.int(b.N1)}</td></tr></tbody></table>`;
        slot.innerHTML = W.card({ title: t('bk.title'), per, chips: [W.chipLive()],
          body: `<div class="dgw">${s}</div><p class="insight">${ins}</p>
            <div class="split" style="margin-top:16px"><div><div class="dr-t">${esc(t('bk.why'))}</div><div class="bars-h">${why}</div></div><div><div class="dr-t">${esc(t('bk.prev'))}</div>${prevRow}</div></div>
            <p class="cap">${esc(W.tp('bk.def'))}</p>` });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
