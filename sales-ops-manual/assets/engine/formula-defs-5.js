/* Sales Ops Manual · formula definitions for chapters 11–12 (KPIs and tools; ideas from other industries). */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const D_ = 'data', A_ = 'assumption';

  // ---------------- chapter 11 · KPIs, rhythm and tools
  F.add({ id: 'dq', chapter: 11,
    name: L('Data quality', 'Kakovost podatkov'), plain: L('valid values in the critical fields ÷ all values that should be there', 'veljavne vrednosti v ključnih poljih ÷ vse vrednosti, ki bi morale biti'),
    tex: '@= = \\frac{1}{|F|}\\sum_{f \\in F} \\frac{n_{valid}(f)}{N} = \\frac{@v}{@F \\cdot @N}',
    explain: L('Critical fields are the ones every analysis needs: segment, size, size driver, seller of record, region, channel. Analytics is never better than the data underneath it.', 'Ključna polja so tista, ki jih potrebuje vsaka analiza: segment, velikost, gonilo velikosti, pristojni prodajalec, regija, kanal. Analitika ni nikoli boljša od podatkov pod njo.'),
    inputs: [{ k: 'v', sym: '\\sum n_{valid}', label: L('valid values', 'veljavne vrednosti'), unit: 'int', src: D_ }, { k: 'F', sym: '|F|', label: L('critical fields', 'ključna polja'), unit: 'int', src: D_ }, { k: 'N', sym: 'N', label: L('customers', 'kupci'), unit: 'int', src: D_ }],
    out: { sym: 'DQ', unit: 'pct' }, calc: ({ v, F: f, N }) => f && N ? v / (f * N) : 0, sample: { v: 28000, F: 6, N: 5000 } });

  // ---------------- chapter 12 · ideas from other industries
  F.add({ id: 'lift', chapter: 12,
    name: L('Lift ("customers like you also bought")', 'Dvig („kupci kot ti so kupili tudi“)'), plain: L('how much more likely B is among buyers of A than among all customers', 'koliko bolj verjeten je B med kupci A kot med vsemi kupci'),
    tex: '@= = \\frac{P(B \\mid A)}{P(B)} = \\frac{@pBA}{@pB}',
    explain: L('Above 1 the two go together. Customers who buy A but not B are the next-best-product list for the seller and the webshop.', 'Nad 1 gresta skupaj. Kupci, ki kupujejo A, ne pa B, so seznam „naslednji izdelek“ za prodajalca in spletno trgovino.'),
    inputs: [{ k: 'pBA', sym: 'P(B|A)', label: L('share of A-buyers who also buy B', 'delež kupcev A, ki kupijo tudi B'), unit: 'pct', src: D_ }, { k: 'pB', sym: 'P(B)', label: L('share of all customers who buy B', 'delež vseh kupcev, ki kupijo B'), unit: 'pct', src: D_ }],
    out: { sym: 'Lift', unit: 'x' }, calc: ({ pBA, pB }) => pB ? pBA / pB : 0, sample: { pBA: .24, pB: .14 } });
  F.add({ id: 'tierGM', chapter: 12,
    name: L('Margin per order in a service tier', 'Marža na naročilo v ravni storitve'), plain: L('gross margin in the tier ÷ orders in the tier', 'bruto marža v ravni ÷ naročila v ravni'),
    tex: '@= = \\frac{\\sum (p_{tier} - c_{tier})\\,q}{n_{tier}} = \\frac{@G}{@O}',
    explain: L('Pricing by urgency and capacity: tiers that cost more to serve should earn more per order, or be priced so they do.', 'Cene po nujnosti in zmogljivosti: ravni, ki jih je dražje streči, naj zaslužijo več na naročilo ali pa naj imajo tako ceno.'),
    inputs: [{ k: 'G', sym: '\\sum (p-c)q', label: L('gross margin in the tier', 'bruto marža v ravni'), unit: 'eurK', src: D_ }, { k: 'O', sym: 'n_{tier}', label: L('orders in the tier', 'naročila v ravni'), unit: 'int', src: D_ }],
    out: { sym: 'GM/order', unit: 'eur' }, calc: ({ G, O }) => O ? G / O : 0, sample: { G: 4e6, O: 10000 } });
  F.add({ id: 'clvBase', chapter: 12,
    name: L('Value of an installed base', 'Vrednost nameščene baze'), plain: L('yearly margin on consumables per unit of base ÷ (1 + interest rate − retention)', 'letna marža na potrošnem materialu na enoto baze ÷ (1 + obrestna mera − zadržanje)'),
    tex: '@= = \\frac{@GM}{1 + @delta - @r}',
    explain: L('Razor and blade: each tool, machine or seat sold is a base that keeps creating demand. Its value is the lifetime value of that stream.', 'Brivnik in rezila: vsako prodano orodje, stroj ali sedež je baza, ki ves čas ustvarja povpraševanje. Njena vrednost je življenjska vrednost tega toka.'),
    inputs: [{ k: 'GM', sym: 'GM_{cons}', label: L('yearly margin on consumables per unit of base', 'letna marža na potrošnem materialu na enoto baze'), unit: 'eur', src: D_ }, { k: 'delta', sym: '\\delta', label: L('discount rate', 'diskontna stopnja'), unit: 'pct', src: A_ }, { k: 'r', sym: 'r', label: L('retention rate', 'stopnja zadržanja'), unit: 'pct', src: D_ }],
    out: { sym: 'CLV_{base}', unit: 'eur' }, calc: ({ GM, delta, r }) => GM / (1 + delta - r), sample: { GM: 900, delta: .08, r: .88 } });
  F.add({ id: 'nrrGen', chapter: 12,
    name: L('Net revenue retention of a cohort', 'Neto zadržani prihodek letnika'), plain: L('what last year’s customers spend this year ÷ what they spent last year', 'koliko lanski kupci porabijo letos ÷ koliko so porabili lani'),
    tex: '@= = \\frac{R^{coh}_{t}}{R^{coh}_{t-1}} = \\frac{@R1}{@R0}',
    explain: L('The subscription metric applied to any business: above 100 % the existing customers grow on their own, before a single new customer is won.', 'Naročniški kazalnik za vsak posel: nad 100 % obstoječi kupci rastejo sami, še preden pridobimo enega samega novega.'),
    inputs: [{ k: 'R1', sym: 'R^{coh}_t', label: L('this year, from last year’s customers', 'letos, od lanskih kupcev'), unit: 'eurK', src: D_ }, { k: 'R0', sym: 'R^{coh}_{t-1}', label: L('last year, the same customers', 'lani, isti kupci'), unit: 'eurK', src: D_ }],
    out: { sym: 'NRR', unit: 'pct' }, calc: ({ R1, R0 }) => R0 ? R1 / R0 : 0, sample: { R1: 2.4e7, R0: 2.3e7 } });
  F.add({ id: 'saveRate', chapter: 12,
    name: L('Save rate of the at-risk list', 'Stopnja reševanja s seznama ogroženih'), plain: L('quiet customers who came back ÷ all customers who were quiet', 'tihi kupci, ki so se vrnili ÷ vsi kupci, ki so bili tihi'),
    tex: '@= = \\frac{@s}{@n}',
    explain: L('Measured three months back: who was on the at-risk list then, and who has ordered since. Calls made from the list should push this up.', 'Izmerjeno tri mesece nazaj: kdo je bil takrat na seznamu ogroženih in kdo je od takrat naročil. Klici s seznama naj ta delež dvignejo.'),
    inputs: [{ k: 's', sym: 'n_{saved}', label: L('came back', 'vrnili so se'), unit: 'int', src: D_ }, { k: 'n', sym: 'n_{risk}', label: L('were at risk', 'bili so ogroženi'), unit: 'int', src: D_ }],
    out: { sym: 'Save', unit: 'pct' }, calc: ({ s, n }) => n ? s / n : 0, sample: { s: 200, n: 500 } });
  F.add({ id: 'km', chapter: 12,
    name: L('Survival curve (Kaplan–Meier)', 'Krivulja preživetja (Kaplan–Meier)'), plain: L('share of new customers still buying t months after they started', 'delež novih kupcev, ki še kupujejo t mesecev po začetku'),
    tex: '\\hat S(t) = \\prod_{t_i \\le t}\\Big(1 - \\frac{d_i}{n_i}\\Big),\\quad \\hat S(12) = @S,\\quad n = @n',
    explain: L('Each month, the share of customers still at risk who leave is multiplied through. Customers who joined recently count only for the months we have seen.', 'Vsak mesec se pomnoži delež kupcev, ki so še v igri in odidejo. Kupci, ki so se pridružili pred kratkim, štejejo le za mesece, ki smo jih videli.'),
    inputs: [{ k: 'S', sym: '\\hat S(12)', label: L('still buying after 12 months', 'še kupuje po 12 mesecih'), unit: 'pct', src: D_ }, { k: 'n', sym: 'n', label: L('new customers followed', 'spremljani novi kupci'), unit: 'int', src: D_ }],
    out: { sym: '\\hat S(12)', unit: 'pct' }, calc: ({ S }) => S, sample: { S: .86, n: 1000 } });
  F.add({ id: 'hazard', chapter: 12,
    name: L('Hazard rate', 'Stopnja tveganja odhoda'), plain: L('customers lost ÷ customer-months at risk', 'izgubljeni kupci ÷ meseci kupcev v igri'),
    tex: '@= = \\frac{@d}{@r}',
    explain: L('The monthly chance that a customer still with us leaves. It is highest in the first months, which is why onboarding pays.', 'Mesečna verjetnost, da kupec, ki je še z nami, odide. Najvišja je v prvih mesecih, zato se dobro uvajanje izplača.'),
    inputs: [{ k: 'd', sym: 'd', label: L('lost in their first year', 'izgubljeni v prvem letu'), unit: 'int', src: D_ }, { k: 'r', sym: '\\sum n_t', label: L('customer-months at risk', 'meseci kupcev v igri'), unit: 'int', src: D_ }],
    out: { sym: 'h', unit: 'pct' }, calc: ({ d, r }) => r ? d / r : 0, sample: { d: 60, r: 9000 } });
  F.add({ id: 'uShare', chapter: 12,
    name: L('Share of hours with customers (measured)', 'Delež ur pri kupcih (izmerjeno)'), plain: L('hours with customers per seller ÷ working hours per seller', 'ure pri kupcih na prodajalca ÷ delovne ure na prodajalca'),
    tex: '@= = \\frac{@Hc}{@h}',
    explain: L('Route optimisation does not hire anyone: it moves hours from the car to the customer. This is the number it should raise.', 'Optimizacija poti ne zaposli nikogar: ure prestavi iz avta k kupcu. To je številka, ki naj jo dvigne.'),
    inputs: [{ k: 'Hc', sym: 'H_{cust}', label: L('hours with customers per seller', 'ure pri kupcih na prodajalca'), unit: 'h', src: A_ }, { k: 'h', sym: 'h', label: L('working hours per year', 'delovne ure na leto'), unit: 'int', src: A_ }],
    out: { sym: 'u', unit: 'pct' }, calc: ({ Hc, h }) => h ? Hc / h : 0, sample: { Hc: 330, h: 1700 } });
  F.add({ id: 'aboveExp', chapter: 12,
    name: L('Performance against expectation', 'Uspešnost glede na pričakovano'), plain: L('attainment − what the territory and tenure predict', 'doseganje − kar napovesta teritorij in staž'),
    tex: '@= = A_r - \\hat A(\\Omega_r, \\text{tenure}_r) = @A - @E',
    explain: L('Rates sellers by how far they beat what their circumstances predict, not by raw revenue. The prediction is a least-squares fit across all sellers.', 'Prodajalce oceni po tem, za koliko presežejo, kar napovedujejo njihove okoliščine, ne po surovem prihodku. Napoved je prileganje po metodi najmanjših kvadratov čez vse prodajalce.'),
    inputs: [{ k: 'A', sym: 'A_r', label: L('attainment', 'doseganje'), unit: 'pct', src: D_ }, { k: 'E', sym: '\\hat A', label: L('expected attainment', 'pričakovano doseganje'), unit: 'pct', src: D_ }],
    out: { sym: '\\epsilon_r', unit: 'pct' }, calc: ({ A, E }) => A - E, sample: { A: 1.2, E: .95 } });
  F.add({ id: 'auc', chapter: 12,
    name: L('How well a risk score sorts (AUC)', 'Kako dobro ocena tveganja razvršča (AUC)'), plain: L('chance that a customer who left scored higher than one who stayed', 'verjetnost, da je imel kupec, ki je odšel, višjo oceno od kupca, ki je ostal'),
    tex: '@= = P(s_{left} > s_{stayed}) = @a,\\quad n = @n',
    explain: L('0.5 is a coin toss, 1 is perfect. A behavioural score from ordering rhythm (or usage) three months ago is judged by who actually left since.', '0,5 je met kovanca, 1 je popolno. Vedenjska ocena iz ritma naročanja (ali uporabe) pred tremi meseci se meri po tem, kdo je od takrat res odšel.'),
    inputs: [{ k: 'a', sym: 'AUC', label: L('area under the curve', 'površina pod krivuljo'), unit: 'dec', src: D_ }, { k: 'n', sym: 'n', label: L('customers scored', 'ocenjeni kupci'), unit: 'int', src: D_ }],
    out: { sym: 'AUC', unit: 'dec' }, calc: ({ a }) => a, sample: { a: .7, n: 4000 } });
  F.add({ id: 'tierMigration', chapter: 12,
    name: L('Customers moving up a tier', 'Kupci, ki se premaknejo raven višje'), plain: L('customers in a higher tier than last year ÷ all customers in both years', 'kupci v višji ravni kot lani ÷ vsi kupci v obeh letih'),
    tex: '@= = \\frac{@u}{@n}',
    explain: L('Status tiers and streaks work only if customers actually climb. The migration matrix shows who moves where.', 'Ravni statusa in nizi delujejo le, če kupci res plezajo. Matrika prehodov pokaže, kdo se premakne kam.'),
    inputs: [{ k: 'u', sym: 'n_{up}', label: L('moved up', 'premaknili navzgor'), unit: 'int', src: D_ }, { k: 'n', sym: 'n', label: L('customers in both years', 'kupci v obeh letih'), unit: 'int', src: D_ }],
    out: { sym: 's_{up}', unit: 'pct' }, calc: ({ u, n }) => n ? u / n : 0, sample: { u: 1000, n: 4400 } });
  F.add({ id: 'tau', chapter: 12,
    name: L('Test effect (difference in differences)', 'Učinek testa (razlika razlik)'), plain: L('change in the test group − change in the control group', 'sprememba v testni skupini − sprememba v kontrolni skupini'),
    tex: '@= = (\\bar Y^{T}_{post} - \\bar Y^{T}_{pre}) - (\\bar Y^{C}_{post} - \\bar Y^{C}_{pre}),\\quad e^{\\hat\\tau}-1 = @e,\\quad n = @n',
    explain: L('Measured in log points per customer against matched customers of the same segment and size; the interval comes from resampling the test customers 200 times.', 'Izmerjeno v log točkah na kupca proti ujemajočim kupcem istega segmenta in velikosti; interval izhaja iz 200-kratnega ponovnega vzorčenja testnih kupcev.'),
    inputs: [{ k: 'e', sym: '\\Delta', label: L('effect', 'učinek'), unit: 'pct', src: D_ }, { k: 'n', sym: 'n_T', label: L('test customers compared', 'primerjani testni kupci'), unit: 'int', src: D_ }],
    out: { sym: '\\hat\\tau', unit: 'pct' }, calc: ({ e }) => e, sample: { e: .15, n: 130 } });
  // ---------------- annual plan (Studio)
  F.add({ id: 'planRev', chapter: 7,
    name: L('Revenue plan for next year', 'Plan prihodka za naslednje leto'), plain: L('revenue of the last 12 months × planned growth', 'prihodek zadnjih 12 mesecev × načrtovana rast'),
    tex: '@= = @R0 \cdot @g',
    explain: L('The company plan the annual plan starts from. The growth factor comes from the budget; the quotas then split this amount, plus a small buffer, between the sellers.', 'Plan podjetja, iz katerega izhaja letni načrt. Faktor rasti pride iz proračuna; kvote nato ta znesek, z majhnim varovalom, razdelijo med prodajalce.'),
    inputs: [{ k: 'R0', sym: 'R_{12}', label: L('revenue, last 12 months', 'prihodek zadnjih 12 mesecev'), unit: 'eurK', src: D_ }, { k: 'g', sym: 'g', label: L('planned growth factor', 'faktor načrtovane rasti'), unit: 'x', src: D_ }],
    out: { sym: 'R^{plan}', unit: 'eurK' }, calc: ({ R0, g }) => R0 * g, sample: { R0: 2.2e7, g: 1.05 } });
})();

