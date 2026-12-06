/* Sales Ops Manual · formula definitions for chapters 9–10 (forecasting; omnichannel and replenishment). */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const D_ = 'data', A_ = 'assumption';

  // ---------------- chapter 9 · forecasting
  F.add({ id: 'fcst', chapter: 9,
    name: L('Two-engine forecast', 'Napoved z dvema motorjema'), plain: L('run-rate (level + trend) × season × working days + open deals × their probability', 'tekoči posel (raven + trend) × sezona × delovni dnevi + odprti posli × njihova verjetnost'),
    tex: '\\hat R_t = \\underbrace{(@a + @b\\,@t)\\cdot @S \\cdot @Dt}{\\text{run-rate}} + \\underbrace{@pipe}{\\text{funnel}} = @=',
    explain: L('Repeat business is forecast from its own history: level, trend, the seasonal pattern and the number of working days. Projects are forecast from the funnel: each open deal counts with its probability in the month it is expected to close.', 'Ponavljajoči posel napovemo iz lastne zgodovine: raven, trend, sezonski vzorec in število delovnih dni. Projekte napovemo iz lijaka: vsak odprt posel šteje z verjetnostjo v mesecu, ko naj bi se zaključil.'),
    inputs: [{ k: 'a', sym: 'L_0', label: L('level (per month)', 'raven (na mesec)'), unit: 'eurK', src: D_ }, { k: 'b', sym: 'b', label: L('trend per month', 'trend na mesec'), unit: 'eurK', src: D_ }, { k: 'S', sym: 'S_m', label: L('seasonal index of the month', 'sezonski indeks meseca'), unit: 'dec', src: D_ }, { k: 'Dt', sym: 'D_t', label: L('working-day factor', 'faktor delovnih dni'), unit: 'dec', src: D_ }, { k: 'pipe', sym: '\\sum p_j A_j', label: L('weighted deals closing that month', 'tehtani posli, ki se zaključijo ta mesec'), unit: 'eurK', src: D_ }, { k: 't', sym: 't', label: L('month index', 'indeks meseca'), unit: 'int', src: D_ }],
    out: { sym: '\\hat R_t', unit: 'eurK' }, calc: ({ a, b, S, Dt, pipe, t }) => (a + b * t) * S * Dt + pipe, sample: { a: 2e6, b: 5000, S: 1.05, Dt: 1.02, pipe: 50000, t: 40 } });
  F.add({ id: 'season', chapter: 9,
    name: L('Seasonal index', 'Sezonski indeks'), plain: L('average of a calendar month ÷ the average month', 'povprečje koledarskega meseca ÷ povprečni mesec'),
    tex: '@= = \\frac{\\overline{y}_{m}}{\\overline{y}} = @S',
    explain: L('Measured as the ratio of each month to a centred 12-month average, then averaged over the years. Above 1 the month is stronger than average; August and December are usually weak.', 'Izmerjeno kot razmerje vsakega meseca do centriranega 12-mesečnega povprečja, nato povprečeno čez leta. Nad 1 je mesec močnejši od povprečja; avgust in december sta običajno šibka.'),
    inputs: [{ k: 'S', sym: 'S_m', label: L('index of the month', 'indeks meseca'), unit: 'dec', src: D_ }],
    out: { sym: 'S_m', unit: 'dec' }, calc: ({ S }) => S, sample: { S: .85 } });
  F.add({ id: 'workdays', chapter: 9,
    name: L('Working-day factor', 'Faktor delovnih dni'), plain: L('working days in the month ÷ the average month', 'delovni dnevi v mesecu ÷ povprečni mesec'),
    tex: '@= = \\frac{@wd}{@avg}',
    explain: L('One working day less can move a month by several percent. Easter and public holidays shift between months from year to year.', 'En delovni dan manj lahko mesec premakne za nekaj odstotkov. Velika noč in prazniki se iz leta v leto selijo med meseci.'),
    inputs: [{ k: 'wd', sym: 'wd_t', label: L('working days in the month', 'delovni dnevi v mesecu'), unit: 'int', src: D_ }, { k: 'avg', sym: '\\overline{wd}', label: L('average working days per month', 'povprečni delovni dnevi na mesec'), unit: 'dec1', src: D_ }],
    out: { sym: 'D_t', unit: 'dec' }, calc: ({ wd, avg }) => avg ? wd / avg : 0, sample: { wd: 20, avg: 20.9 } });
  F.add({ id: 'bias', chapter: 9,
    name: L('Forecast bias', 'Pristranskost napovedi'), plain: L('sum of (forecast − actual) ÷ sum of actuals', 'vsota (napoved − dejansko) ÷ vsota dejanskih'),
    tex: '@= = \\frac{\\sum_t (\\hat R_t - R_t)}{\\sum_t R_t} = \\frac{@e}{@A}',
    explain: L('Whether the forecast misses always in the same direction. Negative means too low (sandbagging), positive too high. Track it by manager: it is a behavioural signal, not a statistical one.', 'Ali se napoved vedno zmoti v isto smer. Negativno pomeni prenizko (podcenjevanje), pozitivno previsoko. Spremljaj po vodjih: je vedenjski signal, ne statistični.'),
    inputs: [{ k: 'e', sym: '\\sum(\\hat R - R)', label: L('sum of errors (with sign)', 'vsota napak (s predznakom)'), unit: 'eurK', src: D_ }, { k: 'A', sym: '\\sum R', label: L('sum of actuals', 'vsota dejanskih'), unit: 'eurK', src: D_ }],
    out: { sym: 'Bias', unit: 'pct' }, calc: ({ e, A }) => A ? e / A : 0, sample: { e: -2e5, A: 1e7 } });
  F.add({ id: 'pipeCov', chapter: 9,
    name: L('Pipeline coverage', 'Pokritost z lijakom'), plain: L('open pipeline ÷ (missing part of the target ÷ win rate)', 'odprt lijak ÷ (manjkajoči del cilja ÷ delež dobljenih)'),
    tex: '@= = \\frac{@P}{@G / @w}',
    explain: L('With a 30 % win rate you need 3.3 times more open deals than the amount still missing. Below 1 the target cannot be reached from what is in the funnel today.', 'Pri 30 % dobljenih potrebuješ 3,3-krat več odprtih poslov, kot manjka do cilja. Pod 1 cilja ni mogoče doseči s tem, kar je danes v lijaku.'),
    inputs: [{ k: 'P', sym: 'P', label: L('open pipeline closing in the next quarter', 'odprt lijak z zaključkom v naslednjem četrtletju'), unit: 'eurK', src: D_ }, { k: 'G', sym: 'G', label: L('gap: target for the quarter', 'vrzel: cilj za četrtletje'), unit: 'eurK', src: D_ }, { k: 'w', sym: 'w', label: L('win rate', 'delež dobljenih'), unit: 'pct', src: D_ }],
    out: { sym: 'Cov', unit: 'x' }, calc: ({ P: p, G, w }) => G ? p * w / G : 0, sample: { P: 1.3e6, G: 6.6e5, w: .34 } });
  F.add({ id: 'velocity', chapter: 9,
    name: L('Sales velocity', 'Hitrost prodaje'), plain: L('open opportunities × win rate × average deal ÷ length of the sales cycle', 'odprte priložnosti × delež dobljenih × povprečni posel ÷ dolžina prodajnega cikla'),
    tex: '@= = \\frac{@N \\cdot @w \\cdot @A}{@T}',
    explain: L('Euros per day the funnel produces. Four levers: more opportunities, a better win rate, bigger deals or a shorter cycle.', 'Evrov na dan, ki jih lijak proizvede. Štirje vzvodi: več priložnosti, boljši delež dobljenih, večji posli ali krajši cikel.'),
    inputs: [{ k: 'N', sym: 'N_{opp}', label: L('open opportunities', 'odprte priložnosti'), unit: 'int', src: D_ }, { k: 'w', sym: 'w', label: L('win rate', 'delež dobljenih'), unit: 'pct', src: D_ }, { k: 'A', sym: '\\bar A', label: L('average won deal', 'povprečni dobljeni posel'), unit: 'eurK', src: D_ }, { k: 'T', sym: '\\bar T_{cycle}', label: L('sales cycle (days)', 'prodajni cikel (dni)'), unit: 'int', src: D_ }],
    out: { sym: 'V', unit: 'eur' }, calc: ({ N, w, A, T }) => T ? N * w * A / T : 0, sample: { N: 80, w: .34, A: 26000, T: 90 } });

  // ---------------- chapter 10 · omnichannel and replenishment
  F.add({ id: 'cts', chapter: 10,
    name: L('Cost to serve', 'Strošek oskrbe'), plain: L('orders in each channel × cost per order, plus visits × cost per visit', 'naročila v vsakem kanalu × strošek naročila, plus obiski × strošek obiska'),
    tex: '@= = \\sum_c n_{ic}\\,\\kappa_c + v_i\\,c_i = @ch + @vi',
    explain: L('What it costs to serve one customer for a year. Channels differ by an order of magnitude: a field visit costs far more than an order that arrives through automatic replenishment.', 'Koliko stane oskrba enega kupca na leto. Kanali se razlikujejo za red velikosti: terenski obisk stane veliko več kot naročilo, ki pride prek samodejne oskrbe.'),
    inputs: [{ k: 'ch', sym: '\\sum_c n_{ic}\\kappa_c', label: L('order handling in channels', 'obdelava naročil v kanalih'), unit: 'eur', src: A_ }, { k: 'vi', sym: 'v_i c_i', label: L('visits × full cost of a visit', 'obiski × polni strošek obiska'), unit: 'eur', src: A_ }],
    out: { sym: 'CTS_i', unit: 'eur' }, calc: ({ ch, vi }) => ch + vi, sample: { ch: 120, vi: 900 } });
  F.add({ id: 'contrib', chapter: 10,
    name: L('Customer contribution', 'Prispevek kupca'), plain: L('gross margin − cost to serve', 'bruto marža − strošek oskrbe'),
    tex: '@= = @GM - @CTS',
    explain: L('Below zero the customer costs more to serve than they bring. The answer is rarely to drop them; it is usually to move their routine orders to a cheaper channel.', 'Pod nič nas kupec stane več, kot prinese. Odgovor je redko, da ga opustimo; običajno je, da njegova rutinska naročila prestavimo v cenejši kanal.'),
    inputs: [{ k: 'GM', sym: 'GM_i', label: L('gross margin (12 months)', 'bruto marža (12 mes.)'), unit: 'eur', src: D_ }, { k: 'CTS', sym: 'CTS_i', label: L('cost to serve', 'strošek oskrbe'), unit: 'eur', src: A_ }],
    out: { sym: 'Contrib_i', unit: 'eur' }, calc: ({ GM, CTS }) => GM - CTS, sample: { GM: 3000, CTS: 1000 } });
  F.add({ id: 'multiUplift', chapter: 10,
    name: L('Multichannel index', 'Indeks večkanalnosti'), plain: L('revenue of customers using k channels ÷ revenue of one-channel customers', 'prihodek kupcev s k kanali ÷ prihodek kupcev z enim kanalom'),
    tex: '@= = \\frac{\\bar R_{k}}{\\bar R_{1}} = \\frac{@Rk}{@R1}',
    explain: L('A selection trap: big and frequent buyers use more channels anyway. The index says who they are, not what a channel does. For the effect, compare the same customers before and after they start using a channel.', 'Past selekcije: veliki in pogosti kupci uporabljajo več kanalov že sami po sebi. Indeks pove, kdo so, ne kaj naredi kanal. Za učinek primerjaj iste kupce pred uvedbo kanala in po njej.'),
    inputs: [{ k: 'Rk', sym: '\\bar R_k', label: L('average revenue, k channels', 'povprečni prihodek, k kanalov'), unit: 'eur', src: D_ }, { k: 'R1', sym: '\\bar R_1', label: L('average revenue, one channel', 'povprečni prihodek, en kanal'), unit: 'eur', src: D_ }],
    out: { sym: 'Idx_k', unit: 'x' }, calc: ({ Rk, R1 }) => R1 ? Rk / R1 : 0, sample: { Rk: 9000, R1: 2000 } });
  F.add({ id: 'rop', chapter: 10, presets: ['distribution', 'projects'],
    name: L('Reorder point', 'Točka naročila'), plain: L('usage during the delivery time + safety stock', 'poraba v času dobave + varnostna zaloga'),
    tex: '@= = @d\\,@L + @z\\,@sd\\sqrt{@L}',
    explain: L('When the bin drops below this level, it is refilled. The safety stock covers the variation in usage during the lead time; z = 1.65 gives about 95 % of cycles without a stock-out.', 'Ko predal pade pod to raven, ga dopolnimo. Varnostna zaloga pokrije nihanje porabe v času dobave; z = 1,65 da okoli 95 % ciklov brez manjka.'),
    inputs: [{ k: 'd', sym: '\\bar d', label: L('average daily usage (pieces)', 'povprečna dnevna poraba (kosi)'), unit: 'dec1', src: D_ }, { k: 'L', sym: 'L', label: L('lead time (days)', 'čas dobave (dni)'), unit: 'dec1', src: A_ }, { k: 'z', sym: 'z', label: L('service factor', 'faktor storitve'), unit: 'dec', src: A_ }, { k: 'sd', sym: '\\sigma_d', label: L('daily usage spread', 'razpršenost dnevne porabe'), unit: 'dec1', src: D_ }],
    out: { sym: 's', unit: 'dec1' }, calc: ({ d, L: l, z, sd }) => d * l + z * sd * Math.sqrt(l), sample: { d: 6, L: 2, z: 1.65, sd: 3 } });
  F.add({ id: 'eoq', chapter: 10, presets: ['distribution', 'projects'],
    name: L('Optimal refill quantity', 'Optimalna količina dopolnitve'), plain: L('square root of (2 × yearly usage × cost per refill ÷ holding cost per piece)', 'kvadratni koren (2 × letna poraba × strošek dopolnitve ÷ strošek hrambe na kos)'),
    tex: '@= = \\sqrt{\\frac{2\\,@Dy\\,@K}{@H}}',
    explain: L('Refilling often costs handling; refilling rarely ties up stock. The square-root formula balances the two.', 'Pogosto dopolnjevanje stane obdelavo; redko dopolnjevanje veže zalogo. Formula s kvadratnim korenom uravnoteži oboje.'),
    inputs: [{ k: 'Dy', sym: 'D', label: L('yearly usage (pieces)', 'letna poraba (kosi)'), unit: 'int', src: D_ }, { k: 'K', sym: 'K', label: L('cost per refill', 'strošek dopolnitve'), unit: 'eur', src: A_ }, { k: 'H', sym: 'H', label: L('holding cost per piece per year', 'strošek hrambe na kos na leto'), unit: 'eur2', src: A_ }],
    out: { sym: 'Q^*', unit: 'int' }, calc: ({ Dy, K, H }) => H > 0 ? Math.sqrt(2 * Dy * K / H) : 0, sample: { Dy: 2000, K: 18, H: .5 } });
  F.add({ id: 'autoReplPayback', chapter: 10, presets: ['distribution'],
    name: L('Payback of automatic replenishment', 'Povračilo samodejne oskrbe'), plain: L('installation cost ÷ (extra margin per month − monthly fee)', 'strošek namestitve ÷ (dodatna marža na mesec − mesečni strošek)'),
    tex: '@= = \\frac{@set}{@gm - @fee}',
    explain: L('The extra margin comes from the measured effect (difference in differences) on a typical customer’s revenue before installation, times the margin rate.', 'Dodatna marža izhaja iz izmerjenega učinka (razlika razlik) na prihodku tipičnega kupca pred namestitvijo, krat stopnja marže.'),
    inputs: [{ k: 'set', sym: 'C^{set}', label: L('installation cost', 'strošek namestitve'), unit: 'eur', src: A_ }, { k: 'gm', sym: '\\Delta GM', label: L('extra gross margin per month', 'dodatna bruto marža na mesec'), unit: 'eur', src: D_ }, { k: 'fee', sym: 'c^{mo}', label: L('monthly running cost', 'mesečni strošek delovanja'), unit: 'eur', src: A_ }],
    out: { sym: 'T^{pay}', unit: 'months' }, calc: ({ set, gm, fee }) => gm > fee ? set / (gm - fee) : 0, sample: { set: 2400, gm: 160, fee: 45 } });
})();
