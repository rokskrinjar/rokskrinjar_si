/* Sales Ops Manual · helpers shared by widgets and diagrams (card shell, widths, SVG bits). */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  W.width = (node, min) => Math.max(min || 280, Math.round(node.clientWidth || node.parentNode.clientWidth || 640));
  W.card = ({ title, per, chips, body, foot, cls }) => `<div class="wg${cls ? ' ' + cls : ''}"><div class="wg-h"><h3 class="t">${esc(title)}</h3>${per ? `<span class="per">${esc(per)}</span>` : ''}<span class="sp"></span>${(chips || []).join('')}</div><div class="wg-b">${body}</div>${foot || ''}</div>`;
  W.chipLive = () => `<span class="chip">${esc(t('ui.live'))}</span>`;
  W.chipAs = () => `<span class="chip as">${esc(t('ui.usesAssumptions'))}</span>`;
  W.chipSyn = () => `<span class="chip">${esc(t('ui.synthetic'))}</span>`;
  W.na = why => `<div class="na">${App.md(why)}</div>`;
  W.svgText = (x, y, s, cls, anchor) => `<text x="${x}" y="${y}"${cls ? ` class="${cls}"` : ''}${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(s)}</text>`;
  W.deltaCls = d => d == null ? '' : d >= 0 ? 'pos' : 'neg';
  // good = +1 when more is better, −1 when less is better (lost customers, discounts, errors)
  W.goodCls = (d, good) => d == null || Math.abs(d) < 1e-9 ? '' : (d > 0) === (good >= 0) ? 'pos' : 'neg';
  // naive word wrap for SVG labels: max characters per line
  W.wrap = (s, max) => { const out = []; let cur = ''; String(s).split(/\s+/).forEach(w => { if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; };
  W.lines = (x, y, lines, cls, anchor, lh) => lines.map((l, i) => `<text x="${x}" y="${y + i * (lh || 14)}"${cls ? ` class="${cls}"` : ''}${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(l)}</text>`).join('');
  // preset-specific i18n key with a generic fallback: key.preset → key
  W.tp = (k, v) => I18N.has(k + '.' + State.preset) ? t(k + '.' + State.preset, v) : t(k, v);
  W.tpk = k => I18N.has(k + '.' + State.preset) ? k + '.' + State.preset : k;
  W.tabs = (name, cur, items) => `<div class="tabs" role="tablist">${items.map(([k, l]) => `<button type="button" role="tab" aria-selected="${cur === k}" data-tab="${name}" data-v="${k}">${esc(l)}</button>`).join('')}</div>`;
  W.redraw = (slot, draw, focusSel) => { const y = window.scrollY; draw(); window.scrollTo(0, y); if (focusSel) { const n = slot.querySelector(focusSel); n && n.focus(); } };
  // keyboard activation for SVG elements that act as buttons
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('svg [role=button]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  // re-render widgets when the column width changes a lot (charts are drawn at real pixel width)
  let lastW = innerWidth, tm;
  addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 60 && App.dataReady) { lastW = innerWidth; App.render(); } }, 250); });
})();
