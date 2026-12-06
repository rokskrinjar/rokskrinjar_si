/* Sales Ops Manual · widget "raci": who is Responsible, Accountable, Consulted and Informed for each of the eight functions,
   for a small team or a large company. Click a cell to cycle R → A → C → I → empty. Saved in this browser only. */
(function () {
  'use strict';
  const esc = App.esc, t = (k, v) => I18N.t(k, v);
  const ROLES = { small: ['lead', 'analyst', 'ops', 'sd', 'fin', 'it'], large: ['head', 'team', 'sd', 'fin', 'it', 'mops'] };
  const DEF = {
    small: ['R--ACx', 'RCCACI', 'AR-II-', 'AR-CC-', 'ACRCC-', 'ACRI-C', 'ACRCI-', 'ARCC-I'],
    large: ['CR-AC-', 'CR-AC-', 'AR-I-C', 'AR-CC-', 'AR-CC-', 'AR-I-C', 'AR-CI-', 'ARC--C']
  };
  const parse = s => s.split('').map(c => c === '-' || c === 'x' ? '' : c);
  const CYC = ['', 'R', 'A', 'C', 'I'];
  W.register('raci', {
    mount(slot) {
      const st = { size: State.LS.get('raciSize') || 'small' };
      const load = sz => State.LS.get('raci.' + sz) || DEF[sz].map(parse);
      function draw() {
        const m = load(st.size), roles = ROLES[st.size];
        const probs = m.map((row, i) => { const a = row.filter(x => x === 'A').length, r = row.filter(x => x === 'R').length; return a !== 1 ? t('raci.needA', { n: i + 1, a }) : !r ? t('raci.needR', { n: i + 1 }) : null; }).filter(Boolean);
        const head = `<tr><th>${esc(t('raci.fn'))}</th>${roles.map(r => `<th>${esc(t('raci.role.' + r))}</th>`).join('')}</tr>`;
        const body = m.map((row, i) => `<tr><td><span class="no">${i + 1}</span> ${esc(t('fn.' + (i + 1) + '.name'))}</td>${row.map((v, j) => `<td><button type="button" class="rc rc-${v || 'x'}" data-r="${i}" data-c="${j}" aria-label="${esc(t('fn.' + (i + 1) + '.name') + ' · ' + t('raci.role.' + roles[j]) + ': ' + (v ? t('raci.' + v) : t('raci.none')))}">${v || '·'}</button></td>`).join('')}</tr>`).join('');
        slot.innerHTML = W.card({ title: t('raci.title'), per: t('raci.per'), chips: [`<div class="seg" role="group" aria-label="${esc(t('team.title'))}"><button type="button" data-sz="small" aria-pressed="${st.size === 'small'}">${esc(t('team.small'))}</button><button type="button" data-sz="large" aria-pressed="${st.size === 'large'}">${esc(t('team.large'))}</button></div>`],
          body: `<div class="tscroll"><table class="tbl raci"><thead>${head}</thead><tbody>${body}</tbody></table></div>
            <div class="legend">${CYC.slice(1).map(c => `<span><b class="rc rc-${c}">${c}</b>${esc(t('raci.' + c))}</span>`).join('')}</div>
            ${probs.length ? `<div class="na warn">${probs.map(esc).join('<br>')}</div>` : `<p class="insight">${App.md('raci.ok')}</p>`}
            <p class="cap">${esc(t('raci.cap'))}</p><div class="acts"><button type="button" class="ib" data-rdef>${esc(t('ui.reset'))}</button></div>` });
        slot.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => {
          const i = +b.dataset.r, j = +b.dataset.c, cur = load(st.size); cur[i][j] = CYC[(CYC.indexOf(cur[i][j]) + 1) % CYC.length];
          State.LS.set('raci.' + st.size, cur); W.redraw(slot, draw, `[data-r="${i}"][data-c="${j}"]`);
        }));
        slot.querySelectorAll('[data-sz]').forEach(b => b.addEventListener('click', () => { st.size = b.dataset.sz; State.LS.set('raciSize', st.size); W.redraw(slot, draw, `[data-sz="${st.size}"]`); }));
        slot.querySelector('[data-rdef]').addEventListener('click', () => { State.LS.del('raci.' + st.size); W.redraw(slot, draw, '[data-rdef]'); });
      }
      draw();
      return { update: draw, destroy() { } };
    }
  });
})();
