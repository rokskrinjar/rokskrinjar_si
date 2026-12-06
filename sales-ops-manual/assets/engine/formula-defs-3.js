/* Sales Ops Manual · formula definitions for chapters 7–8 (targets and incentives; pricing and margin). */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const D_ = 'data', A_ = 'assumption';

  // ---------------- chapter 7 · targets and incentives
  F.add({ id: 'quota', chapter: 7,
    name: L('Seller target (blended)', 'Cilj prodajalca (mešani)'), plain: L('total target × [weight × history share + (1 − weight) × potential share] × ramp factor', 'skupni cilj × [utež × delež zgodovine + (1 − utež) × delež potenciala] × faktor uvajanja'),
    tex: '@= = Q_{tot} \\cdot \\Big[@alpha \\cdot @hs + (1-@alpha) \\cdot @ps\\Big] \\cdot @rho \\cdot @k',
    explain: L('History alone punishes the good sellers; potential alone forgets the years spent building relationships. The ramp factor protects new sellers. The last factor rescales so that all targets add up to the total × buffer.', 'Samo zgodovina kaznuje dobre prodajalce; samo potencial pozabi na leta gradnje odnosov. Faktor uvajanja zaščiti nove prodajalce. Zadnji faktor preračuna, da se vsi cilji seštejejo v skupni cilj × varovalo.'),
    inputs: [{ k: 'alpha', sym: '\\alpha', label: L('weight of history', 'utež zgodovine'), unit: 'pct', src: A_ }, { k: 'hs', sym: 'R^{hist}_r/\\sum R^{hist}', label: L('share of last year’s revenue', 'delež lanskega prihodka'), unit: 'pct', src: D_ }, { k: 'ps', sym: '\\Omega_r/\\sum\\Omega', label: L('share of potential', 'delež potenciala'), unit: 'pct', src: D_ }, { k: 'rho', sym: '\\rho_r', label: L('ramp factor', 'faktor uvajanja'), unit: 'pct', src: A_ }, { k: 'k', sym: 'Q_{tot}\\cdot b / \\sum w', label: L('total × buffer ÷ sum of weights', 'skupaj × varovalo ÷ vsota uteži'), unit: 'eurK', src: A_ }],
    out: { sym: 'Q_r', unit: 'eurK' }, calc: ({ alpha, hs, ps, rho, k }) => (alpha * hs + (1 - alpha) * ps) * rho * k, sample: { alpha: .65, hs: .02, ps: .025, rho: 1, k: 2e7 } });
  F.byId.quota.tex = '@= = \\Big[@alpha \\cdot @hs + (1-@alpha) \\cdot @ps\\Big] \\cdot @rho \\cdot @k';
  F.add({ id: 'quotaSum', chapter: 7,
    name: L('Sum of targets', 'Vsota ciljev'), plain: L('the targets add up to the total target × buffer', 'cilji se seštejejo v skupni cilj × varovalo'),
    tex: '@= = \\sum_r Q_r = @Qt \\cdot @b',
    explain: L('Slightly more than the budget, usually 100–105 %, because empty positions and slow starts mean not every target will be reached.', 'Malo več od proračuna, običajno 100–105 %, ker prazna mesta in počasni začetki pomenijo, da ne bo dosežen vsak cilj.'),
    inputs: [{ k: 'Qt', sym: 'Q_{tot}', label: L('total target (next 12 months)', 'skupni cilj (naslednjih 12 mes.)'), unit: 'eurK', src: D_ }, { k: 'b', sym: 'b', label: L('buffer', 'varovalo'), unit: 'x', src: A_ }],
    out: { sym: '\\sum Q', unit: 'eurK' }, calc: ({ Qt, b }) => Qt * b, sample: { Qt: 1.7e7, b: 1.03 } });
  F.add({ id: 'corrAttPot', chapter: 7,
    name: L('Attainment against territory potential', 'Doseganje glede na potencial teritorija'), plain: L('correlation between sellers’ attainment and how rich their territory is', 'korelacija med doseganjem prodajalcev in tem, kako bogat je njihov teritorij'),
    tex: '@= = \\operatorname{corr}\\big(A_r,\\; \\Omega_r/\\bar\\Omega\\big),\\quad n = @n',
    explain: L('Close to zero is right. A clearly positive value means the plan rewards the map, not the seller: rich territories hit target, poor ones cannot.', 'Blizu nič je prav. Jasno pozitivna vrednost pomeni, da načrt nagrajuje zemljevid, ne prodajalca: bogati teritoriji dosežejo cilj, revni ga ne morejo.'),
    inputs: [{ k: 'c', sym: '\\rho', label: L('correlation', 'korelacija'), unit: 'dec', src: D_ }, { k: 'n', sym: 'n', label: L('sellers with a territory', 'prodajalci s teritorijem'), unit: 'int', src: D_ }],
    out: { sym: '\\rho_{A,\\Omega}', unit: 'dec' }, calc: ({ c }) => c, sample: { c: .05, n: 50 } });
  F.byId.corrAttPot.tex = '@= = \\operatorname{corr}\\big(A_r,\\; \\Omega_r/\\bar\\Omega\\big) = @c,\\quad n = @n';
  F.add({ id: 'payout', chapter: 7,
    name: L('Payout curve', 'Krivulja izplačila'), plain: L('share of target variable pay at a given attainment: nothing below the threshold, rising to target, accelerated above, easing off at the top', 'delež ciljne variabile pri danem doseganju: pod pragom nič, do cilja rast, nad ciljem pospešek, na vrhu umiritev'),
    tex: 'P(A) = \\begin{cases} 0 & A < @A0 \\\\ @pi0 + (1-@pi0)\\frac{A-@A0}{1-@A0} & @A0 \\le A < 1 \\\\ 1 + @lambda(A-1) & 1 \\le A < @Ac \\\\ 1 + @lambda(@Ac-1) + \\frac{1}{2}(A-@Ac) & A \\ge @Ac \\end{cases},\\quad P(@A) = @=',
    explain: L('Typical values: threshold 50 %, accelerator 2 (each percent above target counts double) and a cap at 120 %, after which each percent counts half, so the plan does not become a lottery.', 'Tipične vrednosti: prag 50 %, pospešek 2 (vsak odstotek nad ciljem šteje dvojno) in kapica pri 120 %, nad katero vsak odstotek šteje pol, da načrt ne postane loterija.'),
    inputs: [{ k: 'A', sym: 'A', label: L('attainment', 'doseganje'), unit: 'pct', src: D_ }, { k: 'A0', sym: 'A_0', label: L('threshold', 'prag'), unit: 'pct', src: A_ }, { k: 'pi0', sym: '\\pi_0', label: L('payout at the threshold', 'izplačilo na pragu'), unit: 'pct', src: A_ }, { k: 'lambda', sym: '\\lambda', label: L('accelerator', 'pospešek'), unit: 'dec1', src: A_ }, { k: 'Ac', sym: 'A_c', label: L('accelerator cap', 'kapica pospeška'), unit: 'pct', src: A_ }],
    out: { sym: 'P(A)', unit: 'pct' }, calc: ({ A, A0, pi0, lambda, Ac }) => A < A0 ? 0 : A < 1 ? pi0 + (1 - pi0) * (A - A0) / (1 - A0) : A < Ac ? 1 + lambda * (A - 1) : 1 + lambda * (Ac - 1) + .5 * (A - Ac), sample: { A: 1.1, A0: .5, pi0: .2, lambda: 2, Ac: 1.2 } });
  F.add({ id: 'cos', chapter: 7,
    name: L('Cost of selling (incl. commissions)', 'Strošek prodaje (s provizijami)'), plain: L('(salaries and cars + commissions + travel) ÷ revenue', '(plače in avtomobili + provizije + poti) ÷ prihodek'),
    tex: '@= = \\frac{@base + @pay + @trav}{@R}',
    explain: L('What it costs to sell one euro. Also track what each change to the plan costs at the margin, not just the average.', 'Koliko stane prodaja enega evra. Spremljaj tudi, koliko na robu stane vsaka sprememba načrta, ne le povprečje.'),
    inputs: [{ k: 'base', sym: '\\sum base_r', label: L('salaries and cars', 'plače in avtomobili'), unit: 'eurK', src: A_ }, { k: 'pay', sym: '\\sum P_r', label: L('commissions', 'provizije'), unit: 'eurK', src: A_ }, { k: 'trav', sym: '\\sum travel_r', label: L('travel', 'poti'), unit: 'eurK', src: A_ }, { k: 'R', sym: 'R', label: L('revenue', 'prihodek'), unit: 'eurK', src: D_ }],
    out: { sym: 'CoS', unit: 'pct' }, calc: ({ base, pay, trav, R }) => R ? (base + pay + trav) / R : 0, sample: { base: 3.5e6, pay: 6e5, trav: 4e5, R: 2.2e7 } });
  F.add({ id: 'roiRep', chapter: 7,
    name: L('Return on a seller', 'Donos prodajalca'), plain: L('(gross margin the seller brings − what the seller costs) ÷ what the seller costs', '(bruto marža prodajalca − strošek prodajalca) ÷ strošek prodajalca'),
    tex: '@= = \\frac{@GM - @C}{@C}',
    explain: L('Above zero the seller pays for themselves out of margin. Use it to compare roles and territories, not to rank people.', 'Nad nič se prodajalec poplača iz marže. Uporabi za primerjavo vlog in teritorijev, ne za razvrščanje ljudi.'),
    inputs: [{ k: 'GM', sym: 'GM_r', label: L('gross margin booked by the seller', 'bruto marža prodajalca'), unit: 'eurK', src: D_ }, { k: 'C', sym: 'C_r', label: L('cost of the seller (pay, car, commission)', 'strošek prodajalca (plača, avto, provizija)'), unit: 'eurK', src: A_ }],
    out: { sym: 'ROI_r', unit: 'pct' }, calc: ({ GM, C }) => C ? (GM - C) / C : 0, sample: { GM: 2.5e5, C: 7.4e4 } });

  // ---------------- chapter 8 · pricing and margin
  F.add({ id: 'leak', chapter: 8,
    name: L('Price leakage', 'Uhajanje cene'), plain: L('1 − what stays in the pocket ÷ list price', '1 − kar ostane v žepu ÷ cenik'),
    tex: '@= = 1 - \\frac{@pk}{@pl}',
    explain: L('Only part of the leak shows on the invoice; the rest is hidden in promotions, free delivery, payment terms and year-end rebates. Looking only at the average discount shows half the story.', 'Na računu je viden le del uhajanja; ostalo je skrito v akcijah, brezplačni dostavi, plačilnih rokih in letnih bonusih. Kdor gleda le povprečni popust, vidi polovico zgodbe.'),
    inputs: [{ k: 'pk', sym: 'p^{pocket}', label: L('pocket price (what stays)', 'cena v žepu (kar ostane)'), unit: 'eurK', src: A_ }, { k: 'pl', sym: 'p^{list}', label: L('list price', 'cenik'), unit: 'eurK', src: D_ }],
    out: { sym: 'Leak', unit: 'pct' }, calc: ({ pk, pl }) => pl ? 1 - pk / pl : 0, sample: { pk: 76, pl: 100 } });
  F.add({ id: 'breakEven', chapter: 8,
    name: L('Volume needed to pay for a discount', 'Količina, ki pokrije popust'), plain: L('extra volume needed = discount ÷ (margin − discount)', 'potrebna dodatna količina = popust ÷ (marža − popust)'),
    tex: '(1+\\Delta V)(@m - @d) = @m \\;\\Rightarrow\\; \\Delta V = \\frac{@d}{@m - @d} = @=',
    explain: L('With 40 % margin and an extra 5 % discount you must sell 14 % more just to stay at the same profit. With 30 % margin and 10 % discount, 50 % more.', 'Pri 40 % marže in 5 % dodatnega popusta moraš prodati 14 % več, samo da ostaneš na istem dobičku. Pri 30 % marže in 10 % popusta pa 50 % več.'),
    inputs: [{ k: 'd', sym: 'd', label: L('extra discount (share of price)', 'dodatni popust (delež cene)'), unit: 'pct', src: A_ }, { k: 'm', sym: 'm', label: L('margin rate', 'stopnja marže'), unit: 'pct', src: D_ }],
    out: { sym: '\\Delta V', unit: 'pct' }, calc: ({ d, m }) => m > d ? d / (m - d) : 0, sample: { d: .05, m: .4 } });
  F.add({ id: 'priceRise', chapter: 8,
    name: L('Volume a price rise can lose', 'Količina, ki jo dvig cene prenese'), plain: L('volume that may be lost = price rise ÷ (margin + price rise)', 'količina, ki jo smemo izgubiti = dvig cene ÷ (marža + dvig cene)'),
    tex: '@= = \\frac{@p}{@m + @p}',
    explain: L('The other side of the seesaw: a 1 % price rise at 40 % margin survives up to 2.4 % lost volume. That is why price realisation is one of the most important KPIs in distribution.', 'Druga stran gugalnice: 1 % višja cena pri 40 % marži prenese do 2,4 % izgube količine. Zato je realizacija cene med najpomembnejšimi kazalniki v distribuciji.'),
    inputs: [{ k: 'p', sym: 'p', label: L('price rise', 'dvig cene'), unit: 'pct', src: A_ }, { k: 'm', sym: 'm', label: L('margin rate', 'stopnja marže'), unit: 'pct', src: D_ }],
    out: { sym: '-\\Delta V_{max}', unit: 'pct' }, calc: ({ p, m }) => p / (m + p), sample: { p: .01, m: .4 } });
  F.add({ id: 'corridorFlag', chapter: 8,
    name: L('Below the price corridor', 'Pod cenovnim hodnikom'), plain: L('a sale is flagged when its price is below the 10th percentile of its group (product group × customer type)', 'prodaja je označena, ko je njena cena pod 10. percentilom skupine (skupina izdelkov × tip kupca)'),
    tex: '\\text{flag}_{ik} = \\mathbb{1}\\big[p_{ik} < Q_{0.10}(p \\mid g, seg, size)\\big],\\quad @p < @q',
    explain: L('Each product group and customer type gets a normal price range. Anything below the lower limit is reviewed, not forbidden.', 'Vsaka skupina izdelkov in tip kupca dobi normalen razpon cen. Kar je pod spodnjo mejo, pregledamo, ne prepovemo.'),
    inputs: [{ k: 'p', sym: 'p_{ik}', label: L('realised price (share of list)', 'dosežena cena (delež cenika)'), unit: 'pct', src: D_ }, { k: 'q', sym: 'Q_{0.10}', label: L('lower limit of the corridor', 'spodnja meja hodnika'), unit: 'pct', src: D_ }],
    out: { sym: 'flag', unit: 'int' }, calc: ({ p, q }) => p < q ? 1 : 0, sample: { p: .7, q: .75 } });
  F.add({ id: 'leakMoney', chapter: 8,
    name: L('Money lost below the corridor', 'Denar, izgubljen pod hodnikom'), plain: L('(median price − actual price) × quantity, added over the flagged sales', '(mediana cene − dejanska cena) × količina, sešteto po označenih prodajah'),
    tex: '@= = \\sum_{\\text{flagged}} (\\tilde p_k - p_{ik})\\, q_{ik} = @L,\\quad n = @n',
    explain: L('Ranking sellers by money lost, rather than by average discount, finds the leaking margin fastest.', 'Razvrstitev prodajalcev po izgubljenem denarju, ne po povprečnem popustu, najhitreje najde maržo, ki uhaja.'),
    inputs: [{ k: 'L', sym: '\\sum(\\tilde p-p)q', label: L('money below the median on flagged sales', 'denar pod mediano na označenih prodajah'), unit: 'eurK', src: D_ }, { k: 'n', sym: 'n', label: L('flagged order lines', 'označene postavke'), unit: 'int', src: D_ }],
    out: { sym: 'Leak', unit: 'eurK' }, calc: ({ L: l }) => l, sample: { L: 2.8e5, n: 11000 } });
})();
