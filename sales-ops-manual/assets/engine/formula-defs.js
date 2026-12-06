/* Sales Ops Manual · formula definitions (register F). One entry per formula; texts in both languages.
   Phase 1: chapter 1 and the revenue identity components used on the cover and in chapter 1. Later chapters add theirs here. */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const D_ = 'data', A_ = 'assumption';

  // ---------------- chapter 1 · what Sales Ops optimises
  F.add({ id: 'obj', chapter: 1,
    name: L('Objective: value of the sales machine', 'Cilj: vrednost prodajnega stroja'),
    plain: L('sales profit = gross margin − cost of selling, for as long as the machine runs, with limited seller time', 'dobiček prodaje = bruto marža − strošek prodaje, dokler stroj teče, ob omejenem času prodajalcev'),
    tex: '@= = \\sum_{t=1}^{@T} \\frac{@GM - @C}{(1+@delta)^{t}}',
    explain: L('Not the most revenue at any price, but the most margin left after paying for sellers, travel and channels, counted over several years. Money next year is worth a little less than money today, which is what the discount rate δ does.', 'Ne čim več prihodka za vsako ceno, ampak čim več marže po plačilu prodajalcev, poti in kanalov, sešteto čez več let. Denar drugo leto je vreden malo manj kot danes; to naredi diskontna stopnja δ.'),
    inputs: [
      { k: 'GM', sym: 'GM', label: L('gross margin per year', 'bruto marža na leto'), unit: 'eurK', src: D_ },
      { k: 'C', sym: 'C^{sell}', label: L('cost of selling per year', 'strošek prodaje na leto'), unit: 'eurK', src: A_ },
      { k: 'delta', sym: '\\delta', label: L('discount rate', 'diskontna stopnja'), unit: 'pct', src: A_ },
      { k: 'T', sym: 'T', label: L('years counted', 'število let'), unit: 'int', src: A_ }
    ],
    out: { sym: 'V', unit: 'eurK' },
    calc: ({ GM, C, delta, T }) => { let s = 0; for (let t = 1; t <= T; t++) s += (GM - C) / Math.pow(1 + delta, t); return s; },
    sample: { GM: 11e6, C: 4.9e6, delta: .08, T: 5 } });

  F.add({ id: 'csell', chapter: 1,
    name: L('Cost of selling', 'Strošek prodaje'),
    plain: L('sellers’ pay + travel + the cost of handling orders in each channel', 'plače prodajalcev + poti + strošek obdelave naročil v vsakem kanalu'),
    tex: '@= = @pay + @trav + @chan',
    explain: L('Everything the company spends to sell: the people (salaries and cars), their travel, and the cost of taking each order through each channel. Pay is the biggest part, so seller time is the scarce resource.', 'Vse, kar podjetje porabi za prodajo: ljudje (plače in avtomobili), njihove poti in strošek sprejema naročila v vsakem kanalu. Plače so največji del, zato je čas prodajalcev omejen vir.'),
    inputs: [
      { k: 'pay', sym: 'C^{pay}', label: L('sales payroll (FTE × cost per FTE)', 'plače prodaje (FTE × strošek na FTE)'), unit: 'eurK', src: A_ },
      { k: 'trav', sym: 'C^{travel}', label: L('travel (visits × cost per visit)', 'poti (obiski × strošek na obisk)'), unit: 'eurK', src: A_ },
      { k: 'chan', sym: 'C^{chan}', label: L('order handling (orders × cost per order by channel)', 'obdelava naročil (naročila × strošek naročila po kanalu)'), unit: 'eurK', src: A_ }
    ],
    out: { sym: 'C^{sell}', unit: 'eurK' },
    calc: ({ pay, trav, chan }) => pay + trav + chan, sample: { pay: 4e6, trav: 5e5, chan: 3e5 } });

  F.add({ id: 'payroll', chapter: 1,
    name: L('Sales payroll', 'Plače prodaje'), plain: L('sellers (full-time equivalents) × yearly cost per seller', 'prodajalci (polni delovni časi) × letni strošek prodajalca'),
    tex: '@= = @n \\cdot @c',
    explain: L('Salaries, social costs and cars of everyone in sales, counted in full-time equivalents for the months they were employed.', 'Plače, prispevki in avtomobili vseh v prodaji, šteto v polnih delovnih časih za mesece zaposlitve.'),
    inputs: [{ k: 'n', sym: 'n^{FTE}', label: L('sales people (FTE)', 'ljudje v prodaji (FTE)'), unit: 'dec1', src: D_ }, { k: 'c', sym: 'c^{rep}', label: L('yearly cost per seller', 'letni strošek prodajalca'), unit: 'eur', src: A_ }],
    out: { sym: 'C^{pay}', unit: 'eurK' }, calc: ({ n, c }) => n * c, sample: { n: 66, c: 62000 } });
  F.add({ id: 'travelCost', chapter: 1,
    name: L('Travel cost', 'Stroški poti'), plain: L('visits × travel cost per visit', 'obiski × strošek poti na obisk'),
    tex: '@= = @V \\cdot @c',
    explain: L('Fuel, tolls and time on the road that is not already in pay. Remote meetings cost nothing here.', 'Gorivo, cestnine in čas na cesti, ki ni že v plači. Sestanki na daljavo tu ne stanejo nič.'),
    inputs: [{ k: 'V', sym: '\\sum v_i', label: L('visits in the period', 'obiski v obdobju'), unit: 'int', src: D_ }, { k: 'c', sym: 'c^{travel}', label: L('travel cost per visit', 'strošek poti na obisk'), unit: 'eur', src: A_ }],
    out: { sym: 'C^{travel}', unit: 'eurK' }, calc: ({ V, c }) => V * c, sample: { V: 24000, c: 22 } });
  F.add({ id: 'chanCost', chapter: 1,
    name: L('Order handling cost', 'Strošek obdelave naročil'), plain: L('orders × average handling cost per order (each channel has its own cost)', 'naročila × povprečni strošek obdelave naročila (vsak kanal ima svoj strošek)'),
    tex: '@= = \\sum_c n_c \\, c_c = @O \\cdot @c',
    explain: L('Taking an order costs more through some channels than others: a phone order needs a person, a webshop order almost nobody. The average here weights each channel by its orders.', 'Sprejem naročila je v nekaterih kanalih dražji kot v drugih: telefonsko naročilo potrebuje človeka, spletno skoraj nikogar. Povprečje tehta vsak kanal z njegovimi naročili.'),
    inputs: [{ k: 'O', sym: '\\sum_c n_c', label: L('orders in the period', 'naročila v obdobju'), unit: 'int', src: D_ }, { k: 'c', sym: '\\bar c', label: L('average cost per order', 'povprečni strošek naročila'), unit: 'eur', src: A_ }],
    out: { sym: 'C^{chan}', unit: 'eurK' }, calc: ({ O, c }) => O * c, sample: { O: 36000, c: 8 } });

  F.add({ id: 'profitSell', chapter: 1,
    name: L('Sales profit', 'Dobiček prodaje'),
    plain: L('gross margin − cost of selling', 'bruto marža − strošek prodaje'),
    tex: '@= = @GM - @C',
    explain: L('What is left of the margin after the sales machine is paid for. This is the number Sales Ops tries to grow, not revenue on its own.', 'Kar ostane od marže, ko je prodajni stroj plačan. To številko Sales Ops poskuša povečati, ne samega prihodka.'),
    inputs: [{ k: 'GM', sym: 'GM', label: L('gross margin', 'bruto marža'), unit: 'eurK', src: D_ }, { k: 'C', sym: 'C^{sell}', label: L('cost of selling', 'strošek prodaje'), unit: 'eurK', src: A_ }],
    out: { sym: '\\Pi', unit: 'eurK' }, calc: ({ GM, C }) => GM - C, sample: { GM: 11e6, C: 4.9e6 } });

  F.add({ id: 'gm', chapter: 1,
    name: L('Gross margin', 'Bruto marža'),
    plain: L('revenue − cost of goods', 'prihodek − nabavna vrednost'),
    tex: '@= = @R - @COGS',
    explain: L('Revenue minus what the sold goods or services cost us. Gross margin pays for the sales machine and everything else.', 'Prihodek minus to, kar so nas stali prodani izdelki ali storitve. Iz bruto marže se plača prodajni stroj in vse ostalo.'),
    inputs: [{ k: 'R', sym: 'R', label: L('revenue', 'prihodek'), unit: 'eurK', src: D_ }, { k: 'COGS', sym: 'COGS', label: L('cost of goods sold', 'nabavna vrednost prodanega'), unit: 'eurK', src: D_ }],
    out: { sym: 'GM', unit: 'eurK' }, calc: ({ R, COGS }) => R - COGS, sample: { R: 24e6, COGS: 13e6 } });

  F.add({ id: 'hReq', chapter: 1,
    name: L('Hours needed with customers', 'Potrebne ure pri kupcih'),
    plain: L('visits × (time with the customer + travel)', 'obiski × (čas pri kupcu + vožnja)'),
    tex: '@= = \\sum_i v_i(\\tau_i + \\theta_i) \\approx @V \\cdot (@tau + @theta)',
    explain: L('How many seller hours the current visit pattern uses. Travel time θ comes from the distance between each customer and the seller’s base on the map.', 'Koliko ur prodajalcev porabi sedanji vzorec obiskov. Čas vožnje θ izhaja iz razdalje med kupcem in izhodiščem prodajalca na zemljevidu.'),
    inputs: [{ k: 'V', sym: '\\sum v_i', label: L('visits and meetings in the period', 'obiski in sestanki v obdobju'), unit: 'int', src: D_ }, { k: 'tau', sym: '\\tau', label: L('time with the customer per visit (h)', 'čas pri kupcu na obisk (h)'), unit: 'dec', src: A_ }, { k: 'theta', sym: '\\bar\\theta', label: L('average travel per visit (h)', 'povprečna vožnja na obisk (h)'), unit: 'dec', src: D_ }],
    out: { sym: 'H^{req}', unit: 'h' }, calc: ({ V, tau, theta }) => V * (tau + theta), sample: { V: 25000, tau: .75, theta: .4 } });

  F.add({ id: 'hAvail', chapter: 1,
    name: L('Selling hours available', 'Razpoložljive prodajne ure'),
    plain: L('sellers × hours per year × share of hours with customers', 'prodajalci × ure na leto × delež ur pri kupcih'),
    tex: '@= = @n \\cdot @h \\cdot @u',
    explain: L('The capacity limit in the objective. Every hour a seller spends driving or on admin is an hour that is not available for customers.', 'Omejitev zmogljivosti v ciljni funkciji. Vsaka ura vožnje ali administracije je ura, ki je ni za kupce.'),
    inputs: [{ k: 'n', sym: 'n', label: L('customer-facing sellers (FTE)', 'prodajalci pri kupcih (FTE)'), unit: 'dec1', src: D_ }, { k: 'h', sym: 'h', label: L('working hours per year', 'delovne ure na leto'), unit: 'int', src: A_ }, { k: 'u', sym: 'u', label: L('share of hours with customers', 'delež ur pri kupcih'), unit: 'pct', src: A_ }],
    out: { sym: 'H^{avail}', unit: 'h' }, calc: ({ n, h, u }) => n * h * u, sample: { n: 50, h: 1700, u: .45 } });

  F.add({ id: 'util', chapter: 1,
    name: L('Capacity used', 'Izkoriščenost zmogljivosti'),
    plain: L('hours needed ÷ hours available', 'potrebne ure ÷ razpoložljive ure'),
    tex: '@= = \\frac{@Hr}{@Ha}',
    explain: L('Above 100 % the plan asks for more customer time than the team has. Well below 100 % there is room for more visits, or for fewer people.', 'Nad 100 % načrt zahteva več časa pri kupcih, kot ga ekipa ima. Precej pod 100 % je prostor za več obiskov ali za manj ljudi.'),
    inputs: [{ k: 'Hr', sym: 'H^{req}', label: L('hours needed', 'potrebne ure'), unit: 'h', src: A_ }, { k: 'Ha', sym: 'H^{avail}', label: L('hours available', 'razpoložljive ure'), unit: 'h', src: A_ }],
    out: { sym: 'U', unit: 'pct' }, calc: ({ Hr, Ha }) => Hr / Ha, sample: { Hr: 27000, Ha: 43000 } });

  F.add({ id: 'growth', chapter: 1,
    name: L('Change against comparison', 'Sprememba glede na primerjavo'),
    plain: L('this period ÷ comparison period − 1', 'to obdobje ÷ primerjalno obdobje − 1'),
    tex: '@= = \\frac{@x1}{@x0} - 1',
    explain: L('The relative change between two periods. Positive means growth.', 'Relativna sprememba med obdobjema. Pozitivno pomeni rast.'),
    inputs: [{ k: 'x1', sym: 'x_1', label: L('this period', 'to obdobje'), unit: 'num', src: D_ }, { k: 'x0', sym: 'x_0', label: L('comparison period', 'primerjalno obdobje'), unit: 'num', src: D_ }],
    out: { sym: '\\Delta', unit: 'pct' }, calc: ({ x1, x0 }) => x1 / x0 - 1, sample: { x1: 110, x0: 100 } });

  F.add({ id: 'attain', chapter: 7,
    name: L('Attainment of plan', 'Doseganje plana'),
    plain: L('actual ÷ plan', 'dejansko ÷ plan'),
    tex: '@= = \\frac{@R}{@Q}',
    explain: L('How much of the plan (budget or quota) was reached. 100 % means exactly on plan.', 'Koliko plana (proračuna ali kvote) je doseženo. 100 % pomeni točno po planu.'),
    inputs: [{ k: 'R', sym: 'R', label: L('actual revenue', 'dejanski prihodek'), unit: 'eurK', src: D_ }, { k: 'Q', sym: 'Q', label: L('plan', 'plan'), unit: 'eurK', src: D_ }],
    out: { sym: 'A', unit: 'pct' }, calc: ({ R, Q }) => R / Q, sample: { R: 98, Q: 100 } });

  // ---------------- chapter 4 · revenue identity and its factors (used from chapter 1 on)
  F.add({ id: 'revId', chapter: 4, presets: ['distribution'],
    name: L('Revenue identity', 'Identiteta prihodka'),
    plain: L('customers × orders per customer × lines per order × value per line', 'kupci × naročila na kupca × postavke na naročilo × vrednost postavke'),
    tex: '@= = @N \\cdot @f \\cdot @L \\cdot @v',
    explain: L('Revenue is four numbers multiplied. Because they multiply, their growth rates add up in logs, so growth splits exactly into four parts.', 'Prihodek je produkt štirih števil. Ker se množijo, se njihove rasti v logaritmih seštejejo, zato se rast natančno razdeli na štiri dele.'),
    inputs: [{ k: 'N', sym: 'N', label: L('active customers', 'aktivni kupci'), unit: 'int', src: D_ }, { k: 'f', sym: 'f', label: L('orders per customer', 'naročila na kupca'), unit: 'dec', src: D_ }, { k: 'L', sym: '\\bar L', label: L('lines per order', 'postavke na naročilo'), unit: 'dec', src: D_ }, { k: 'v', sym: '\\bar v', label: L('value per line', 'vrednost postavke'), unit: 'eur', src: D_ }],
    out: { sym: 'R', unit: 'eurK' }, calc: ({ N, f, L, v }) => N * f * L * v, sample: { N: 4800, f: 7.5, L: 3, v: 220 } });
  F.add({ id: 'activeN', chapter: 4,
    name: L('Active customers', 'Aktivni kupci'),
    plain: L('customers with at least one order (or an active subscription) in the period', 'kupci z vsaj enim naročilom (ali aktivno naročnino) v obdobju'),
    tex: '@= = \\sum_i \\mathbb{1}[R_i > 0] = @n',
    explain: L('The water level in the customer bucket: everyone who bought in the period.', 'Gladina v vedru kupcev: vsi, ki so v obdobju kupili.'),
    inputs: [{ k: 'n', sym: 'n', label: L('customers counted', 'prešteti kupci'), unit: 'int', src: D_ }],
    out: { sym: 'N', unit: 'int' }, calc: ({ n }) => n, sample: { n: 4800 } });
  F.add({ id: 'freq', chapter: 4, presets: ['distribution'],
    name: L('Order frequency', 'Pogostost naročil'),
    plain: L('orders ÷ active customers', 'naročila ÷ aktivni kupci'),
    tex: '@= = \\frac{@O}{@N}',
    explain: L('How often an average active customer orders in the period. A drop with stable customer numbers usually means part of the purchases moved elsewhere.', 'Kako pogosto povprečen aktiven kupec naroča v obdobju. Padec ob stabilnem številu kupcev običajno pomeni, da je del nakupov odšel drugam.'),
    inputs: [{ k: 'O', sym: 'O', label: L('orders', 'naročila'), unit: 'int', src: D_ }, { k: 'N', sym: 'N', label: L('active customers', 'aktivni kupci'), unit: 'int', src: D_ }],
    out: { sym: 'f', unit: 'dec' }, calc: ({ O, N }) => O / N, sample: { O: 36000, N: 4800 } });
  F.add({ id: 'lpo', chapter: 4, presets: ['distribution'],
    name: L('Lines per order', 'Postavke na naročilo'),
    plain: L('order lines ÷ orders', 'postavke ÷ naročila'),
    tex: '@= = \\frac{@Ln}{@O}',
    explain: L('How many different items an order holds. Cross-selling shows up here.', 'Koliko različnih artiklov ima naročilo. Navzkrižna prodaja se pokaže tu.'),
    inputs: [{ k: 'Ln', sym: 'L', label: L('order lines', 'postavke'), unit: 'int', src: D_ }, { k: 'O', sym: 'O', label: L('orders', 'naročila'), unit: 'int', src: D_ }],
    out: { sym: '\\bar L', unit: 'dec' }, calc: ({ Ln, O }) => Ln / O, sample: { Ln: 108000, O: 36000 } });
  F.add({ id: 'vpl', chapter: 4, presets: ['distribution'],
    name: L('Value per line', 'Vrednost postavke'),
    plain: L('revenue ÷ order lines', 'prihodek ÷ postavke'),
    tex: '@= = \\frac{@R}{@Ln}',
    explain: L('What an average line is worth. It moves with price, quantity per line and the mix of cheap and expensive items.', 'Koliko je vredna povprečna postavka. Premika se s ceno, količino na postavko in mešanico poceni in dragih artiklov.'),
    inputs: [{ k: 'R', sym: 'R', label: L('revenue', 'prihodek'), unit: 'eurK', src: D_ }, { k: 'Ln', sym: 'L', label: L('order lines', 'postavke'), unit: 'int', src: D_ }],
    out: { sym: '\\bar v', unit: 'eur' }, calc: ({ R, Ln }) => R / Ln, sample: { R: 24e6, Ln: 108000 } });
  F.add({ id: 'logDecomp', chapter: 4,
    name: L('Log decomposition of growth', 'Logaritemska razčlenitev rasti'),
    plain: L('growth rates of the factors add up', 'rasti faktorjev se seštejejo'),
    tex: '\\ln\\frac{R_1}{R_0} = @a + @b + @c + @d',
    explain: L('Because ln(a·b) = ln a + ln b, the log changes of the factors add up exactly to the log change of revenue. Multiply by 100 to read them as “log points”, close to percent for small changes.', 'Ker velja ln(a·b) = ln a + ln b, se logaritemske spremembe faktorjev natančno seštejejo v logaritemsko spremembo prihodka. Pomnoži s 100 in jih beri kot »log točke«, ki so pri majhnih spremembah blizu odstotkov.'),
    inputs: [{ k: 'a', sym: '\\ln\\frac{x_{1,1}}{x_{1,0}}', label: L('first factor', 'prvi faktor'), unit: 'logpt', src: D_ }, { k: 'b', sym: '\\ln\\frac{x_{2,1}}{x_{2,0}}', label: L('second factor', 'drugi faktor'), unit: 'logpt', src: D_ }, { k: 'c', sym: '\\ln\\frac{x_{3,1}}{x_{3,0}}', label: L('third factor', 'tretji faktor'), unit: 'logpt', src: D_ }, { k: 'd', sym: '\\ln\\frac{x_{4,1}}{x_{4,0}}', label: L('fourth factor', 'četrti faktor'), unit: 'logpt', src: D_ }],
    out: { sym: '\\ln\\frac{R_1}{R_0}', unit: 'logpt' }, calc: ({ a, b, c, d }) => (a || 0) + (b || 0) + (c || 0) + (d || 0), sample: { a: .02, b: -.03, c: .01, d: .044 } });
  F.add({ id: 'arrId', chapter: 4, presets: ['saas'],
    name: L('ARR identity', 'Identiteta ARR'),
    plain: L('customers × seats per customer × ARR per seat', 'stranke × sedeži na stranko × ARR na sedež'),
    tex: '@= = @N \\cdot @s \\cdot @p',
    explain: L('Annual recurring revenue is customers times seats times the yearly price per seat. Growth splits into more customers, more seats, and a higher price per seat.', 'Letni ponavljajoči prihodek je število strank krat sedeži krat letna cena sedeža. Rast se razdeli na več strank, več sedežev in višjo ceno sedeža.'),
    inputs: [{ k: 'N', sym: 'N', label: L('active customers', 'aktivne stranke'), unit: 'int', src: D_ }, { k: 's', sym: '\\bar s', label: L('seats per customer', 'sedeži na stranko'), unit: 'dec1', src: D_ }, { k: 'p', sym: '\\bar p', label: L('ARR per seat', 'ARR na sedež'), unit: 'eur', src: D_ }],
    out: { sym: 'ARR', unit: 'eurK' }, calc: ({ N, s, p }) => N * s * p, sample: { N: 1400, s: 42, p: 600 } });
  F.add({ id: 'seatsPer', chapter: 4, presets: ['saas'],
    name: L('Seats per customer', 'Sedeži na stranko'),
    plain: L('paid seats ÷ customers', 'plačani sedeži ÷ stranke'),
    tex: '@= = \\frac{@S}{@N}', explain: L('How deep the product goes inside an average customer.', 'Kako globoko je izdelek v povprečni stranki.'),
    inputs: [{ k: 'S', sym: 'S', label: L('paid seats', 'plačani sedeži'), unit: 'int', src: D_ }, { k: 'N', sym: 'N', label: L('active customers', 'aktivne stranke'), unit: 'int', src: D_ }],
    out: { sym: '\\bar s', unit: 'dec1' }, calc: ({ S, N }) => S / N, sample: { S: 58000, N: 1400 } });
  F.add({ id: 'arrPerSeat', chapter: 4, presets: ['saas'],
    name: L('ARR per seat', 'ARR na sedež'),
    plain: L('ARR ÷ paid seats', 'ARR ÷ plačani sedeži'),
    tex: '@= = \\frac{@ARR}{@S}', explain: L('The realised yearly price of a seat after discounts, plan mix and add-ons.', 'Dosežena letna cena sedeža po popustih, mešanici paketov in dodatkih.'),
    inputs: [{ k: 'ARR', sym: 'ARR', label: L('annual recurring revenue', 'letni ponavljajoči prihodek'), unit: 'eurK', src: D_ }, { k: 'S', sym: 'S', label: L('paid seats', 'plačani sedeži'), unit: 'int', src: D_ }],
    out: { sym: '\\bar p', unit: 'eur' }, calc: ({ ARR, S }) => ARR / S, sample: { ARR: 35e6, S: 58000 } });
  F.add({ id: 'projId', chapter: 4, presets: ['projects'],
    name: L('Project revenue identity', 'Identiteta projektnega prihodka'),
    plain: L('deals won × average deal + service from the installed base', 'dobljeni posli × povprečni posel + servis iz nameščene baze'),
    tex: '@= = @Nw \\cdot @A + @Rs',
    explain: L('Project businesses sell few, large deals and earn steady service and spare-part revenue from what is already installed. Only the deal part multiplies.', 'Projektna podjetja prodajo malo velikih poslov in imajo stalen prihodek od servisa in rezervnih delov iz že nameščene baze. Množi se samo del s posli.'),
    inputs: [{ k: 'Nw', sym: 'N_{won}', label: L('deals won', 'dobljeni posli'), unit: 'int', src: D_ }, { k: 'A', sym: '\\bar A', label: L('average deal', 'povprečni posel'), unit: 'eurK', src: D_ }, { k: 'Rs', sym: 'R_{svc}', label: L('service and parts revenue', 'prihodek servisa in delov'), unit: 'eurK', src: D_ }],
    out: { sym: 'R', unit: 'eurK' }, calc: ({ Nw, A, Rs }) => Nw * A + Rs, sample: { Nw: 200, A: 260000, Rs: 2e7 } });
  F.add({ id: 'dealsWon', chapter: 4, presets: ['projects'],
    name: L('Deals won', 'Dobljeni posli'), plain: L('opportunities closed as won in the period', 'priložnosti, zaključene kot dobljene v obdobju'),
    tex: '@= = @n', explain: L('Count of won deals; bookings are counted when the deal is won, revenue when it is delivered.', 'Število dobljenih poslov; naročilo štejemo ob podpisu, prihodek ob dobavi.'),
    inputs: [{ k: 'n', sym: 'n', label: L('won deals', 'dobljeni posli'), unit: 'int', src: D_ }], out: { sym: 'N_{won}', unit: 'int' }, calc: ({ n }) => n, sample: { n: 200 } });
  F.add({ id: 'avgDeal', chapter: 4, presets: ['projects'],
    name: L('Average deal', 'Povprečni posel'), plain: L('value won ÷ deals won', 'dobljena vrednost ÷ dobljeni posli'),
    tex: '@= = \\frac{@V}{@n}', explain: L('The average size of a won deal.', 'Povprečna velikost dobljenega posla.'),
    inputs: [{ k: 'V', sym: 'V', label: L('value won', 'dobljena vrednost'), unit: 'eurK', src: D_ }, { k: 'n', sym: 'N_{won}', label: L('deals won', 'dobljeni posli'), unit: 'int', src: D_ }],
    out: { sym: '\\bar A', unit: 'eurK' }, calc: ({ V, n }) => V / n, sample: { V: 5.2e7, n: 200 } });
  F.add({ id: 'svcRev', chapter: 4, presets: ['projects'],
    name: L('Service and parts revenue', 'Prihodek servisa in delov'), plain: L('service invoices + spare parts', 'servisni računi + rezervni deli'),
    tex: '@= = @R', explain: L('Revenue that the installed base earns every month, whatever happens with new deals.', 'Prihodek, ki ga nameščena baza prinaša vsak mesec, ne glede na nove posle.'),
    inputs: [{ k: 'R', sym: 'R_{svc}', label: L('service and parts', 'servis in deli'), unit: 'eurK', src: D_ }], out: { sym: 'R_{svc}', unit: 'eurK' }, calc: ({ R }) => R, sample: { R: 2e7 } });

  // ---------------- generic helpers used across chapters
  F.add({ id: 'share', chapter: 2,
    name: L('Share or ratio', 'Delež ali razmerje'), plain: L('part ÷ whole', 'del ÷ celota'),
    tex: '@= = \\frac{@x}{@n}',
    explain: L('A plain ratio: how much of the whole the part is, or how much of one thing there is per unit of another.', 'Navadno razmerje: koliko celote predstavlja del ali koliko nečesa pride na enoto nečesa drugega.'),
    inputs: [{ k: 'x', sym: 'x', label: L('part', 'del'), unit: 'num', src: D_ }, { k: 'n', sym: 'n', label: L('whole', 'celota'), unit: 'num', src: D_ }],
    out: { sym: 's', unit: 'num' }, calc: ({ x, n }) => n ? x / n : 0, sample: { x: 30, n: 120 } });

  F.add({ id: 'bookings', chapter: 4,
    name: L('Bookings', 'Naročila (bookings)'), plain: L('the value of all deals won in the period', 'vrednost vseh poslov, dobljenih v obdobju'),
    tex: '@= = \\sum_{j=1}^{@n} V_j = @V',
    explain: L('Bookings are counted when a deal is signed; revenue only when it is delivered or invoiced. Finance and sales must agree which of the two a target refers to.', 'Naročila štejemo ob podpisu posla, prihodek šele ob dobavi ali računu. Finance in prodaja se morata dogovoriti, na katero od obeh se nanaša cilj.'),
    inputs: [{ k: 'n', sym: 'n', label: L('deals won', 'dobljeni posli'), unit: 'int', src: D_ }, { k: 'V', sym: '\\sum V', label: L('their total value', 'njihova skupna vrednost'), unit: 'eurK', src: D_ }],
    out: { sym: 'B', unit: 'eurK' }, calc: ({ V }) => V, sample: { V: 5e7, n: 200 } });

  // ---------------- chapter 3 · the functions and the KPI each one owns
  F.add({ id: 'sdec', chapter: 3,
    name: L('Share of time on decisions', 'Delež časa za odločitve'),
    plain: L('hours on functions 1–4 ÷ all hours', 'ure na funkcijah 1–4 ÷ vse ure'),
    tex: '@= = \\frac{h_1 + h_2 + h_3 + h_4}{\\sum_{j=1}^{8} h_j} = \\frac{@hd}{@ht}',
    explain: L('Functions 1–4 design the machine and change decisions; 5–8 run it. If this share falls below about one half, routine reporting is eating the analysis, and the usual fix is automation in function 6 (systems and data).', 'Funkcije 1–4 načrtujejo stroj in spreminjajo odločitve, 5–8 ga poganjajo. Če delež pade pod približno polovico, rutinska poročila požirajo analizo; običajna rešitev je avtomatizacija v funkciji 6 (sistemi in podatki).'),
    inputs: [{ k: 'hd', sym: '\\sum_{j\\le 4} h_j', label: L('hours on functions 1–4 per week', 'ure na funkcijah 1–4 na teden'), unit: 'dec1', src: A_ }, { k: 'ht', sym: '\\sum_j h_j', label: L('all hours per week', 'vse ure na teden'), unit: 'dec1', src: A_ }],
    out: { sym: 's_{dec}', unit: 'pct' }, calc: ({ hd, ht }) => ht ? hd / ht : 0, sample: { hd: 22, ht: 40 } });
  F.add({ id: 'cvRep', chapter: 6,
    name: L('Territory balance (CV)', 'Uravnoteženost teritorijev (CV)'), plain: L('spread of revenue between sellers ÷ the average seller', 'razpršenost prihodka med prodajalci ÷ povprečni prodajalec'),
    tex: '@= = \\frac{\\sigma}{\\mu} = \\frac{@sd}{@mu},\\quad n = @n',
    explain: L('The coefficient of variation of the revenue each seller’s customers bring. It is compared within the largest seller role, so key accounts and field territories are not mixed. Zero means perfectly even territories; above about 0.3 some sellers have far more than they can serve and others too little. Chapter 6 balances potential and workload, not only revenue.', 'Koeficient variacije prihodka, ki ga prinesejo kupci posameznega prodajalca. Primerjamo znotraj največje skupine prodajalcev, da se ključni kupci in terenski teritoriji ne mešajo. Nič pomeni popolnoma enake teritorije; nad približno 0,3 imajo nekateri prodajalci veliko več, kot zmorejo, drugi premalo. Poglavje 6 uravnoteži potencial in obremenitev, ne le prihodek.'),
    inputs: [{ k: 'sd', sym: '\\sigma', label: L('standard deviation of revenue per seller', 'standardni odklon prihodka na prodajalca'), unit: 'eurK', src: D_ }, { k: 'mu', sym: '\\mu', label: L('average revenue per seller', 'povprečni prihodek na prodajalca'), unit: 'eurK', src: D_ }, { k: 'n', sym: 'n', label: L('sellers counted', 'šteti prodajalci'), unit: 'int', src: D_ }],
    out: { sym: 'CV', unit: 'pct' }, calc: ({ sd, mu }) => mu ? sd / mu : 0, sample: { sd: 120000, mu: 400000, n: 50 } });
  F.add({ id: 'shareAtTarget', chapter: 7,
    name: L('Share of sellers at target', 'Delež prodajalcev na cilju'), plain: L('sellers at or above their target ÷ all sellers with a target', 'prodajalci na cilju ali nad njim ÷ vsi prodajalci s ciljem'),
    tex: '@= = \\frac{1}{n}\\sum_r \\mathbb{1}[A_r \\ge 1] = \\frac{@k}{@n}',
    explain: L('If almost everyone hits target, targets are too easy; if almost nobody does, they demotivate. A healthy plan has roughly 50–70 % of sellers at target.', 'Če cilj doseže skoraj vsak, so cilji prelahki; če skoraj nihče, demotivirajo. Zdrav načrt ima na cilju približno 50–70 % prodajalcev.'),
    inputs: [{ k: 'k', sym: 'k', label: L('sellers at target', 'prodajalci na cilju'), unit: 'int', src: D_ }, { k: 'n', sym: 'n', label: L('sellers with a target', 'prodajalci s ciljem'), unit: 'int', src: D_ }],
    out: { sym: 's_{100}', unit: 'pct' }, calc: ({ k, n }) => n ? k / n : 0, sample: { k: 30, n: 50 } });
  F.add({ id: 'did', chapter: 10,
    name: L('Measured effect (difference in differences)', 'Izmerjeni učinek (razlika razlik)'), plain: L('change in the group that got the programme − change in a similar group that did not', 'sprememba v skupini s programom − sprememba v podobni skupini brez njega'),
    tex: '@= = e^{\\hat\\tau}-1,\\quad \\hat\\tau = \\overline{\\Delta \\ln y}_{T} - \\overline{\\Delta \\ln y}_{C} = @tau,\\quad n_T = @n',
    explain: L('Comparing customers before and after a programme is not enough: everybody changed. Subtracting the change of similar customers without the programme leaves the effect of the programme itself.', 'Primerjava kupcev pred programom in po njem ni dovolj, ker so se spremenili vsi. Ko odštejemo spremembo podobnih kupcev brez programa, ostane učinek samega programa.'),
    inputs: [{ k: 'tau', sym: '\\hat\\tau', label: L('effect in log points', 'učinek v log točkah'), unit: 'dec3', src: D_ }, { k: 'n', sym: 'n_T', label: L('customers in the programme', 'kupci v programu'), unit: 'int', src: D_ }],
    out: { sym: '\\Delta', unit: 'pct' }, calc: ({ tau }) => Math.exp(tau) - 1, sample: { tau: .16, n: 400 } });
  F.add({ id: 'mape', chapter: 9,
    name: L('Forecast error (MAPE, weighted)', 'Napaka napovedi (MAPE, tehtana)'), plain: L('sum of absolute errors ÷ sum of actuals', 'vsota absolutnih napak ÷ vsota dejanskih vrednosti'),
    tex: '@= = \\frac{\\sum_t |F_t - A_t|}{\\sum_t A_t} = \\frac{@E}{@A}',
    explain: L('How far the forecast was from what happened, on average, weighted by size. The managers’ forecasts in the demo are synthetic: generated with a known bias so the measurement can be checked.', 'Kako daleč je bila napoved od tega, kar se je zgodilo, v povprečju in tehtano z velikostjo. Napovedi vodij so v demu sintetične: generirane z znano pristranskostjo, da je merjenje mogoče preveriti.'),
    inputs: [{ k: 'E', sym: '\\sum|F-A|', label: L('sum of absolute errors', 'vsota absolutnih napak'), unit: 'eurK', src: 'synthetic' }, { k: 'A', sym: '\\sum A', label: L('sum of actuals', 'vsota dejanskih vrednosti'), unit: 'eurK', src: D_ }],
    out: { sym: 'MAPE', unit: 'pct' }, calc: ({ E, A }) => A ? E / A : 0, sample: { E: 2e5, A: 1e7 } });
  F.add({ id: 'priceReal', chapter: 8,
    name: L('Price realisation', 'Realizacija cene'), plain: L('what we invoiced ÷ what the list price would have been', 'koliko smo zaračunali ÷ koliko bi bilo po ceniku'),
    tex: '@= = \\frac{@R}{@Lp}',
    explain: L('The share of the list price that actually reaches the invoice. The rest leaked away in discounts.', 'Delež cenika, ki res pride na račun. Ostalo je odteklo v popustih.'),
    inputs: [{ k: 'R', sym: 'R', label: L('invoiced (net) revenue', 'zaračunani (neto) prihodek'), unit: 'eurK', src: D_ }, { k: 'Lp', sym: 'R^{list}', label: L('the same quantities at list price', 'iste količine po ceniku'), unit: 'eurK', src: D_ }],
    out: { sym: '\\rho', unit: 'pct' }, calc: ({ R, Lp }) => Lp ? R / Lp : 0, sample: { R: 2.2e7, Lp: 2.6e7 } });
  F.add({ id: 'attrib', chapter: 11,
    name: L('Seller attribution completeness', 'Popolnost pripisa prodajalcu'), plain: L('order lines with a seller of record ÷ all order lines', 'postavke s prodajalcem ÷ vse postavke'),
    tex: '@= = \\frac{@k}{@n}',
    explain: L('A simple data-quality measure: without a seller on the order line, revenue cannot be split into territories, targets or commissions.', 'Preprosto merilo kakovosti podatkov: brez prodajalca na postavki prihodka ni mogoče razdeliti na teritorije, cilje ali provizije.'),
    inputs: [{ k: 'k', sym: 'n_{rep}', label: L('lines with a seller', 'postavke s prodajalcem'), unit: 'int', src: D_ }, { k: 'n', sym: 'n', label: L('all lines (last 12 months)', 'vse postavke (zadnjih 12 mes.)'), unit: 'int', src: D_ }],
    out: { sym: 'DQ_{rep}', unit: 'pct' }, calc: ({ k, n }) => n ? k / n : 0, sample: { k: 90, n: 100 } });
  F.add({ id: 'cycleTime', chapter: 9,
    name: L('Sales cycle time', 'Čas prodajnega cikla'), plain: L('median months from opening an opportunity to winning it', 'mediana mesecev od odprtja priložnosti do zmage'),
    tex: '@= = \\operatorname{med}_i (t_i^{close} - t_i^{open}) = @med,\\quad n = @n',
    explain: L('How long it takes to win a deal. A shorter cycle frees sellers for the next one and makes the forecast more reliable.', 'Koliko časa traja, da posel dobimo. Krajši cikel sprosti prodajalce za naslednji posel in naredi napoved zanesljivejšo.'),
    inputs: [{ k: 'med', sym: '\\tilde t', label: L('median months', 'mediana mesecev'), unit: 'months', src: D_ }, { k: 'n', sym: 'n', label: L('deals won (last 12 months)', 'dobljeni posli (zadnjih 12 mes.)'), unit: 'int', src: D_ }],
    out: { sym: 'T^{cycle}', unit: 'months' }, calc: ({ med }) => med, sample: { med: 3, n: 120 } });
  F.add({ id: 'rampTime', chapter: 6,
    name: L('Ramp-up time of new sellers', 'Čas uvajanja novih prodajalcev'), plain: L('median months until a new seller reaches 80 % of the activity of a typical experienced seller', 'mediana mesecev, dokler nov prodajalec ne doseže 80 % dejavnosti tipičnega izkušenega prodajalca'),
    tex: '@= = \\operatorname{med}_r \\min\\{t : R_r(t) \\ge 0.8\\,\\tilde R(t)\\} = @med,\\quad n = @n',
    explain: L('Counted on three-month rolling visits or meetings (revenue where none are logged) against the median experienced seller of the same role. Every month of ramp-up is capacity the plan paid for but did not get.', 'Šteto na drsečih trimesečnih obiskih ali sestankih (prihodku, kjer jih ni) proti medianemu izkušenemu prodajalcu iste vloge. Vsak mesec uvajanja je zmogljivost, ki jo je načrt plačal, a je ni dobil.'),
    inputs: [{ k: 'med', sym: '\\tilde t', label: L('median months to 80 %', 'mediana mesecev do 80 %'), unit: 'months', src: D_ }, { k: 'n', sym: 'n', label: L('new sellers measured', 'izmerjeni novi prodajalci'), unit: 'int', src: D_ }],
    out: { sym: 'T^{ramp}', unit: 'months' }, calc: ({ med }) => med, sample: { med: 6, n: 4 } });

  // ---------------- chapter 4 · the bucket, the tree and the bridges
  F.add({ id: 'bucket', chapter: 4,
    name: L('The customer bucket', 'Vedro kupcev'), plain: L('customers tomorrow = customers today + new + returning − lost', 'kupci jutri = kupci danes + novi + vrnjeni − izgubljeni'),
    tex: '@= = @N0 + @Nw + @Rt - @Lo',
    explain: L('The water level in the bucket. Winning new customers pours water in; customers who stop buying are holes in the bottom. Keeping a customer is often cheaper than winning a new one.', 'Gladina v vedru. Novi kupci so voda, ki teče noter; kupci, ki nehajo kupovati, so luknje v dnu. Zadržati kupca je pogosto ceneje kot pridobiti novega.'),
    inputs: [{ k: 'N0', sym: 'N_{0}', label: L('active customers before', 'aktivni kupci prej'), unit: 'int', src: D_ }, { k: 'Nw', sym: 'N^{+}', label: L('new customers', 'novi kupci'), unit: 'int', src: D_ }, { k: 'Rt', sym: 'N^{r}', label: L('returning customers', 'vrnjeni kupci'), unit: 'int', src: D_ }, { k: 'Lo', sym: 'N^{-}', label: L('lost customers', 'izgubljeni kupci'), unit: 'int', src: D_ }],
    out: { sym: 'N_{1}', unit: 'int' }, calc: ({ N0, Nw, Rt, Lo }) => N0 + Nw + Rt - Lo, sample: { N0: 5000, Nw: 400, Rt: 150, Lo: 560 } });
  F.add({ id: 'gmPct', chapter: 4,
    name: L('Margin rate', 'Stopnja marže'), plain: L('gross margin ÷ revenue', 'bruto marža ÷ prihodek'),
    tex: '@= = \\frac{@GM}{@R}',
    explain: L('How much of every euro of revenue is left after the cost of goods. It moves with list prices, discounts and the mix of products and channels.', 'Koliko vsakega evra prihodka ostane po nabavni vrednosti. Premika se s ceniki, popusti in strukturo izdelkov in kanalov.'),
    inputs: [{ k: 'GM', sym: 'GM', label: L('gross margin', 'bruto marža'), unit: 'eurK', src: D_ }, { k: 'R', sym: 'R', label: L('revenue', 'prihodek'), unit: 'eurK', src: D_ }],
    out: { sym: 'm', unit: 'pct' }, calc: ({ GM, R }) => R ? GM / R : 0, sample: { GM: 1.1e7, R: 2.4e7 } });
  F.add({ id: 'gmRate', chapter: 4,
    name: L('Gross margin from revenue and margin rate', 'Bruto marža iz prihodka in stopnje marže'), plain: L('revenue × margin rate', 'prihodek × stopnja marže'),
    tex: '@= = @R \\cdot @m',
    explain: L('The root of the revenue tree. Every KPI on a dashboard should hang somewhere below it; if it cannot, it probably does not belong there.', 'Koren drevesa prihodka. Vsak kazalnik na nadzorni plošči mora viseti nekje pod njim; če ne more, verjetno ne spada tja.'),
    inputs: [{ k: 'R', sym: 'R', label: L('revenue (SaaS: ARR)', 'prihodek (SaaS: ARR)'), unit: 'eurK', src: D_ }, { k: 'm', sym: 'm', label: L('margin rate', 'stopnja marže'), unit: 'pct', src: D_ }],
    out: { sym: 'GM', unit: 'eurK' }, calc: ({ R, m }) => R * m, sample: { R: 2.4e7, m: .45 } });
  F.add({ id: 'pvmP', chapter: 4, presets: ['distribution'],
    name: L('Price effect', 'Učinek cene'), plain: L('the same products, dearer or cheaper: price change × this year’s quantity', 'isti izdelki, dražji ali cenejši: sprememba cene × letošnja količina'),
    tex: '@= = \\sum_k (p_{k1}-p_{k0})\\,q_{k1} = @Q1 \\cdot @dp',
    explain: L('Counted only on customers who bought in both periods, so new and lost customers do not mix in. Here shown as total quantity times the quantity-weighted average price change.', 'Šteje le kupce, ki so kupovali v obeh obdobjih, zato se novi in izgubljeni ne pomešajo vmes. Tu prikazano kot skupna količina krat s količino tehtana povprečna sprememba cene.'),
    inputs: [{ k: 'Q1', sym: 'Q_1', label: L('quantity this period (retained customers)', 'količina v tem obdobju (ohranjeni kupci)'), unit: 'int', src: D_ }, { k: 'dp', sym: '\\overline{\\Delta p}', label: L('average price change per unit', 'povprečna sprememba cene na enoto'), unit: 'eur2', src: D_ }],
    out: { sym: '\\Delta R^{P}', unit: 'eurK' }, calc: ({ Q1, dp }) => Q1 * dp, sample: { Q1: 2e6, dp: .14 } });
  F.add({ id: 'pvmV', chapter: 4, presets: ['distribution'],
    name: L('Volume effect', 'Učinek količine'), plain: L('more or fewer pieces at last year’s average price', 'več ali manj kosov po lanski povprečni ceni'),
    tex: '@= = (@Q1 - @Q0)\\sum_k s_{k0}\\,p_{k0} = (@Q1 - @Q0) \\cdot @p0',
    explain: L('The change in total quantity valued at last year’s average price per piece. It answers: did customers buy more things?', 'Sprememba skupne količine, ovrednotena z lansko povprečno ceno kosa. Odgovori na vprašanje: so kupci kupili več stvari?'),
    inputs: [{ k: 'Q1', sym: 'Q_1', label: L('quantity this period', 'količina v tem obdobju'), unit: 'int', src: D_ }, { k: 'Q0', sym: 'Q_0', label: L('quantity in the comparison period', 'količina v primerjalnem obdobju'), unit: 'int', src: D_ }, { k: 'p0', sym: '\\bar p_0', label: L('average price per piece last period', 'povprečna cena kosa lani'), unit: 'eur2', src: D_ }],
    out: { sym: '\\Delta R^{V}', unit: 'eurK' }, calc: ({ Q1, Q0, p0 }) => (Q1 - Q0) * p0, sample: { Q1: 2e6, Q0: 1.95e6, p0: 5.2 } });
  F.add({ id: 'pvmM', chapter: 4, presets: ['distribution'],
    name: L('Mix effect', 'Učinek strukture (mix)'), plain: L('a different balance of expensive and cheap products in the basket', 'drugačno razmerje dragih in poceni izdelkov v košarici'),
    tex: '@= = Q_1 \\sum_k (s_{k1}-s_{k0})\\,p_{k0} = @Q1 \\cdot @dm',
    explain: L('With s the share of a product in total quantity: if customers move towards expensive items, revenue grows even at unchanged prices and quantity.', 'Pri čemer je s delež izdelka v skupni količini: če se kupci premaknejo k dražjim izdelkom, prihodek raste tudi pri nespremenjenih cenah in količini.'),
    inputs: [{ k: 'Q1', sym: 'Q_1', label: L('quantity this period', 'količina v tem obdobju'), unit: 'int', src: D_ }, { k: 'dm', sym: '\\overline{\\Delta s\\,p}', label: L('mix shift per unit (at last year’s prices)', 'premik strukture na enoto (po lanskih cenah)'), unit: 'eur2', src: D_ }],
    out: { sym: '\\Delta R^{M}', unit: 'eurK' }, calc: ({ Q1, dm }) => Q1 * dm, sample: { Q1: 2e6, dm: .04 } });
  F.add({ id: 'bridge', chapter: 4, presets: ['distribution'],
    name: L('Revenue bridge', 'Most prihodka'), plain: L('last year + price + volume + mix + new customers − lost customers = this year', 'lani + cena + količina + struktura + novi kupci − izgubljeni kupci = letos'),
    tex: '@= = @R0 + @Pe + @Ve + @Me + @Nw + @Lo',
    explain: L('The price–volume–mix split is exact for customers who bought in both periods; new and lost customers get their own bars. Together they close the gap between the two years to the cent.', 'Razdelitev na ceno, količino in strukturo je natančna za kupce, ki so kupovali v obeh obdobjih; novi in izgubljeni kupci dobijo svoja stolpca. Skupaj zaprejo razliko med letoma do centa.'),
    inputs: [{ k: 'R0', sym: 'R_0', label: L('revenue in the comparison period', 'prihodek v primerjalnem obdobju'), unit: 'eurK', src: D_ }, { k: 'Pe', sym: '\\Delta R^{P}', label: L('price effect', 'učinek cene'), unit: 'eurK', src: D_ }, { k: 'Ve', sym: '\\Delta R^{V}', label: L('volume effect', 'učinek količine'), unit: 'eurK', src: D_ }, { k: 'Me', sym: '\\Delta R^{M}', label: L('mix effect', 'učinek strukture'), unit: 'eurK', src: D_ }, { k: 'Nw', sym: 'R^{+}', label: L('new customers', 'novi kupci'), unit: 'eurK', src: D_ }, { k: 'Lo', sym: 'R^{-}', label: L('lost customers (negative)', 'izgubljeni kupci (negativno)'), unit: 'eurK', src: D_ }],
    out: { sym: 'R_1', unit: 'eurK' }, calc: ({ R0, Pe, Ve, Me, Nw, Lo }) => R0 + Pe + Ve + Me + Nw + Lo, sample: { R0: 1e7, Pe: 2.8e5, Ve: -1.2e5, Me: 9e4, Nw: 4.5e5, Lo: -3.1e5 } });
  F.add({ id: 'arrBridge', chapter: 4, presets: ['saas'],
    name: L('ARR bridge', 'Most ARR'), plain: L('ARR at the start + new + expansion − contraction − churn = ARR at the end', 'ARR na začetku + novi + širitev − zoženje − odliv = ARR na koncu'),
    tex: '@= = @A0 + @Nw + @Ex + @Co + @Ch',
    explain: L('Compared customer by customer at two month-ends: a customer who did not pay before is new, one who stopped paying churned, the rest expanded or contracted. A price rise at renewal shows up as expansion.', 'Primerjava kupca za kupcem ob koncu dveh mesecev: kdor prej ni plačeval, je nov, kdor je nehal, je odšel, ostali so se razširili ali zožili. Dvig cene ob obnovi se pokaže kot širitev.'),
    inputs: [{ k: 'A0', sym: 'ARR_0', label: L('ARR at the start', 'ARR na začetku'), unit: 'eurK', src: D_ }, { k: 'Nw', sym: 'ARR^{new}', label: L('new customers', 'nove stranke'), unit: 'eurK', src: D_ }, { k: 'Ex', sym: 'ARR^{exp}', label: L('expansion', 'širitev'), unit: 'eurK', src: D_ }, { k: 'Co', sym: 'ARR^{con}', label: L('contraction (negative)', 'zoženje (negativno)'), unit: 'eurK', src: D_ }, { k: 'Ch', sym: 'ARR^{churn}', label: L('churn (negative)', 'odliv (negativno)'), unit: 'eurK', src: D_ }],
    out: { sym: 'ARR_1', unit: 'eurK' }, calc: ({ A0, Nw, Ex, Co, Ch }) => A0 + Nw + Ex + Co + Ch, sample: { A0: 3e7, Nw: 3.8e6, Ex: 3.1e6, Co: -1e5, Ch: -1.5e6 } });
  F.add({ id: 'nrr', chapter: 4, presets: ['saas'],
    name: L('Net revenue retention (NRR)', 'Neto zadržani prihodek (NRR)'), plain: L('what last year’s customers pay now, including expansion ÷ what they paid then', 'koliko lanske stranke plačujejo zdaj, s širitvijo ÷ koliko so plačevale takrat'),
    tex: '@= = \\frac{@A0 + @Ex + @Co + @Ch}{@A0}',
    explain: L('Above 100 % the existing base grows on its own, before a single new customer is won.', 'Nad 100 % obstoječa baza raste sama, še preden pridobimo eno samo novo stranko.'),
    inputs: [{ k: 'A0', sym: 'ARR_0', label: L('ARR at the start', 'ARR na začetku'), unit: 'eurK', src: D_ }, { k: 'Ex', sym: 'ARR^{exp}', label: L('expansion', 'širitev'), unit: 'eurK', src: D_ }, { k: 'Co', sym: 'ARR^{con}', label: L('contraction (negative)', 'zoženje (negativno)'), unit: 'eurK', src: D_ }, { k: 'Ch', sym: 'ARR^{churn}', label: L('churn (negative)', 'odliv (negativno)'), unit: 'eurK', src: D_ }],
    out: { sym: 'NRR', unit: 'pct' }, calc: ({ A0, Ex, Co, Ch }) => A0 ? (A0 + Ex + Co + Ch) / A0 : 0, sample: { A0: 3e7, Ex: 3.1e6, Co: -1e5, Ch: -1.5e6 } });
  F.add({ id: 'grr', chapter: 4, presets: ['saas'],
    name: L('Gross revenue retention (GRR)', 'Bruto zadržani prihodek (GRR)'), plain: L('the same, without expansion: how much of last year’s ARR we kept', 'isto brez širitve: koliko lanskega ARR smo obdržali'),
    tex: '@= = \\frac{@A0 + @Co + @Ch}{@A0}',
    explain: L('At most 100 %. It shows how leaky the bucket is, without expansion hiding the holes.', 'Največ 100 %. Pokaže, kako pušča vedro, ne da bi širitev skrila luknje.'),
    inputs: [{ k: 'A0', sym: 'ARR_0', label: L('ARR at the start', 'ARR na začetku'), unit: 'eurK', src: D_ }, { k: 'Co', sym: 'ARR^{con}', label: L('contraction (negative)', 'zoženje (negativno)'), unit: 'eurK', src: D_ }, { k: 'Ch', sym: 'ARR^{churn}', label: L('churn (negative)', 'odliv (negativno)'), unit: 'eurK', src: D_ }],
    out: { sym: 'GRR', unit: 'pct' }, calc: ({ A0, Co, Ch }) => A0 ? (A0 + Co + Ch) / A0 : 0, sample: { A0: 3e7, Co: -1e5, Ch: -1.5e6 } });
  F.add({ id: 'dealCount', chapter: 4, presets: ['projects'],
    name: L('Deal count effect', 'Učinek števila poslov'), plain: L('change in deals won × last year’s average deal', 'sprememba števila dobljenih poslov × lanski povprečni posel'),
    tex: '@= = (@N1 - @N0)\\cdot @A0',
    explain: L('How much of the change comes from winning more or fewer deals.', 'Koliko spremembe pride od tega, da smo dobili več ali manj poslov.'),
    inputs: [{ k: 'N1', sym: 'N_1', label: L('deals won this period', 'dobljeni posli v tem obdobju'), unit: 'int', src: D_ }, { k: 'N0', sym: 'N_0', label: L('deals won in the comparison period', 'dobljeni posli v primerjalnem obdobju'), unit: 'int', src: D_ }, { k: 'A0', sym: '\\bar A_0', label: L('average deal in the comparison period', 'povprečni posel v primerjalnem obdobju'), unit: 'eurK', src: D_ }],
    out: { sym: '\\Delta B^{N}', unit: 'eurK' }, calc: ({ N1, N0, A0 }) => (N1 - N0) * A0, sample: { N1: 210, N0: 200, A0: 2.6e5 } });
  F.add({ id: 'dealSize', chapter: 4, presets: ['projects'],
    name: L('Deal size effect', 'Učinek velikosti poslov'), plain: L('change in the average deal × deals won this period', 'sprememba povprečnega posla × dobljeni posli v tem obdobju'),
    tex: '@= = (@A1 - @A0)\\cdot @N1',
    explain: L('How much of the change comes from bigger or smaller deals: price, configuration and discounts.', 'Koliko spremembe pride od večjih ali manjših poslov: cena, konfiguracija in popusti.'),
    inputs: [{ k: 'A1', sym: '\\bar A_1', label: L('average deal this period', 'povprečni posel v tem obdobju'), unit: 'eurK', src: D_ }, { k: 'A0', sym: '\\bar A_0', label: L('average deal in the comparison period', 'povprečni posel v primerjalnem obdobju'), unit: 'eurK', src: D_ }, { k: 'N1', sym: 'N_1', label: L('deals won this period', 'dobljeni posli v tem obdobju'), unit: 'int', src: D_ }],
    out: { sym: '\\Delta B^{A}', unit: 'eurK' }, calc: ({ A1, A0, N1 }) => (A1 - A0) * N1, sample: { A1: 2.7e5, A0: 2.6e5, N1: 210 } });
  F.add({ id: 'dealBridge', chapter: 4, presets: ['projects'],
    name: L('Project revenue bridge', 'Most projektnega prihodka'), plain: L('last year + deal count effect + deal size effect + change in service = this year', 'lani + učinek števila poslov + učinek velikosti + sprememba servisa = letos'),
    tex: '@= = @R0 + @Cn + @Sz + @Sv',
    explain: L('Bookings split exactly into more deals and bigger deals; the installed base adds its own bar for service and spare parts.', 'Naročila se natančno razdelijo na več poslov in večje posle; nameščena baza doda svoj stolpec za servis in rezervne dele.'),
    inputs: [{ k: 'R0', sym: 'R_0', label: L('revenue in the comparison period', 'prihodek v primerjalnem obdobju'), unit: 'eurK', src: D_ }, { k: 'Cn', sym: '\\Delta B^{N}', label: L('deal count effect', 'učinek števila poslov'), unit: 'eurK', src: D_ }, { k: 'Sz', sym: '\\Delta B^{A}', label: L('deal size effect', 'učinek velikosti poslov'), unit: 'eurK', src: D_ }, { k: 'Sv', sym: '\\Delta R_{svc}', label: L('change in service and parts', 'sprememba servisa in delov'), unit: 'eurK', src: D_ }],
    out: { sym: 'R_1', unit: 'eurK' }, calc: ({ R0, Cn, Sz, Sv }) => R0 + Cn + Sz + Sv, sample: { R0: 7e7, Cn: 2e6, Sz: -1e6, Sv: 5e5 } });
  F.add({ id: 'winRate', chapter: 9,
    name: L('Win rate', 'Delež dobljenih'), plain: L('deals won ÷ deals closed (won or lost)', 'dobljeni posli ÷ zaključeni posli (dobljeni ali izgubljeni)'),
    tex: '@= = \\frac{@W}{@W + @Lo}',
    explain: L('Of every ten deals that reached a decision, how many we won. Together with the pipeline it drives the number of deals won.', 'Koliko od desetih poslov, ki so prišli do odločitve, smo dobili. Skupaj z lijakom določa število dobljenih poslov.'),
    inputs: [{ k: 'W', sym: 'W', label: L('deals won', 'dobljeni posli'), unit: 'int', src: D_ }, { k: 'Lo', sym: 'L', label: L('deals lost', 'izgubljeni posli'), unit: 'int', src: D_ }],
    out: { sym: 'w', unit: 'pct' }, calc: ({ W, Lo }) => W + Lo ? W / (W + Lo) : 0, sample: { W: 200, Lo: 400 } });
  F.add({ id: 'svcPerUnit', chapter: 4, presets: ['projects'],
    name: L('Service revenue per installed machine', 'Servisni prihodek na nameščeni stroj'), plain: L('service and parts revenue ÷ installed machines', 'prihodek servisa in delov ÷ nameščeni stroji'),
    tex: '@= = \\frac{@R}{@U}',
    explain: L('How much the installed base earns per machine each year. Service contracts and parts availability move it.', 'Koliko nameščena baza zasluži na stroj na leto. Premikajo ga servisne pogodbe in razpoložljivost delov.'),
    inputs: [{ k: 'R', sym: 'R_{svc}', label: L('service and parts revenue', 'prihodek servisa in delov'), unit: 'eurK', src: D_ }, { k: 'U', sym: 'U', label: L('installed machines', 'nameščeni stroji'), unit: 'int', src: D_ }],
    out: { sym: 'r_{svc}', unit: 'eur' }, calc: ({ R, U }) => U ? R / U : 0, sample: { R: 2e7, U: 3000 } });
})();
