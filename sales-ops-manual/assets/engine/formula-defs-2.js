/* Sales Ops Manual · formula definitions for chapters 5–6 (customers; coverage and capacity). */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const D_ = 'data', A_ = 'assumption';

  // ---------------- chapter 5 · know your customers
  F.add({ id: 'gini', chapter: 5,
    name: L('Gini coefficient', 'Ginijev koeficient'), plain: L('how unequal revenue is between customers: 0 = all buy the same, 1 = one customer buys everything', 'kako neenak je prihodek med kupci: 0 = vsi kupijo enako, 1 = en kupec kupi vse'),
    tex: '@= = 1 - 2\\int_0^1 L(x)\\,dx = 1 - 2 \\cdot @A',
    explain: L('L(x) is the Lorenz curve: the share of revenue that the smallest x share of customers brings. The more the curve bends away from the diagonal, the more revenue depends on a handful of customers.', 'L(x) je Lorenzova krivulja: delež prihodka, ki ga prinese najmanjših x kupcev. Bolj ko se krivulja odmika od diagonale, bolj je prihodek odvisen od peščice kupcev.'),
    inputs: [{ k: 'A', sym: '\\int L', label: L('area under the Lorenz curve', 'ploščina pod Lorenzovo krivuljo'), unit: 'dec3', src: D_ }, { k: 'n', sym: 'n', label: L('active customers', 'aktivni kupci'), unit: 'int', src: D_ }],
    out: { sym: 'G', unit: 'dec' }, calc: ({ A }) => 1 - 2 * A, sample: { A: .15, n: 5000 } });
  F.byId.gini.tex = '@= = 1 - 2\\int_0^1 L(x)\\,dx = 1 - 2 \\cdot @A,\\quad n = @n';
  F.add({ id: 'abc', chapter: 5,
    name: L('ABC classes', 'Razredi ABC'), plain: L('rank customers by revenue: A = the first 80 % of revenue, B = the next 15 %, C = the last 5 %', 'kupce razvrsti po prihodku: A = prvih 80 % prihodka, B = naslednjih 15 %, C = zadnjih 5 %'),
    tex: '@= = \\frac{@k}{@n}',
    explain: L('Concentration drives coverage: A customers justify their own seller and frequent visits; C customers are usually served better and cheaper through the webshop, an app, a branch or inside sales.', 'Koncentracija določa pokritost: A kupci upravičijo lastnega prodajalca in pogoste obiske; C kupce običajno bolje in ceneje strežemo prek spletne trgovine, aplikacije, poslovalnice ali notranje prodaje.'),
    inputs: [{ k: 'k', sym: 'n_{A}', label: L('customers in the class', 'kupci v razredu'), unit: 'int', src: D_ }, { k: 'n', sym: 'n', label: L('all active customers', 'vsi aktivni kupci'), unit: 'int', src: D_ }],
    out: { sym: 's_{A}', unit: 'pct' }, calc: ({ k, n }) => n ? k / n : 0, sample: { k: 1200, n: 5000 } });
  F.add({ id: 'wallet', chapter: 5,
    name: L('Potential (wallet)', 'Potencial (denarnica)'), plain: L('customer size × typical spend per unit of size', 'velikost kupca × tipična poraba na enoto velikosti'),
    tex: '@= = \\beta_{seg} \\cdot X_i = @beta \\cdot @X',
    explain: L('What the customer spends in total on our kind of products, with us and with competitors. X is a size driver (employees, workshop bays, vehicles, installed machines); β is the spend per unit seen at mature customers of the same segment.', 'Koliko kupec skupaj porabi za naše vrste izdelkov, pri nas in pri konkurenci. X je gonilo velikosti (zaposleni, delovna mesta, vozila, nameščeni stroji); β je poraba na enoto pri zrelih kupcih istega segmenta.'),
    inputs: [{ k: 'beta', sym: '\\beta', label: L('spend per unit of size', 'poraba na enoto velikosti'), unit: 'eur', src: D_ }, { k: 'X', sym: 'X_i', label: L('size driver', 'gonilo velikosti'), unit: 'int', src: D_ }],
    out: { sym: '\\hat W_i', unit: 'eurK' }, calc: ({ beta, X }) => beta * X, sample: { beta: 2400, X: 6 } });
  F.add({ id: 'sow', chapter: 5,
    name: L('Share of wallet', 'Delež denarnice'), plain: L('our revenue ÷ potential', 'naš prihodek ÷ potencial'),
    tex: '@= = \\frac{@R}{@W}',
    explain: L('How full the glass is. A low share at a large customer is where seller time pays back best.', 'Kako poln je kozarec. Nizek delež pri velikem kupcu je tam, kjer se čas prodajalca najbolj povrne.'),
    inputs: [{ k: 'R', sym: 'R_i', label: L('our revenue (12 months)', 'naš prihodek (12 mes.)'), unit: 'eurK', src: D_ }, { k: 'W', sym: '\\hat W_i', label: L('potential', 'potencial'), unit: 'eurK', src: D_ }],
    out: { sym: 'SoW_i', unit: 'pct' }, calc: ({ R, W }) => W ? R / W : 0, sample: { R: 5000, W: 14400 } });
  F.add({ id: 'gap', chapter: 5,
    name: L('Wallet gap', 'Vrzel'), plain: L('potential − our revenue', 'potencial − naš prihodek'),
    tex: '@= = @W - @R',
    explain: L('The empty part of the glass. Rank customers for sellers by gap, not by revenue.', 'Prazni del kozarca. Kupce za prodajalce razvrsti po vrzeli, ne po prihodku.'),
    inputs: [{ k: 'W', sym: '\\hat W_i', label: L('potential', 'potencial'), unit: 'eurK', src: D_ }, { k: 'R', sym: 'R_i', label: L('our revenue (12 months)', 'naš prihodek (12 mes.)'), unit: 'eurK', src: D_ }],
    out: { sym: 'Gap_i', unit: 'eurK' }, calc: ({ W, R }) => Math.max(0, W - R), sample: { W: 14400, R: 5000 } });
  F.add({ id: 'atRisk', chapter: 5,
    name: L('At-risk flag', 'Oznaka ogroženosti'), plain: L('at risk when the silence is longer than κ × the usual gap between orders', 'ogrožen, ko je tišina daljša od κ × običajnega razmika med naročili'),
    tex: '\\text{at risk}_i = \\mathbb{1}[s_i > \\kappa\\,\\bar g_i],\\quad \\frac{@s}{@g} = @= \\;\\text{vs}\\; @kappa',
    explain: L('Customers in repeat-purchase businesses do not cancel; they just stop ordering. A customer who orders every 10 days and is silent for 35 is a far louder alarm than a 90-day customer silent for 60.', 'Kupci pri ponovnih nakupih ne odpovedo; preprosto nehajo naročati. Kupec, ki naroča vsakih 10 dni in je tiho 35 dni, je veliko glasnejši alarm kot 90-dnevni kupec, ki je tiho 60 dni.'),
    inputs: [{ k: 's', sym: 's_i', label: L('days since the last order', 'dni od zadnjega naročila'), unit: 'int', src: D_ }, { k: 'g', sym: '\\bar g_i', label: L('usual gap between orders (days)', 'običajni razmik med naročili (dni)'), unit: 'int', src: D_ }, { k: 'kappa', sym: '\\kappa', label: L('silence multiple', 'množitelj tišine'), unit: 'dec1', src: A_ }],
    out: { sym: 's/\\bar g', unit: 'dec1' }, calc: ({ s, g }) => g ? s / g : 0, sample: { s: 35, g: 10, kappa: 2.5 } });
  F.add({ id: 'pAlive', chapter: 5,
    name: L('Probability the customer is still buying', 'Verjetnost, da kupec še kupuje'), plain: L('e to the power of minus (silence ÷ usual gap)', 'e na minus (tišina ÷ običajni razmik)'),
    tex: '@= = e^{-@s/@g}',
    explain: L('If orders arrive at random at the customer’s usual rate, this is the chance of such a long silence by pure luck. Below a few percent, assume something changed and call.', 'Če naročila prihajajo naključno z običajno hitrostjo kupca, je to verjetnost tako dolge tišine po čistem naključju. Pod nekaj odstotki predpostavi, da se je nekaj spremenilo, in pokliči.'),
    inputs: [{ k: 's', sym: 's_i', label: L('days since the last order', 'dni od zadnjega naročila'), unit: 'int', src: D_ }, { k: 'g', sym: '\\bar g_i', label: L('usual gap between orders (days)', 'običajni razmik med naročili (dni)'), unit: 'int', src: D_ }],
    out: { sym: 'P(alive)', unit: 'pct' }, calc: ({ s, g }) => g ? Math.exp(-s / g) : 0, sample: { s: 35, g: 10 } });
  F.add({ id: 'usageRisk', chapter: 5, presets: ['saas'],
    name: L('Renewal risk from usage', 'Tveganje obnove iz uporabe'), plain: L('at risk when the share of seats used in the last three months is below the threshold', 'ogrožena, ko je delež uporabljenih sedežev v zadnjih treh mesecih pod pragom'),
    tex: '\\text{at risk}_i = \\mathbb{1}[\\bar u_i < \\theta_u],\\quad @u \\;\\text{vs}\\; @th',
    explain: L('Subscribers do cancel, but only at renewal. Low usage months before the renewal date is the early warning a success manager can still act on.', 'Naročniki odpovejo, a šele ob obnovi. Nizka uporaba nekaj mesecev pred datumom obnove je zgodnje opozorilo, na katerega skrbnik uspeha še lahko odreagira.'),
    inputs: [{ k: 'u', sym: '\\bar u_i', label: L('seats used, last three months', 'uporabljeni sedeži, zadnji trije meseci'), unit: 'pct', src: D_ }, { k: 'th', sym: '\\theta_u', label: L('risk threshold', 'prag tveganja'), unit: 'pct', src: A_ }],
    out: { sym: '\\bar u_i', unit: 'pct' }, calc: ({ u }) => u, sample: { u: .45, th: .6 } });
  F.add({ id: 'retention', chapter: 5,
    name: L('Retention rate', 'Stopnja zadržanja'), plain: L('customers active last year who are still active ÷ customers active last year', 'lani aktivni kupci, ki so še aktivni ÷ lani aktivni kupci'),
    tex: '@= = \\frac{@k}{@n}',
    explain: L('The share of the bucket that stays from one year to the next. It is the r in the lifetime-value formula.', 'Delež vedra, ki ostane iz leta v leto. To je r v formuli za življenjsko vrednost.'),
    inputs: [{ k: 'k', sym: 'N_{kept}', label: L('still active', 'še aktivni'), unit: 'int', src: D_ }, { k: 'n', sym: 'N_0', label: L('active last year', 'lani aktivni'), unit: 'int', src: D_ }],
    out: { sym: 'r', unit: 'pct' }, calc: ({ k, n }) => n ? k / n : 0, sample: { k: 4400, n: 5000 } });
  F.add({ id: 'clv', chapter: 5,
    name: L('Customer lifetime value (T years)', 'Življenjska vrednost kupca (T let)'), plain: L('the yearly margin, kept with probability r each year and discounted, added up over T years', 'letna marža, ki ostane z verjetnostjo r vsako leto in je diskontirana, seštevek čez T let'),
    tex: '@= = \\sum_{t=1}^{@T} \\frac{@GM \\cdot @r^{\\,t-1}}{(1+@delta)^{t}}',
    explain: L('What a customer is worth over the relationship, not just this year. Use it to decide how much a new customer may cost to win and how much to spend keeping one.', 'Koliko je kupec vreden skozi celotno sodelovanje, ne le letos. Z njo odločiš, koliko sme stati pridobitev novega kupca in koliko vložiti v zadržanje.'),
    inputs: [{ k: 'GM', sym: 'GM', label: L('gross margin per year', 'bruto marža na leto'), unit: 'eur', src: D_ }, { k: 'r', sym: 'r', label: L('retention rate', 'stopnja zadržanja'), unit: 'pct', src: D_ }, { k: 'delta', sym: '\\delta', label: L('discount rate', 'diskontna stopnja'), unit: 'pct', src: A_ }, { k: 'T', sym: 'T', label: L('years counted', 'število let'), unit: 'int', src: A_ }],
    out: { sym: 'CLV', unit: 'eur' }, calc: ({ GM, r, delta, T }) => { let s = 0; for (let t = 1; t <= T; t++) s += GM * Math.pow(r, t - 1) / Math.pow(1 + delta, t); return s; }, sample: { GM: 1200, r: .85, delta: .08, T: 10 } });
  F.add({ id: 'clvInf', chapter: 5,
    name: L('Customer lifetime value (no end)', 'Življenjska vrednost kupca (brez konca)'), plain: L('yearly margin ÷ (1 + interest rate − retention)', 'letna marža ÷ (1 + obrestna mera − zadržanje)'),
    tex: '@= = \\frac{@GM}{1 + @delta - @r}',
    explain: L('The same sum when T runs to infinity. A small shift in retention is worth a lot: from 85 % to 90 % adds roughly a quarter.', 'Ista vsota, ko gre T v neskončnost. Majhen premik zadržanja je vreden veliko: z 85 % na 90 % doda približno četrtino.'),
    inputs: [{ k: 'GM', sym: 'GM', label: L('gross margin per year', 'bruto marža na leto'), unit: 'eur', src: D_ }, { k: 'delta', sym: '\\delta', label: L('discount rate', 'diskontna stopnja'), unit: 'pct', src: A_ }, { k: 'r', sym: 'r', label: L('retention rate', 'stopnja zadržanja'), unit: 'pct', src: D_ }],
    out: { sym: 'CLV_{\\infty}', unit: 'eur' }, calc: ({ GM, delta, r }) => GM / (1 + delta - r), sample: { GM: 1200, delta: .08, r: .85 } });
  F.add({ id: 'rfm', chapter: 5, presets: ['distribution', 'projects'],
    name: L('RFM score', 'Ocena RFM'), plain: L('recency, frequency and money, each as a quintile from 1 to 5 (5 = best)', 'nedavnost, pogostost in denar, vsak kot kvintil od 1 do 5 (5 = najboljše)'),
    tex: '@= = (@R, @F, @M)',
    explain: L('Champions score high on all three; slipping customers have high frequency and money but low recency; new ones high recency and low frequency. Each group needs a different action.', 'Prvaki imajo visoko vse tri; drseči kupci imajo visoko pogostost in denar, a nizko nedavnost; novi visoko nedavnost in nizko pogostost. Vsaka skupina potrebuje drugačno ukrepanje.'),
    inputs: [{ k: 'R', sym: 'R', label: L('recency quintile', 'kvintil nedavnosti'), unit: 'int', src: D_ }, { k: 'F', sym: 'F', label: L('frequency quintile', 'kvintil pogostosti'), unit: 'int', src: D_ }, { k: 'M', sym: 'M', label: L('money quintile', 'kvintil denarja'), unit: 'int', src: D_ }],
    out: { sym: 'RFM', unit: 'int' }, calc: ({ R, F: F_, M }) => R * 100 + F_ * 10 + M, sample: { R: 5, F: 5, M: 5 } });

  // ---------------- chapter 6 · coverage and capacity
  F.add({ id: 'nreps', chapter: 6,
    name: L('Sellers needed', 'Potrebni prodajalci'), plain: L('hours of customer work needed ÷ customer hours one seller gives', 'potrebne ure dela pri kupcih ÷ ure pri kupcih, ki jih da en prodajalec'),
    tex: '@= = \\left\\lceil \\frac{@Hr}{@h \\cdot @u} \\right\\rceil',
    explain: L('Workload divided by what one seller can actually spend with customers. Rounded up, because half a seller does not exist.', 'Obremenitev, deljena s tem, kar en prodajalec res lahko preživi pri kupcih. Zaokroženo navzgor, ker pol prodajalca ne obstaja.'),
    inputs: [{ k: 'Hr', sym: 'H^{req}', label: L('hours needed with customers', 'potrebne ure pri kupcih'), unit: 'h', src: A_ }, { k: 'h', sym: 'h', label: L('working hours per year', 'delovne ure na leto'), unit: 'int', src: A_ }, { k: 'u', sym: 'u', label: L('share of hours with customers', 'delež ur pri kupcih'), unit: 'pct', src: A_ }],
    out: { sym: 'n_{reps}', unit: 'int' }, calc: ({ Hr, h, u }) => Math.ceil(Hr / (h * u) - 1e-9), sample: { Hr: 18000, h: 1700, u: .45 } });
  F.add({ id: 'ramp', chapter: 6,
    name: L('Ramp-up curve', 'Krivulja uvajanja'), plain: L('a new seller’s productivity as a share of an experienced one, t months after hiring', 'produktivnost novega prodajalca kot delež izkušenega, t mesecev po zaposlitvi'),
    tex: '@= = 1 - e^{-@t/@tau}',
    explain: L('New sellers need time to learn customers, products and tools. The time constant τ says how fast: after τ months a new seller is at about 63 %.', 'Novi prodajalci potrebujejo čas, da spoznajo kupce, izdelke in orodja. Časovna konstanta τ pove, kako hitro: po τ mesecih je nov prodajalec pri približno 63 %.'),
    inputs: [{ k: 't', sym: 't', label: L('months since hire', 'meseci od zaposlitve'), unit: 'dec1', src: D_ }, { k: 'tau', sym: '\\tau_r', label: L('ramp time constant (months)', 'časovna konstanta uvajanja (mes.)'), unit: 'dec1', src: A_ }],
    out: { sym: '\\rho(t)', unit: 'pct' }, calc: ({ t, tau }) => t <= 0 ? 0 : 1 - Math.exp(-t / tau), sample: { t: 6, tau: 5.5 } });
  F.add({ id: 'neff', chapter: 6,
    name: L('Effective headcount', 'Dejanska zasedenost'), plain: L('every seller counted by their ramp-up: experienced = 1, new = less', 'vsak prodajalec, štet po svojem uvajanju: izkušen = 1, nov = manj'),
    tex: '@= = \\sum_r \\rho(t_r) = @n - @lost',
    explain: L('A team can look full on the org chart and still be short: new sellers deliver only part of a full seller until they ramp up.', 'Ekipa je lahko v organigramu polna, pa ji vseeno manjka: novi prodajalci dajo le del polnega prodajalca, dokler se ne uvedejo.'),
    inputs: [{ k: 'n', sym: 'n', label: L('sellers on the payroll', 'prodajalci na plačilni listi'), unit: 'int', src: D_ }, { k: 'lost', sym: '\\sum (1-\\rho)', label: L('capacity still ramping', 'zmogljivost, ki se še uvaja'), unit: 'dec1', src: A_ }],
    out: { sym: 'n_{eff}', unit: 'dec1' }, calc: ({ n, lost }) => n - lost, sample: { n: 24, lost: 2.3 } });
  F.add({ id: 'rampLoss', chapter: 6,
    name: L('Months lost while ramping', 'Meseci, izgubljeni med uvajanjem'), plain: L('the area above the ramp curve in a new seller’s first year', 'površina nad krivuljo uvajanja v prvem letu novega prodajalca'),
    tex: '@= = \\int_0^{@T} (1-\\rho(t))\\,dt = @T - @tau\\,(1-e^{-@T/@tau})',
    explain: L('How many full months of productivity a new hire costs in the first year. The hiring date is a revenue decision: hire before the season, not into it.', 'Koliko polnih mesecev produktivnosti stane nov prodajalec v prvem letu. Datum zaposlitve je odločitev o prihodku: zaposluj pred sezono, ne vanjo.'),
    inputs: [{ k: 'T', sym: 'T', label: L('months counted', 'šteti meseci'), unit: 'int', src: A_ }, { k: 'tau', sym: '\\tau_r', label: L('ramp time constant (months)', 'časovna konstanta uvajanja (mes.)'), unit: 'dec1', src: A_ }],
    out: { sym: 'L', unit: 'months' }, calc: ({ T, tau }) => T - tau * (1 - Math.exp(-T / tau)), sample: { T: 12, tau: 5.5 } });
  F.add({ id: 'cVisit', chapter: 6,
    name: L('Full cost of a visit', 'Polni strošek obiska'), plain: L('seller’s hourly cost × (time with the customer + travel) + travel cost', 'urni strošek prodajalca × (čas pri kupcu + vožnja) + strošek poti'),
    tex: '@= = \\frac{@rc}{@h \\cdot @u}\\,(@tau + @theta) + @ct',
    explain: L('A seller’s yearly cost spread over the hours they can spend with customers, times the hours one visit takes, plus fuel and tolls.', 'Letni strošek prodajalca, razdeljen na ure, ki jih lahko preživi pri kupcih, krat ure enega obiska, plus gorivo in cestnine.'),
    inputs: [{ k: 'rc', sym: 'c^{rep}', label: L('yearly cost per seller', 'letni strošek prodajalca'), unit: 'eur', src: A_ }, { k: 'h', sym: 'h', label: L('working hours per year', 'delovne ure na leto'), unit: 'int', src: A_ }, { k: 'u', sym: 'u', label: L('share of hours with customers', 'delež ur pri kupcih'), unit: 'pct', src: A_ }, { k: 'tau', sym: '\\tau', label: L('time with the customer (h)', 'čas pri kupcu (h)'), unit: 'dec', src: A_ }, { k: 'theta', sym: '\\theta_i', label: L('travel (h)', 'vožnja (h)'), unit: 'dec', src: D_ }, { k: 'ct', sym: 'c^{travel}', label: L('travel cost per visit', 'strošek poti na obisk'), unit: 'eur', src: A_ }],
    out: { sym: 'c', unit: 'eur' }, calc: ({ rc, h, u, tau, theta, ct }) => rc / (h * u) * (tau + theta) + ct, sample: { rc: 62000, h: 1700, u: .45, tau: .75, theta: .4, ct: 22 } });
  F.add({ id: 'response', chapter: 6,
    name: L('Response to visits', 'Odziv na obiske'), plain: L('revenue grows with visits, but each extra visit adds less', 'prihodek raste z obiski, a vsak naslednji obisk doda manj'),
    tex: '@= = R_0 + a\\,(1-e^{-@b\\,@v})',
    explain: L('a is the part of the wallet that visits can reach, b how quickly the customer responds. Estimated from natural experiments: customers whose visits changed because a seller left, a new one was ramping up, or sellers simply visited more or less.', 'a je del denarnice, ki ga obiski lahko dosežejo, b pa, kako hitro se kupec odzove. Ocenjeno iz naravnih poskusov: kupci, ki so dobivali drugačno število obiskov, ker je prodajalec odšel, se je nov uvajal ali so prodajalci preprosto obiskovali več ali manj.'),
    inputs: [{ k: 'b', sym: 'b', label: L('responsiveness', 'odzivnost'), unit: 'dec3', src: D_ }, { k: 'v', sym: 'v', label: L('visits per year', 'obiski na leto'), unit: 'dec1', src: D_ }],
    out: { sym: '(R-R_0)/a', unit: 'pct' }, calc: ({ b, v }) => 1 - Math.exp(-b * v), sample: { b: .2, v: 8 } });
  F.add({ id: 'vStar', chapter: 6,
    name: L('Optimal visits per year', 'Optimalno število obiskov na leto'), plain: L('visit while one more visit brings more margin than it costs', 'obiskuj, dokler en obisk več prinese več marže, kot stane'),
    tex: '@= = \\frac{1}{@b}\\ln\\frac{@a\\, @b\\, @m}{@c}',
    explain: L('Setting the derivative of margin minus visit cost to zero gives this. If a·b·m < c, even the first visit does not pay: serve the customer digitally or by phone.', 'Ko odvod marže minus strošek obiskov postavimo na nič, dobimo to. Če je a·b·m < c, se ne izplača niti prvi obisk: kupca strezi digitalno ali po telefonu.'),
    inputs: [{ k: 'a', sym: 'a_i', label: L('reachable revenue', 'dosegljiv prihodek'), unit: 'eurK', src: D_ }, { k: 'b', sym: 'b', label: L('responsiveness', 'odzivnost'), unit: 'dec3', src: D_ }, { k: 'm', sym: 'm', label: L('margin rate', 'stopnja marže'), unit: 'pct', src: D_ }, { k: 'c', sym: 'c', label: L('full cost of a visit', 'polni strošek obiska'), unit: 'eur', src: A_ }],
    out: { sym: 'v^*', unit: 'dec1' }, calc: ({ a, b, m, c }) => { const x = a * b * m / c; return x <= 1 ? 0 : Math.log(x) / b; }, sample: { a: 10000, b: .2, m: .45, c: 110 } });
  F.add({ id: 'contribV', chapter: 6,
    name: L('Contribution at a visit level', 'Prispevek pri številu obiskov'), plain: L('margin the customer brings − cost of the visits', 'marža, ki jo prinese kupec − strošek obiskov'),
    tex: '@= = @m \\cdot R(@v) - @c \\cdot @v',
    explain: L('The curve that rises, flattens and then falls: the top is the optimal number of visits.', 'Krivulja, ki raste, se zravna in nato pade: vrh je optimalno število obiskov.'),
    inputs: [{ k: 'm', sym: 'm', label: L('margin rate', 'stopnja marže'), unit: 'pct', src: D_ }, { k: 'R', sym: 'R(v)', label: L('revenue at that visit level', 'prihodek pri tem številu obiskov'), unit: 'eurK', src: D_ }, { k: 'c', sym: 'c', label: L('full cost of a visit', 'polni strošek obiska'), unit: 'eur', src: A_ }, { k: 'v', sym: 'v', label: L('visits per year', 'obiski na leto'), unit: 'dec1', src: D_ }],
    out: { sym: '\\Pi(v)', unit: 'eur' }, calc: ({ m, R, c, v }) => m * R - c * v, sample: { m: .45, R: 20000, c: 110, v: 12 } });
  F.byId.contribV.tex = '@= = @m \\cdot @R - @c \\cdot @v';
  F.add({ id: 'omegaR', chapter: 6,
    name: L('Territory potential', 'Potencial teritorija'), plain: L('sum of the customers’ potential in the territory', 'vsota potencialov kupcev v teritoriju'),
    tex: '@= = \\sum_{i \\in T_r} \\hat W_i = @W',
    explain: L('Balance territories on opportunity, not on revenue: revenue already reflects who had the better territory.', 'Teritorije uravnoteži po priložnosti, ne po prihodku: prihodek že odraža, kdo je imel boljši teritorij.'),
    inputs: [{ k: 'W', sym: '\\sum \\hat W', label: L('potential in the territory', 'potencial v teritoriju'), unit: 'eurK', src: D_ }],
    out: { sym: '\\Omega_r', unit: 'eurK' }, calc: ({ W }) => W, sample: { W: 4e6 } });
  F.add({ id: 'hR', chapter: 6,
    name: L('Territory workload', 'Obremenitev teritorija'), plain: L('optimal visits × (visit time + travel), added over the territory', 'optimalni obiski × (čas obiska + vožnja), sešteto čez teritorij'),
    tex: '@= = \\sum_{i \\in T_r} v^*_i(\\tau + \\theta_i) = @H',
    explain: L('The hours the territory needs if every customer gets the right number of visits. Travel depends on where the seller lives.', 'Ure, ki jih teritorij potrebuje, če vsak kupec dobi pravo število obiskov. Vožnja je odvisna od tega, kje živi prodajalec.'),
    inputs: [{ k: 'H', sym: '\\sum v^*(\\tau+\\theta)', label: L('workload in the territory', 'obremenitev teritorija'), unit: 'h', src: A_ }],
    out: { sym: 'H_r', unit: 'h' }, calc: ({ H }) => H, sample: { H: 700 } });
  F.add({ id: 'cvOmega', chapter: 6,
    name: L('Balance of potential (CV)', 'Uravnoteženost potenciala (CV)'), plain: L('spread of territory potential ÷ average territory', 'razpršenost potenciala teritorijev ÷ povprečni teritorij'),
    tex: '@= = \\frac{\\sigma(\\Omega_r)}{\\bar\\Omega} = \\frac{@sd}{@mu}',
    explain: L('Rule of thumb: below about 0.15. Above that, some sellers have far more opportunity than others, and targets become unfair.', 'Pravilo palca: pod približno 0,15. Nad tem imajo nekateri prodajalci veliko več priložnosti kot drugi in cilji postanejo nepošteni.'),
    inputs: [{ k: 'sd', sym: '\\sigma(\\Omega_r)', label: L('standard deviation of potential', 'standardni odklon potenciala'), unit: 'eurK', src: D_ }, { k: 'mu', sym: '\\bar\\Omega', label: L('average potential per territory', 'povprečni potencial teritorija'), unit: 'eurK', src: D_ }],
    out: { sym: 'CV_{\\Omega}', unit: 'pct' }, calc: ({ sd, mu }) => mu ? sd / mu : 0, sample: { sd: 6e5, mu: 4e6 } });
  F.add({ id: 'cvH', chapter: 6,
    name: L('Balance of workload (CV)', 'Uravnoteženost obremenitve (CV)'), plain: L('spread of territory workload ÷ average territory', 'razpršenost obremenitve teritorijev ÷ povprečni teritorij'),
    tex: '@= = \\frac{\\sigma(H_r)}{\\bar H} = \\frac{@sd}{@mu}',
    explain: L('Even potential is not enough: one territory can need twice the driving. Aim for below about 0.15 on both.', 'Enak potencial ni dovolj: en teritorij lahko potrebuje dvakrat več vožnje. Cilj je pod približno 0,15 pri obeh.'),
    inputs: [{ k: 'sd', sym: '\\sigma(H_r)', label: L('standard deviation of workload', 'standardni odklon obremenitve'), unit: 'h', src: A_ }, { k: 'mu', sym: '\\bar H', label: L('average workload per territory', 'povprečna obremenitev teritorija'), unit: 'h', src: A_ }],
    out: { sym: 'CV_{H}', unit: 'pct' }, calc: ({ sd, mu }) => mu ? sd / mu : 0, sample: { sd: 90, mu: 700 } });
  F.add({ id: 'disrupt', chapter: 6,
    name: L('Disruption', 'Motnja'), plain: L('customers who get a new seller ÷ all customers', 'kupci, ki dobijo novega prodajalca ÷ vsi kupci'),
    tex: '@= = \\frac{@k}{@n}',
    explain: L('Relationships are an asset. Keep at least about 80 % of customers with their seller when you redraw the map.', 'Odnosi so premoženje. Ko rišeš nov zemljevid, naj vsaj približno 80 % kupcev obdrži svojega prodajalca.'),
    inputs: [{ k: 'k', sym: 'N_{moved}', label: L('customers moved', 'premaknjeni kupci'), unit: 'int', src: D_ }, { k: 'n', sym: 'N', label: L('customers in territories', 'kupci v teritorijih'), unit: 'int', src: D_ }],
    out: { sym: 'D', unit: 'pct' }, calc: ({ k, n }) => n ? k / n : 0, sample: { k: 600, n: 4000 } });
})();
