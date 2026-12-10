/* Sales Ops Manual · formula definitions for the last chapters of Part II: 15 (the first 90 days) and 20 (from reports to decisions).
   Chapters 21 and 22 reuse formulas of Part I (cvOmega, disrupt, planRev, auc, lift, gap, mape, tau). */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const D_ = 'data', A_ = 'assumption';

  // ---------------- chapter 15 · the first 90 days
  F.add({ id: 'manualHours', chapter: 15,
    name: L('Hours spent on reports made by hand', 'Ure za ročno izdelana poročila'),
    plain: L('reports made by hand × average hours each one takes per month', 'ročno izdelana poročila × povprečne ure, ki jih vsako vzame na mesec'),
    tex: '@= = @n \\cdot @h',
    explain: L('Every spreadsheet that someone rebuilds each month is time that does not go into analysis. The inventory finds them; automating the most used ones is usually the first quick win of Sales Ops.', 'Vsaka preglednica, ki jo nekdo vsak mesec sestavi znova, je čas, ki ne gre v analizo. Popis jih najde; avtomatizacija najbolj rabljenih je navadno prva hitra zmaga prodajnih operacij.'),
    inputs: [{ k: 'n', sym: 'n_{manual}', label: L('reports made by hand', 'ročno izdelana poročila'), unit: 'int', src: D_ }, { k: 'h', sym: '\\bar h', label: L('average hours per report and month', 'povprečne ure na poročilo in mesec'), unit: 'h', src: A_ }],
    out: { sym: 'H_{manual}', unit: 'h' }, calc: ({ n, h }) => n * h, sample: { n: 29, h: 3 } });
  F.add({ id: 'stake', chapter: 15,
    name: L('Money at stake in the quick wins', 'Denar na kocki pri hitrih zmagah'),
    plain: L('cases on this week’s list × average money behind one case', 'primeri na tedenskem seznamu × povprečen denar za enim primerom'),
    tex: '@= = \\sum_i m_i = @n \\cdot @m',
    explain: L('A case is a customer who went quiet, a deal past its date, a territory without a seller or a discount far above its peers. m is the revenue, the weighted deal value or the excess discount behind the case. Not all of it is won back; the sum says where to look first.', 'Primer je kupec, ki je utihnil, posel po roku, teritorij brez prodajalca ali popust daleč nad primerljivimi. m je prihodek, tehtana vrednost posla ali presežni popust za primerom. Vsega ne povrneš; vsota pove, kam pogledati najprej.'),
    inputs: [{ k: 'n', sym: 'n', label: L('cases on the list', 'primeri na seznamu'), unit: 'int', src: D_ }, { k: 'm', sym: '\\bar m', label: L('average money behind one case', 'povprečen denar za enim primerom'), unit: 'eurK', src: D_ }],
    out: { sym: 'S', unit: 'eurK' }, calc: ({ n, m }) => n * m, sample: { n: 120, m: 8000 } });

  // ---------------- chapter 20 · from reports to decisions
  F.add({ id: 'rptUnused', chapter: 20,
    name: L('Reports nobody opens', 'Poročila, ki jih nihče ne odpre'),
    plain: L('reports not opened in the last quarter ÷ all reports in the inventory', 'poročila, ki jih zadnje četrtletje ni odprl nihče ÷ vsa poročila v popisu'),
    tex: '@= = \\frac{@x}{@n}',
    explain: L('Use follows a power law: a few reports carry most of the views and a long tail carries none. Every report in the tail still has to be kept correct when a definition changes, so retiring it is cheaper than fixing it.', 'Raba sledi potenčnemu zakonu: nekaj poročil nosi večino ogledov, dolg rep pa nobenega. Vsako poročilo v repu je treba vseeno popraviti, ko se spremeni definicija, zato ga je ceneje ukiniti kot vzdrževati.'),
    inputs: [{ k: 'x', sym: 'n_{0}', label: L('reports with no views in the quarter', 'poročila brez ogledov v četrtletju'), unit: 'int', src: D_ }, { k: 'n', sym: 'N', label: L('reports in the inventory', 'poročila v popisu'), unit: 'int', src: A_ }],
    out: { sym: 'u_{0}', unit: 'pct' }, calc: ({ x, n }) => n ? x / n : 0, sample: { x: 17, n: 64 } });
  F.add({ id: 'defSpread', chapter: 20,
    name: L('Spread between definitions of revenue', 'Razkorak med definicijami prihodka'),
    plain: L('the largest “revenue this year” in the reports ÷ the smallest − 1', 'največji »letošnji prihodek« v poročilih ÷ najmanjši − 1'),
    tex: '@= = \\frac{@hi}{@lo} - 1',
    explain: L('Gross at list price, net after discounts, and only what sellers booked: three honest numbers for three questions. Without one agreed definition in a semantic layer, every meeting first argues about which one is right.', 'Bruto po ceniku, neto po popustih in le to, kar so knjižili prodajalci: tri poštene številke za tri vprašanja. Brez ene dogovorjene definicije v semantičnem sloju se vsak sestanek najprej prepira, katera je prava.'),
    inputs: [{ k: 'hi', sym: 'R_{max}', label: L('largest revenue this year among the definitions', 'največji letošnji prihodek med definicijami'), unit: 'eurK', src: D_ }, { k: 'lo', sym: 'R_{min}', label: L('smallest revenue this year among the definitions', 'najmanjši letošnji prihodek med definicijami'), unit: 'eurK', src: D_ }],
    out: { sym: '\\Delta_{def}', unit: 'pct' }, calc: ({ hi, lo }) => lo ? hi / lo - 1 : 0, sample: { hi: 2.9e7, lo: 2.5e7 } });
  // ---------------- Sales Ops App · a plain share (chapter 5, customers)
  F.add({ id: 'pctShare', chapter: 5,
    name: L('Share', 'Delež'),
    plain: L('the part ÷ the whole', 'del ÷ celota'),
    tex: '@= = \\frac{@x}{@n}',
    explain: L('Used in the Sales Ops App for shares of customers and of revenue in the slice chosen with the filters: the top fifth of customers, the value at risk, the share of wallet.', 'V aplikaciji Sales Ops za deleže kupcev in prihodka v izrezu, izbranem s filtri: zgornja petina kupcev, vrednost v nevarnosti, delež denarnice.'),
    inputs: [{ k: 'x', sym: 'x', label: L('the part', 'del'), unit: 'eurK', src: D_ }, { k: 'n', sym: 'n', label: L('the whole', 'celota'), unit: 'eurK', src: D_ }],
    out: { sym: 's', unit: 'pct' }, calc: ({ x, n }) => n ? x / n : 0, sample: { x: 2e6, n: 8e6 } });
  F.add({ id: 'gmBridge', chapter: 8,
    name: L('Margin bridge', 'Most marže'),
    plain: L('margin last year + volume + mix + list price + discount + purchase cost + new − lost products = margin this year', 'marža lani + količina + mešanica + cenik + popust + nabavna cena + novi − opuščeni izdelki = marža letos'),
    tex: '@= = @G0 + @V + @M + @Pl + @Pd + @C + @N + @Lo',
    explain: L('For products sold in both years: volume at last year’s average margin per unit, mix as the shift towards products with a higher or lower margin, list price and discount per unit, and purchase cost per unit, each on this year’s quantities. Products sold in only one year get their own bars. The bridge closes exactly.', 'Za izdelke, prodane v obeh letih: količina po lanski povprečni marži na enoto, mešanica kot premik k izdelkom z višjo ali nižjo maržo, cenik in popust na enoto ter nabavna cena na enoto, vse na letošnjih količinah. Izdelki, prodani le v enem letu, dobijo svoja stolpca. Most se zapre natančno.'),
    inputs: [{ k: 'G0', sym: 'GM_0', label: L('gross margin last year', 'bruto marža lani'), unit: 'eurK', src: D_ }, { k: 'V', sym: '\\Delta_V', label: L('volume', 'količina'), unit: 'eurK', src: D_ }, { k: 'M', sym: '\\Delta_M', label: L('mix', 'mešanica'), unit: 'eurK', src: D_ },
      { k: 'Pl', sym: '\\Delta_{list}', label: L('list price', 'cenik'), unit: 'eurK', src: D_ }, { k: 'Pd', sym: '\\Delta_{disc}', label: L('discount', 'popust'), unit: 'eurK', src: D_ }, { k: 'C', sym: '\\Delta_{cost}', label: L('purchase cost', 'nabavna cena'), unit: 'eurK', src: D_ },
      { k: 'N', sym: 'GM_{new}', label: L('margin of new products', 'marža novih izdelkov'), unit: 'eurK', src: D_ }, { k: 'Lo', sym: '-GM_{lost}', label: L('margin of products no longer sold', 'marža opuščenih izdelkov'), unit: 'eurK', src: D_ }],
    out: { sym: 'GM_1', unit: 'eurK' }, calc: ({ G0, V, M, Pl, Pd, C, N, Lo }) => G0 + V + M + Pl + Pd + C + N + Lo, sample: { G0: 8e6, V: 2e5, M: -5e4, Pl: 3e5, Pd: -1e5, C: -2e5, N: 5e4, Lo: -3e4 } });
  F.add({ id: 'growthBridge', chapter: 21,
    name: L('Plan from the bottom up', 'Plan od spodaj navzgor'),
    plain: L('base − customers we lose + growth of kept customers + price + white space won + new customers = projection; target − projection = gap', 'osnova − izgubljeni kupci + rast obdržanih + cena + osvojene bele lise + novi kupci = projekcija; cilj − projekcija = vrzel'),
    tex: '@= = @R0 + @Lo + @Ke + @Pr + @Xs + @Nw',
    explain: L('The base is the last twelve months. Losses, growth of kept customers and new customers repeat last year’s rates; price is the planned list price change and white space the share of the gap to potential the team expects to win (both in ⚙). The target is the base times the planned growth; what the projection does not reach is the gap the levers must close.', 'Osnova je zadnjih dvanajst mesecev. Izgube, rast obdržanih in novi kupci ponovijo lanske stopnje; cena je načrtovana sprememba cenika, bele lise pa delež vrzeli do potenciala, ki ga ekipa pričakuje osvojiti (oboje v ⚙). Cilj je osnova, pomnožena z načrtovano rastjo; kar projekcija ne doseže, je vrzel, ki jo morajo zapreti vzvodi.'),
    inputs: [{ k: 'R0', sym: 'R_0', label: L('revenue of the last 12 months', 'prihodek zadnjih 12 mesecev'), unit: 'eurK', src: D_ }, { k: 'Lo', sym: '\\Delta_{lost}', label: L('customers we lose, at last year’s rate', 'izgubljeni kupci po lanski stopnji'), unit: 'eurK', src: D_ },
      { k: 'Ke', sym: '\\Delta_{kept}', label: L('growth of kept customers, at last year’s rate', 'rast obdržanih po lanski stopnji'), unit: 'eurK', src: D_ }, { k: 'Pr', sym: '\\Delta_{price}', label: L('planned price change', 'načrtovana sprememba cene'), unit: 'eurK', src: A_ },
      { k: 'Xs', sym: '\\Delta_{space}', label: L('white space won', 'osvojene bele lise'), unit: 'eurK', src: A_ }, { k: 'Nw', sym: '\\Delta_{new}', label: L('new and returning customers, at last year’s rate', 'novi in vrnjeni kupci po lanski stopnji'), unit: 'eurK', src: D_ }],
    out: { sym: '\\hat R_1', unit: 'eurK' }, calc: ({ R0, Lo, Ke, Pr, Xs, Nw }) => R0 + Lo + Ke + Pr + Xs + Nw, sample: { R0: 2.4e7, Lo: -8e5, Ke: 9e5, Pr: 5e5, Xs: 4e5, Nw: 1e6 } });
})();
