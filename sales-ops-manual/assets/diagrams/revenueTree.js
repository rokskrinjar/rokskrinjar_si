/* Sales Ops Manual · diagram "revenueTree": gross margin at the root, every KPI hangs somewhere below. Each node shows the
   last 12 months, the change against the 12 before (green = good for the business, red = bad, whatever the sign) and opens
   its formula. Chapter 4; Studio Revenue. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.register('revenueTree', {
    mount(slot) {
      function node(n, depth) {
        const val = n.fid ? F.num(n.fid, n.inputs, Fmt.unit(n.v1, n.unit)) : esc(Fmt.unit(n.v1, n.unit));
        const d = n.d == null ? '' : `<span class="d ${W.goodCls(n.d, n.good)}">${Fmt.delta(n.d)}</span>`;
        const leaf = !n.kids.length;
        return `<li class="${leaf ? 'leaf' : ''}"><div class="tn${depth === 0 ? ' root' : ''}"><span class="nm">${esc(W.tp('tree.' + n.k))}</span><span class="vv">${val}${d}</span>${I18N.has('tree.' + n.k + '.hint') ? `<span class="hint">${esc(W.tp('tree.' + n.k + '.hint'))}</span>` : ''}</div>${leaf ? '' : `<ul>${n.kids.map(k => node(k, depth + 1)).join('')}</ul>`}</li>`;
      }
      function draw() {
        const tr = SO.revTree();
        slot.innerHTML = `<figure class="dg"><div class="rtree"><ul>${node(tr.root, 0)}</ul></div><figcaption>${esc(t('tree.cap', { a: SO.label('l12'), b: SO.label('p12') }))}</figcaption></figure>`;
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
