/* Sales Ops Manual · the standard data model (chapter 14). One entry per table: grain, purpose, usual source and columns,
   each column with a reader for the demo company (null = empty in that row; demo:'none' = the demo does not keep it).
   Texts are inline in both languages, like the formula register. DM.FM says which tables every formula needs. */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const ALL = ['distribution', 'saas', 'projects'];
  const P = () => State.preset;
  const iso = day => new Date(Date.UTC(2023, 11, 1) + day * 864e5).toISOString().slice(0, 10);
  const mIso = m => m == null ? null : new Date(Date.UTC(2023, 11 + m, 1)).toISOString().slice(0, 10);
  const nz = v => v === 255 || v === 65535 || v == null ? null : v;
  const lab = (k, raw) => I18N.has(k) ? I18N.t(k) : raw;
  // per-dataset cache (window.D is cleared when another industry is generated)
  const cache = (k, f) => { const c = D._dm || (D._dm = {}); return c[k] || (c[k] = f()); };

  // column: name, type, key ('pk', 'fk:table', 'pk fk:table' or ''), critical (1/0), meaning, demo reader, options
  const C = (name, type, key, req, desc, d, o) => Object.assign({ name, type, key, req, desc, d: d || null, demo: d ? 'full' : 'none' }, o || {});

  // ------------------------------------------------------------ shared readers
  const custOf = i => D.customers[i];
  const segLab = c => lab('seg.' + P() + '.' + D.segments[c.segment], D.segments[c.segment]);
  const chanType = { field: 'personal', branch: 'personal', phone: 'remote', eshop: 'digital', app: 'digital', edi: 'digital', autoRepl: 'digital', salesLed: 'remote', selfServe: 'digital', partner: 'partner', direct: 'personal', portal: 'digital' };
  const KIND = ['run_rate', 'project', 'service', 'other'];
  const ACT = { distribution: ['visit', 'call', 'meeting'], saas: ['visit', 'outreach', 'check_in'], projects: ['service_visit', 'call', 'meeting'] };
  const owners = () => cache('own', () => {
    const r = [];
    D.customers.forEach(c => {
      if (nz(c.rep) != null) r.push({ c: c.id, e: c.rep, role: 'owner' });
      if (c.csm != null && nz(c.csm) != null) r.push({ c: c.id, e: c.csm, role: 'csm' });
      if (nz(c.rep0) != null && c.rep0 !== c.rep) r.push({ c: c.id, e: c.rep0, role: 'owner_prev' });
    });
    return r;
  });
  const prices = () => cache('price', () => {
    const idx = D.priceIndex, ch = [0]; for (let m = 1; m < 36; m++) if (Math.abs(idx[m] - idx[m - 1]) > 1e-9) ch.push(m);
    const r = []; D.products.forEach(p => ch.forEach((m, k) => r.push({ p: p.id, from: m, to: k < ch.length - 1 ? ch[k + 1] - 1 : null, list: p.list * idx[m] / idx[35] })));
    return r;
  });
  const targets = () => cache('tgt', () => {
    const B = D.budget, r = [], lv = [['company', B.total, 1], ['seller', B.rep, D.reps.length], ['territory', B.region, D.regions.length], ['category', B.cat, D.cats.length], ['channel', B.chan, D.channels.length]];
    lv.forEach(([level, arr, n]) => { for (let id = 0; id < n; id++) for (let m = 0; m < 37; m++) { const v = arr[id * 37 + m]; if (v > 0) r.push({ m, level, id: level === 'company' ? null : id, v }); } });
    return r;
  });
  const progs = () => cache('prog', () => {
    const F = { distribution: [['digitalSince', 'online_ordering'], ['autoReplenishSince', 'auto_replenishment']], saas: [['digitalSince', 'self_serve_admin']], projects: [['contractSince', 'service_contract'], ['digitalSince', 'online_portal']] }[P()];
    const r = []; D.customers.forEach(c => F.forEach(([f, name]) => { if (c[f] != null) r.push({ c: c.id, name, from: c[f] }); }));
    return r;
  });
  const subMonths = () => cache('sub', () => {
    const r = []; D.customers.forEach(c => { for (let m = 0; m < 36; m++) { const v = D.cube.custMonth[c.id * 36 + m]; if (v > 0) r.push({ c: c.id, m, mrr: v, u: c.usage ? c.usage[m] : null }); } });
    return r;
  });
  const calWd = () => cache('cal', () => { const s = new Set(); SODataEngine.calendar().months.forEach(m => m.wdl.forEach(d => s.add(d))); return s; });
  const calM = day => { const ms = D.meta.months; let i = 0; while (i < ms.length - 1 && ms[i + 1].start <= day) i++; return ms[i]; };

  // ------------------------------------------------------------ tables
  const T = [];
  const add = (id, o) => T.push(Object.assign({ id, presets: ALL }, o));

  add('calendar', { kind: 'dim', step: 1, name: L('Calendar', 'Koledar'),
    grain: L('one row per day', 'ena vrstica na dan'),
    why: L('Every date in every fact joins here, so “year to date” and “same period last year” mean the same on every report, and the forecast can count working days.', 'Vsak datum v vsakem dejstvu se poveže sem, zato »od začetka leta« in »isto obdobje lani« pomenita isto v vsakem poročilu, napoved pa lahko šteje delovne dni.'),
    source: L('built once from the official list of holidays', 'zgrajen enkrat iz uradnega seznama praznikov'),
    n: () => D.meta.nDays,
    cols: [
      C('calendar_date', 'date', 'pk', 1, L('the day', 'dan'), iso),
      C('year', 'int', '', 1, L('calendar year', 'koledarsko leto'), i => calM(i).y),
      C('quarter', 'int', '', 1, L('quarter, 1–4', 'četrtletje, 1–4'), i => Math.floor(calM(i).m / 3) + 1),
      C('month', 'int', '', 1, L('month, 1–12', 'mesec, 1–12'), i => calM(i).m + 1),
      C('is_workday', 'bool', '', 1, L('a working day (no weekend, no holiday)', 'delovni dan (brez vikendov in praznikov)'), i => calWd().has(i)),
      C('fiscal_period', 'code', '', 0, L('the period finance reports in, if the fiscal year differs', 'obdobje, v katerem poroča finance, če se poslovno leto razlikuje'))
    ] });

  add('customer', { kind: 'dim', step: 1, name: L('Customers', 'Kupci'),
    grain: L('one row per buying account: the level at which you sell, invoice and assign a seller', 'ena vrstica na kupca: raven, na kateri prodajate, izdajate račune in določite prodajalca'),
    why: L('Segment, size and the wallet estimate turn revenue into share of wallet, at-risk lists and territories. Without them every customer looks the same.', 'Segment, velikost in ocena denarnice spremenijo prihodek v delež denarnice, sezname ogroženih kupcev in teritorije. Brez njih so vsi kupci videti enaki.'),
    source: L('customer master data in the ERP or CRM', 'matični podatki o kupcih v ERP ali CRM'),
    n: () => D.customers.length,
    cols: [
      C('customer_id', 'int', 'pk', 1, L('stable ID, never reused', 'stalni ID, ki se ne uporabi znova'), i => i),
      C('customer_code', 'code', '', 0, L('the number in the source system', 'številka v izvornem sistemu'), i => custOf(i).code),
      C('name', 'text', '', 1, L('registered name', 'uradno ime'), i => custOf(i).name),
      C('parent_id', 'int', 'fk:customer', 0, L('group the account belongs to, for key-account views', 'skupina, ki ji kupec pripada, za pogled ključnih kupcev'), null, { line: false }),
      C('segment', 'code', '', 1, L('industry or use case, from a short fixed list', 'panoga ali namen uporabe s kratkega stalnega seznama'), i => segLab(custOf(i))),
      C('size_class', 'code', '', 1, L('size class, e.g. by employees or yearly spend', 'velikostni razred, npr. po zaposlenih ali letni porabi'), i => lab('size.' + custOf(i).size, custOf(i).size)),
      C('size_driver_value', 'num', '', 1, L('the measure that drives potential: employees, vehicles, installed units', 'mera, ki poganja potencial: zaposleni, vozila, nameščene enote'), i => P() === 'projects' ? custOf(i).units : custOf(i).X),
      C('wallet_estimate', 'money', '', 1, L('estimated yearly spend in your categories, from all suppliers', 'ocenjena letna poraba v vaših kategorijah pri vseh dobaviteljih'), i => custOf(i).potential || null, { only: ['distribution', 'saas'] }),
      C('territory_id', 'int', 'fk:territory', 1, L('sales area the customer sits in', 'prodajno območje, v katerem je kupec'), i => custOf(i).region),
      C('branch_id', 'int', 'fk:branch', 0, L('nearest branch', 'najbližja poslovalnica'), i => nz(custOf(i).branch), { only: ['distribution'] }),
      C('acquired_date', 'date', '', 1, L('first order or contract', 'prvo naročilo ali pogodba'), i => mIso(custOf(i).acquired)),
      C('lost_date', 'date', '', 0, L('date the customer was declared lost; empty while active', 'datum, ko je kupec razglašen za izgubljenega; prazno, dokler je aktiven'), i => mIso(custOf(i).churned)),
      C('lost_reason', 'code', '', 0, L('why, from a short fixed list', 'zakaj, s kratkega stalnega seznama'), i => custOf(i).churnCause ? lab('cause.' + custOf(i).churnCause, custOf(i).churnCause) : null),
      C('payment_days', 'int', '', 0, L('agreed payment terms in days', 'dogovorjeni plačilni rok v dneh'), i => custOf(i).payDays, { only: ['distribution'] })
    ] });

  add('customer_owner', { kind: 'hist', step: 2, name: L('Customer owners (history)', 'Pristojnosti za kupce (zgodovina)'),
    grain: L('one row per customer, role and period: who was responsible from when to when', 'ena vrstica na kupca, vlogo in obdobje: kdo je bil pristojen od kdaj do kdaj'),
    why: L('Territories change and sellers leave. With history, revenue is credited to whoever carried the customer at the time, and you can measure what a vacant territory costs.', 'Teritoriji se spreminjajo, prodajalci odhajajo. Z zgodovino gre prihodek tistemu, ki je takrat skrbel za kupca, in lahko izmerite, koliko stane nezaseden teritorij.'),
    source: L('CRM, keeping every change instead of overwriting the owner', 'CRM, ki hrani vsako spremembo, namesto da prepiše pristojnega'),
    demoNote: L('The demo keeps the current and the original owner, without dates.', 'Demo hrani trenutnega in prvotnega pristojnega, brez datumov.'),
    n: () => owners().length,
    cols: [
      C('customer_id', 'int', 'pk fk:customer', 1, L('the customer', 'kupec'), i => owners()[i].c),
      C('employee_id', 'int', 'fk:employee', 1, L('the responsible person', 'pristojna oseba'), i => owners()[i].e),
      C('role', 'code', 'pk', 1, L('owner, key account manager, customer success, service', 'pristojni prodajalec, skrbnik ključnega kupca, skrbnik uspeha, servis'), i => owners()[i].role),
      C('valid_from', 'date', 'pk', 1, L('start of the responsibility', 'začetek pristojnosti')),
      C('valid_to', 'date', '', 0, L('end; empty while current', 'konec; prazno, dokler velja'))
    ] });

  add('product', { kind: 'dim', step: 1, name: L('Products', 'Izdelki'),
    grain: L('one row per sellable item: article, plan, add-on or service', 'ena vrstica na prodajno postavko: artikel, paket, dodatek ali storitev'),
    why: L('The category tree carries the mix effect, tiers and cross-selling; standard cost is the fallback when a line has no cost.', 'Drevo skupin nosi učinek sestave, ravni in navzkrižno prodajo; standardni strošek je rezerva, kadar postavka nima stroška.'),
    source: L('item master in the ERP', 'šifrant artiklov v ERP'),
    n: () => D.products.length,
    cols: [
      C('product_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('product_code', 'code', '', 1, L('article number in the source system', 'šifra artikla v izvornem sistemu'), i => D.products[i].name),
      C('subcategory', 'code', '', 1, L('lowest level of the category tree', 'najnižja raven drevesa skupin'), i => { const s = D.subs[D.products[i].sub]; return s ? lab('sub.' + s.key, s.key) : null; }),
      C('category', 'code', '', 1, L('top level of the category tree', 'najvišja raven drevesa skupin'), i => { const c = D.cats[D.products[i].cat]; return c ? lab('cat.' + P() + '.' + c.key, c.key) : null; }),
      C('tier', 'int', '', 0, L('good / better / best level, 1–3', 'raven dobro / boljše / najboljše, 1–3'), i => D.products[i].tier + 1),
      C('is_consumable', 'bool', '', 0, L('bought again and again, as opposed to once', 'kupuje se znova in znova, ne enkrat'), i => D.products[i].consumable),
      C('launch_date', 'date', '', 0, L('first day on sale', 'prvi prodajni dan'), i => mIso(D.products[i].launch)),
      C('standard_cost', 'money', '', 0, L('cost per unit used when a line has none', 'strošek na enoto, kadar ga postavka nima'), i => D.products[i].cost)
    ] });

  add('price_list', { kind: 'hist', step: 4, name: L('List prices (history)', 'Cenik (zgodovina)'),
    grain: L('one row per product and validity period', 'ena vrstica na izdelek in obdobje veljavnosti'),
    why: L('To tell a price increase from a shift in mix, and to simulate the next increase, you need the list price that was valid on the day.', 'Da ločite dvig cen od spremembe sestave in simulirate naslednji dvig, potrebujete cenikovno ceno, ki je veljala tisti dan.'),
    source: L('pricing in the ERP', 'ceniki v ERP'),
    n: () => prices().length,
    cols: [
      C('product_id', 'int', 'pk fk:product', 1, L('the product', 'izdelek'), i => prices()[i].p),
      C('valid_from', 'date', 'pk', 1, L('first day of the price', 'prvi dan cene'), i => mIso(prices()[i].from)),
      C('valid_to', 'date', '', 0, L('last day; empty while valid', 'zadnji dan; prazno, dokler velja'), i => prices()[i].to == null ? null : mIso(prices()[i].to + 1)),
      C('list_price', 'money', '', 1, L('price per unit before any discount', 'cena na enoto pred popusti'), i => prices()[i].list),
      C('price_list_code', 'code', '', 0, L('which list, if there are several (e.g. general, key accounts)', 'kateri cenik, če jih je več (npr. splošni, ključni kupci)'))
    ] });

  add('employee', { kind: 'dim', step: 2, name: L('Sellers and roles', 'Prodajalci in vloge'),
    grain: L('one row per person and role; a change of role starts a new row', 'ena vrstica na osebo in vlogo; sprememba vloge odpre novo vrstico'),
    why: L('Capacity, ramp-up, cost of selling and quotas are all counted per person. The manager link builds the team tree.', 'Zmogljivost, uvajanje, strošek prodaje in kvote se štejejo na osebo. Povezava na vodjo zgradi drevo ekipe.'),
    source: L('HR or payroll, with the sales role added', 'kadrovska evidenca ali plače z dodano prodajno vlogo'),
    n: () => D.reps.length,
    cols: [
      C('employee_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('name', 'text', '', 1, L('full name', 'ime in priimek'), i => D.reps[i].name),
      C('role', 'code', '', 1, L('field, inside, key account, new business, customer success, service, manager', 'terenski, notranji, ključni kupci, nove stranke, uspeh kupcev, servis, vodja'), i => lab('role.' + D.reps[i].role, D.reps[i].role)),
      C('manager_id', 'int', 'fk:employee', 0, L('the person they report to', 'nadrejeni'), i => D.reps[i].manager == null ? null : D.reps[i].manager, { line: false }),
      C('territory_id', 'int', 'fk:territory', 1, L('home territory', 'matično območje'), i => D.reps[i].region == null ? null : D.reps[i].region),
      C('hired_date', 'date', '', 1, L('start in this role', 'začetek v tej vlogi'), i => mIso(D.reps[i].hired)),
      C('left_date', 'date', '', 0, L('end; empty while active', 'konec; prazno, dokler je aktiven'), i => mIso(D.reps[i].left)),
      C('replaces_id', 'int', 'fk:employee', 0, L('the person whose territory they took over', 'oseba, katere teritorij je prevzel'), i => D.reps[i].replaces == null ? null : D.reps[i].replaces, { line: false }),
      C('fte', 'num', '', 0, L('share of a full-time job', 'delež polnega delovnega časa'))
    ] });

  add('territory', { kind: 'dim', step: 2, name: L('Territories', 'Prodajna območja'),
    grain: L('one row per sales area', 'ena vrstica na prodajno območje'),
    why: L('The number of businesses in the area is the market you could reach; with travel conditions it balances the territories.', 'Število podjetij na območju je trg, ki ga lahko dosežete; skupaj s pogoji za pot uravnoteži teritorije.'),
    source: L('your own definition, with business counts from a public business register', 'lastna opredelitev, število podjetij iz javnega poslovnega registra'),
    n: () => D.regions.length,
    cols: [
      C('territory_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('name', 'text', '', 1, L('name of the area', 'ime območja'), i => D.regions[i].name),
      C('businesses_in_area', 'int', '', 1, L('number of businesses that could buy: the reachable market', 'število podjetij, ki bi lahko kupovala: dosegljivi trg'), i => D.regions[i].businesses),
      C('travel_factor', 'num', '', 0, L('how hard travel is (terrain, traffic), 0–1', 'kako zahtevna je pot (teren, promet), 0–1'), i => D.regions[i].terrain),
      C('is_metro', 'bool', '', 0, L('a city area', 'mestno območje'), i => D.regions[i].metro),
      C('parent_region', 'code', '', 0, L('the larger region, if territories are grouped', 'večja regija, če so teritoriji združeni'))
    ] });

  add('branch', { kind: 'dim', step: 2, presets: ['distribution'], name: L('Branches', 'Poslovalnice'),
    grain: L('one row per branch or pick-up point', 'ena vrstica na poslovalnico ali prevzemno mesto'),
    why: L('Sales at the counter are a channel of their own, and the distance to the nearest branch explains part of the order pattern.', 'Prodaja na prodajnem mestu je svoj kanal, razdalja do najbližje poslovalnice pa pojasni del vzorca naročanja.'),
    source: L('the ERP', 'ERP'),
    n: () => D.branches.length,
    cols: [
      C('branch_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('name', 'text', '', 1, L('name of the branch', 'ime poslovalnice'), i => D.branches[i].name),
      C('territory_id', 'int', 'fk:territory', 1, L('area it sits in', 'območje, v katerem je'), i => D.branches[i].region),
      C('latitude', 'num', '', 0, L('location, for distances', 'lokacija za izračun razdalj')),
      C('longitude', 'num', '', 0, L('location, for distances', 'lokacija za izračun razdalj'))
    ] });

  add('channel', { kind: 'dim', step: 2, name: L('Channels', 'Kanali'),
    grain: L('one row per way of ordering', 'ena vrstica na način naročanja'),
    why: L('Handling an order costs ten times more after a visit than online; cost to serve and channel credit start here.', 'Obdelava naročila po obisku stane desetkrat več kot spletna; strošek oskrbe in pravila zasluge se začnejo tukaj.'),
    source: L('your own short list; handling cost per order from finance', 'lasten kratek seznam; strošek obdelave naročila od financ'),
    n: () => D.channels.length,
    cols: [
      C('channel_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('name', 'text', '', 1, L('name of the channel', 'ime kanala'), i => lab('chan.' + P() + '.' + D.channels[i], D.channels[i])),
      C('channel_type', 'code', '', 1, L('personal, remote, digital or partner', 'osebni, na daljavo, digitalni ali partnerski'), i => chanType[D.channels[i]] || null),
      C('cost_per_order', 'money', '', 0, L('cost of handling one order in this channel', 'strošek obdelave enega naročila v tem kanalu'), i => { const m = State.a('cChan'); return m && m[D.channels[i]] != null ? m[D.channels[i]] : null; })
    ] });

  const Ln = () => D.lines;
  add('sales_line', { kind: 'fact', step: 1, name: L('Sales lines', 'Postavke prodaje'),
    grain: L('one invoice or order line: one product for one customer on one day', 'ena postavka računa ali naročila: en izdelek za enega kupca na en dan'),
    why: L('The heart of the model. With list amount, net amount and cost on every line, revenue splits into price, volume and mix, discounts become visible and margin is known for every customer.', 'Srce modela. S cenikovnim zneskom, neto zneskom in stroškom na vsaki postavki se prihodek razdeli na ceno, količino in sestavo, popusti postanejo vidni, marža pa je znana za vsakega kupca.'),
    source: L('invoicing or the ERP', 'fakturiranje ali ERP'),
    n: () => Ln().n,
    cols: [
      C('line_id', 'int', 'pk', 1, L('stable ID of the line', 'stalni ID postavke'), i => i),
      C('order_id', 'code', '', 1, L('the order or invoice the line belongs to; counts orders', 'naročilo ali račun, ki mu postavka pripada; šteje naročila'), i => Ln().ord[i]),
      C('invoice_date', 'date', 'fk:calendar', 1, L('day of the invoice (or delivery, but always the same one)', 'dan računa (ali dobave, a vedno istega)'), i => iso(Ln().day[i])),
      C('customer_id', 'int', 'fk:customer', 1, L('who bought', 'kdo je kupil'), i => Ln().cust[i]),
      C('product_id', 'int', 'fk:product', 1, L('what was bought', 'kaj je kupil'), i => Ln().prod[i]),
      C('channel_id', 'int', 'fk:channel', 1, L('how it was ordered', 'kako je naročil'), i => Ln().chan[i]),
      C('seller_id', 'int', 'fk:employee', 1, L('seller credited at the time of sale', 'prodajalec, ki mu je prodaja pripisana ob nakupu'), i => nz(Ln().rep[i])),
      C('branch_id', 'int', 'fk:branch', 0, L('branch that served the order', 'poslovalnica, ki je izvedla naročilo'), i => nz(Ln().branch[i]), { only: ['distribution'] }),
      C('quantity', 'num', '', 1, L('units, seats or hours', 'enote, licence ali ure'), i => Ln().qty[i]),
      C('list_amount', 'money', '', 1, L('quantity × list price valid that day', 'količina × cenikovna cena tistega dne'), i => Ln().list[i]),
      C('net_amount', 'money', '', 1, L('invoiced amount after all discounts', 'zaračunani znesek po vseh popustih'), i => Ln().net[i]),
      C('cost_amount', 'money', '', 1, L('cost of goods for the line', 'nabavna vrednost postavke'), i => Ln().cost[i]),
      C('is_promotion', 'bool', '', 0, L('sold in a promotion', 'prodano v akciji'), i => !!Ln().promo[i]),
      C('line_type', 'code', '', 1, L('run-rate, project, service, return', 'tekoči posel, projekt, servis, vračilo'), i => KIND[Ln().kind[i]] || null)
    ] });

  const Ac = () => D.activities;
  add('activity', { kind: 'fact', step: 3, name: L('Activities', 'Aktivnosti'),
    grain: L('one contact: a visit, call, meeting or online session of one person with one customer or prospect on one day', 'en stik: obisk, klic, sestanek ali spletni sestanek ene osebe z enim kupcem ali potencialnim kupcem na en dan'),
    why: L('Visits are the main input of field sales. Only recorded visits let you measure how customers respond and plan the visit rhythm.', 'Obiski so glavni vložek terenske prodaje. Le zabeleženi obiski omogočijo, da izmerite odziv kupcev in načrtujete ritem obiskov.'),
    source: L('the CRM', 'CRM'),
    demoNote: L('The demo keeps monthly counts per customer, person and type; the recipe asks for one row per contact.', 'Demo hrani mesečna števila na kupca, osebo in vrsto; recept zahteva eno vrstico na stik.'),
    n: () => Ac().n,
    cols: [
      C('activity_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('activity_date', 'date', 'fk:calendar', 1, L('day of the contact', 'dan stika'), i => mIso(Ac().month[i])),
      C('employee_id', 'int', 'fk:employee', 1, L('who made the contact', 'kdo je vzpostavil stik'), i => Ac().rep[i]),
      C('customer_id', 'int', 'fk:customer', 0, L('the customer; empty for a prospect', 'kupec; prazno za potencialnega kupca'), i => nz(Ac().cust[i])),
      C('activity_type', 'code', '', 1, L('visit, call, meeting, online session', 'obisk, klic, sestanek, spletni sestanek'), i => (ACT[P()] || [])[Ac().type[i]] || null),
      C('duration_min', 'int', '', 0, L('minutes, including travel for visits', 'minute, pri obiskih s potjo vred')),
      C('outcome', 'code', '', 0, L('order, quote, follow-up, nothing', 'naročilo, ponudba, nadaljevanje, nič'))
    ] });

  add('opportunity', { kind: 'fact', step: 3, name: L('Opportunities', 'Priložnosti'),
    grain: L('one row per deal, from first contact to won or lost', 'ena vrstica na posel, od prvega stika do dobljenega ali izgubljenega'),
    why: L('Pipeline, win rate, deal size and cycle time come from here; the lost reason tells you what to fix.', 'Od tod pridejo lijak, delež dobljenih, velikost posla in trajanje cikla; razlog izgube pove, kaj popraviti.'),
    source: L('the CRM', 'CRM'),
    n: () => D.opps.length,
    cols: [
      C('opportunity_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('customer_id', 'int', 'fk:customer', 0, L('the customer; empty for a new prospect until won', 'kupec; prazno za novega kupca, dokler posel ni dobljen'), i => D.opps[i].cust == null ? null : D.opps[i].cust),
      C('owner_id', 'int', 'fk:employee', 1, L('the seller who owns the deal', 'prodajalec, ki vodi posel'), i => D.opps[i].rep == null ? null : D.opps[i].rep),
      C('opportunity_type', 'code', '', 1, L('new customer, expansion, renewal, project, tender', 'nov kupec, širitev, obnova, projekt, razpis'), i => lab('opp.' + D.opps[i].type, D.opps[i].type)),
      C('amount', 'money', '', 1, L('expected value of the deal', 'pričakovana vrednost posla'), i => D.opps[i].value),
      C('created_date', 'date', 'fk:calendar', 1, L('day the deal was opened', 'dan odprtja posla'), i => mIso(Math.max(0, D.opps[i].created))),
      C('stage', 'code', '', 0, L('current stage while open', 'trenutna faza, dokler je odprt'), i => D.opps[i].stage ? lab('stage.' + D.opps[i].stage, D.opps[i].stage) : null),
      C('probability', 'pct', '', 0, L('chance of winning, by stage or by the seller', 'verjetnost uspeha po fazi ali po oceni prodajalca'), i => D.opps[i].prob),
      C('expected_close_date', 'date', 'fk:calendar', 1, L('when it should close', 'kdaj naj bi se zaključil'), i => mIso(Math.min(36, D.opps[i].expClose)), { line: false }),
      C('status', 'code', '', 1, L('open, won or lost', 'odprt, dobljen ali izgubljen'), i => D.opps[i].status),
      C('closed_date', 'date', 'fk:calendar', 0, L('day it was won or lost', 'dan, ko je bil dobljen ali izgubljen'), i => mIso(D.opps[i].closed), { line: false }),
      C('lost_reason', 'code', '', 0, L('why it was lost, from a short fixed list', 'zakaj je bil izgubljen, s kratkega stalnega seznama'), i => D.opps[i].lostReason ? lab('cause.' + D.opps[i].lostReason, D.opps[i].lostReason) : null),
      C('discount', 'pct', '', 0, L('discount offered', 'ponujeni popust'), i => D.opps[i].discount)
    ] });

  add('opportunity_history', { kind: 'hist', step: 3, name: L('Opportunity snapshots', 'Posnetki priložnosti'),
    grain: L('one row per deal and change (or per deal and week)', 'ena vrstica na posel in spremembo (ali na posel in teden)'),
    why: L('Today’s pipeline is not the pipeline you saw then. Without snapshots you cannot test last quarter’s forecast or catch deals that keep slipping.', 'Današnji lijak ni lijak, ki ste ga videli takrat. Brez posnetkov ne morete preveriti napovedi prejšnjega četrtletja ali ujeti poslov, ki se stalno zamikajo.'),
    source: L('the CRM’s change history, or a weekly copy', 'zgodovina sprememb v CRM ali tedenska kopija'),
    demoNote: L('Not kept in the demo; chapter 9 tests the forecast on revenue history instead.', 'Demo jih ne hrani; 9. poglavje napoved preverja na zgodovini prihodka.'),
    n: () => 0,
    cols: [
      C('opportunity_id', 'int', 'pk fk:opportunity', 1, L('the deal', 'posel')),
      C('snapshot_date', 'date', 'pk fk:calendar', 1, L('day of the change or of the weekly copy', 'dan spremembe ali tedenske kopije')),
      C('stage', 'code', '', 1, L('stage on that day', 'faza tistega dne')),
      C('amount', 'money', '', 1, L('value on that day', 'vrednost tistega dne')),
      C('probability', 'pct', '', 0, L('probability on that day', 'verjetnost tistega dne')),
      C('expected_close_date', 'date', '', 1, L('close date expected on that day', 'datum zaključka, pričakovan tistega dne'))
    ] });

  add('target', { kind: 'fact', step: 3, name: L('Targets and plans', 'Cilji in plani'),
    grain: L('one row per month, level, member and version (budget, forecast)', 'ena vrstica na mesec, raven, člana in različico (proračun, napoved)'),
    why: L('Attainment, the bridge to plan and quota fairness all compare actuals with the plan at the same grain.', 'Doseganje cilja, most do plana in pravičnost kvot primerjajo dejansko stanje s planom na isti ravni.'),
    source: L('the planning sheet or budgeting tool', 'planska preglednica ali orodje za proračun'),
    n: () => targets().length,
    cols: [
      C('month_start', 'date', 'pk fk:calendar', 1, L('first day of the month', 'prvi dan meseca'), i => mIso(targets()[i].m)),
      C('level', 'code', 'pk', 1, L('company, seller, territory, category or channel', 'podjetje, prodajalec, območje, skupina ali kanal'), i => targets()[i].level),
      C('member_id', 'int', 'pk fk:employee', 1, L('ID at that level (a seller, a territory …); 0 for the company', 'ID na tej ravni (prodajalec, območje …); 0 za podjetje'), i => targets()[i].id == null ? 0 : targets()[i].id, { poly: true }),
      C('version', 'code', 'pk', 1, L('budget, forecast, stretch', 'proračun, napoved, raztegnjeni cilj'), () => 'budget'),
      C('amount', 'money', '', 1, L('planned revenue', 'planirani prihodek'), i => targets()[i].v)
    ] });

  add('event_log', { kind: 'fact', step: 4, name: L('Event log', 'Dnevnik dogodkov'),
    grain: L('one row per dated change that could move the numbers', 'ena vrstica na datirano spremembo, ki bi lahko premaknila številke'),
    why: L('Every natural experiment starts with “what changed, when and for whom”: a price increase, a launch, a reorganisation, a seller leaving, a supply problem. Without a log the story is lost a year later.', 'Vsak naravni poskus se začne z »kaj se je spremenilo, kdaj in za koga«: dvig cen, lansiranje, reorganizacija, odhod prodajalca, težave z dobavo. Brez dnevnika se zgodba čez leto izgubi.'),
    source: L('kept by hand in a shared sheet: date, type, scope, description', 'ročno v skupni preglednici: datum, vrsta, obseg, opis'),
    n: () => D.events.length,
    cols: [
      C('event_id', 'int', 'pk', 1, L('stable ID', 'stalni ID'), i => i),
      C('event_date', 'date', 'fk:calendar', 1, L('day the change took effect', 'dan, ko je sprememba začela veljati'), i => mIso(D.events[i].month)),
      C('event_type', 'code', '', 1, L('price, launch, programme, people, supply, cost', 'cena, lansiranje, program, ljudje, dobava, stroški'), i => D.events[i].type),
      C('scope', 'code', '', 1, L('company, territory, seller, customer group or product group', 'podjetje, območje, prodajalec, skupina kupcev ali izdelkov'), i => { const v = D.events[i].vars || {}; return v.rep != null ? 'seller' : v.region != null ? 'territory' : 'company'; }),
      C('scope_id', 'int', '', 0, L('ID within the scope', 'ID znotraj obsega'), i => { const v = D.events[i].vars || {}; return v.rep != null ? v.rep : v.region != null ? v.region : null; }),
      C('magnitude', 'num', '', 0, L('size of the change, e.g. +3.5 for a price increase in %', 'velikost spremembe, npr. +3,5 za dvig cen v %'), i => { const v = D.events[i].vars || {}; return v.pct != null ? v.pct : null; }),
      C('description', 'text', '', 0, L('one sentence in plain words', 'en stavek z navadnimi besedami'), i => { const e = D.events[i], v = Object.assign({}, e.vars || {}); if (v.rep != null && D.reps[v.rep]) v.rep = D.reps[v.rep].name; if (v.region != null && D.regions[v.region]) v.region = D.regions[v.region].name; return I18N.t(e.key, v); })
    ] });

  add('programme_membership', { kind: 'hist', step: 4, name: L('Programme membership', 'Vključenost v programe'),
    grain: L('one row per customer, programme and start date', 'ena vrstica na kupca, program in datum začetka'),
    why: L('Start dates make before-and-after comparisons and difference in differences possible. A yes/no flag does not.', 'Datumi začetka omogočijo primerjavo pred in po ter razliko razlik. Oznaka da/ne tega ne omogoča.'),
    source: L('the ERP or CRM; often a spreadsheet at first', 'ERP ali CRM; na začetku pogosto preglednica'),
    n: () => progs().length,
    cols: [
      C('customer_id', 'int', 'pk fk:customer', 1, L('the customer', 'kupec'), i => progs()[i].c),
      C('programme', 'code', 'pk', 1, L('automatic replenishment, online ordering, service contract, self-serve …', 'samodejna oskrba, spletno naročanje, servisna pogodba, samopostrežba …'), i => progs()[i].name),
      C('start_date', 'date', 'pk fk:calendar', 1, L('day the customer joined', 'dan vključitve'), i => mIso(progs()[i].from)),
      C('end_date', 'date', '', 0, L('day the customer left; empty while active', 'dan izstopa; prazno, dokler je vključen'))
    ] });

  add('subscription_month', { kind: 'fact', step: 1, presets: ['saas'], name: L('Subscriptions by month', 'Naročnine po mesecih'),
    grain: L('one row per customer and month: plan, seats, monthly recurring revenue, usage', 'ena vrstica na kupca in mesec: paket, licence, mesečni ponavljajoči prihodek, uporaba'),
    why: L('The ARR bridge, net revenue retention and the usage-based risk score are all comparisons of one month with another.', 'Most ARR, neto zadržani prihodek in ocena tveganja iz uporabe so vsi primerjava enega meseca z drugim.'),
    source: L('the billing system and product usage data', 'sistem za obračun naročnin in podatki o uporabi'),
    demoNote: L('The demo keeps revenue and usage for every month, plan and seats only for the latest month.', 'Demo hrani prihodek in uporabo za vsak mesec, paket in licence pa le za zadnji mesec.'),
    n: () => subMonths().length,
    cols: [
      C('customer_id', 'int', 'pk fk:customer', 1, L('the customer', 'kupec'), i => subMonths()[i].c),
      C('month_start', 'date', 'pk fk:calendar', 1, L('first day of the month', 'prvi dan meseca'), i => mIso(subMonths()[i].m)),
      C('plan_id', 'int', 'fk:product', 1, L('the plan', 'paket'), i => { const r = subMonths()[i]; return r.m === 35 ? D.customers[r.c].plan : null; }, { demo: 'part' }),
      C('seats', 'int', '', 1, L('paid seats', 'plačane licence'), i => { const r = subMonths()[i]; return r.m === 35 ? D.customers[r.c].seats : null; }, { demo: 'part' }),
      C('mrr', 'money', '', 1, L('monthly recurring revenue', 'mesečni ponavljajoči prihodek'), i => subMonths()[i].mrr),
      C('active_user_share', 'pct', '', 1, L('share of seats used in the month', 'delež licenc, uporabljenih v mesecu'), i => subMonths()[i].u),
      C('renewal_date', 'date', '', 0, L('next renewal for annual contracts', 'naslednja obnova pri letnih pogodbah'), i => { const r = subMonths()[i], c = D.customers[r.c]; return r.m === 35 && c.renewalDate != null ? mIso(c.renewalDate) : null; }, { demo: 'part' })
    ] });

  add('installed_unit', { kind: 'dim', step: 2, presets: ['projects'], name: L('Installed base', 'Nameščena baza'),
    grain: L('one row per machine or system installed at a customer', 'ena vrstica na stroj ali sistem, nameščen pri kupcu'),
    why: L('Service revenue, replacement timing and the value of the base all count units, their age and operating hours.', 'Prihodek servisa, čas zamenjave in vrednost baze štejejo enote, njihovo starost in obratovalne ure.'),
    source: L('the service or field-service system', 'servisni sistem'),
    n: () => D.base ? D.base.length : 0,
    cols: [
      C('unit_id', 'int', 'pk', 1, L('stable ID, or the serial number', 'stalni ID ali serijska številka'), i => i),
      C('customer_id', 'int', 'fk:customer', 1, L('where it is installed', 'kje je nameščen'), i => D.base[i].cust),
      C('product_id', 'int', 'fk:product', 1, L('what it is', 'kaj je'), i => D.base[i].prod),
      C('installed_date', 'date', '', 1, L('day of installation', 'dan namestitve'), i => mIso(D.base[i].installed)),
      C('operating_hours', 'int', '', 0, L('hours run so far', 'dosedanje obratovalne ure'), i => D.base[i].hours),
      C('replacement_due', 'date', '', 0, L('expected end of life', 'pričakovani konec življenjske dobe'))
    ] });

  // ---------------- tables the Sales Ops App reads beyond the core (managers' calls, the nightly load and its tests, decisions)
  const calls = () => cache('calls', () => { const F_ = D.mgrForecast, r = []; if (!F_) return r; F_.managers.forEach((id, g) => { for (let m = 24; m <= 35; m++) { const v = F_.forecast[g * 36 + m]; if (v > 0) r.push({ e: id, m, v }); } }); return r; });
  add('forecast_call', { kind: 'fact', step: 3, name: L('Forecast calls', 'Napovedi vodij'),
    grain: L('one row per manager, month and call', 'ena vrstica na vodjo, mesec in napoved'),
    why: L('The forecast a manager commits to is a number like any other: keep it, and the accuracy of every manager can be measured against what happened.', 'Napoved, za katero se vodja zaveže, je številka kot vsaka druga: shrani jo, pa lahko natančnost vsakega vodje izmeriš proti temu, kar se je zgodilo.'),
    source: L('the CRM forecast screen or the monthly forecast sheet', 'zaslon napovedi v CRM ali mesečna preglednica napovedi'),
    n: () => calls().length,
    cols: [
      C('employee_id', 'int', 'pk fk:employee', 1, L('the manager who made the call', 'vodja, ki je dal napoved'), i => calls()[i].e),
      C('month_start', 'date', 'pk fk:calendar', 1, L('the month the call is for', 'mesec, za katerega je napoved'), i => mIso(calls()[i].m)),
      C('version', 'code', 'pk', 1, L('call, best case, commit', 'napoved, najboljši primer, zaveza'), () => 'call'),
      C('amount', 'money', '', 1, L('revenue the manager expects for the month', 'prihodek, ki ga vodja pričakuje v mesecu'), i => calls()[i].v),
      C('submitted_date', 'date', '', 0, L('day the call was made', 'dan, ko je bila napoved dana'), i => mIso(calls()[i].m - 1))
    ] });
  const runs = () => cache('runs', () => SO.pipeRuns ? SO.pipeRuns().days.filter(d => d.work) : []);
  const clk = h => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  add('load_run', { kind: 'fact', step: 2, name: L('Load runs', 'Zagoni nalaganja'),
    grain: L('one row per nightly run', 'ena vrstica na nočni zagon'),
    why: L('Freshness is a service level: every report shows when its data was loaded, and the morning meeting knows whether to trust it.', 'Svežina je raven storitve: vsako poročilo pokaže, kdaj so bili njegovi podatki naloženi, in jutranji sestanek ve, ali jim lahko zaupa.'),
    source: L('the orchestrator’s run log', 'dnevnik zagonov orkestratorja'),
    n: () => runs().length,
    cols: [
      C('run_date', 'date', 'pk fk:calendar', 1, L('night of the run', 'noč zagona'), i => runs()[i].date.toISOString().slice(0, 10)),
      C('finished_at', 'text', '', 1, L('time the data was ready', 'ura, ko so bili podatki pripravljeni'), i => runs()[i].end == null ? null : clk(runs()[i].end)),
      C('status', 'code', '', 1, L('on time, late or failed', 'pravočasno, pozno ali neuspešno'), i => runs()[i].status),
      C('failed_step', 'code', '', 0, L('step that failed, if any', 'korak, ki ni uspel, če je kateri'), i => runs()[i].failAt || null),
      C('rows_loaded', 'int', '', 0, L('rows read into staging', 'vrstice, prebrane v vmesno plast'), i => runs()[i].rows)
    ] });
  add('quality_result', { kind: 'fact', step: 2, name: L('Data test results', 'Rezultati testov podatkov'),
    grain: L('one row per test and run', 'ena vrstica na test in zagon'),
    why: L('A test that is run but not stored cannot show a trend. Keeping the result of every test after every load is what turns quality into a number the data council can steer.', 'Testa, ki se izvede, a ne shrani, ni mogoče spremljati skozi čas. Šele shranjen rezultat vsakega testa po vsakem nalaganju naredi kakovost številko, ki jo svet za podatke lahko vodi.'),
    source: L('written by the pipeline after the test step', 'zapiše ga cevovod po koraku testov'),
    demoNote: L('Not kept in the demo; the Data page of the App runs the tests on today’s data.', 'Demo ga ne hrani; stran Podatki v aplikaciji teste izvede na današnjih podatkih.'),
    n: () => 0,
    cols: [
      C('run_date', 'date', 'pk fk:calendar', 1, L('night of the load', 'noč nalaganja')),
      C('test_id', 'code', 'pk', 1, L('the test, e.g. customer_has_owner', 'test, npr. customer_has_owner')),
      C('table_name', 'code', '', 1, L('table the test reads', 'tabela, ki jo test bere')),
      C('rows_checked', 'int', '', 1, L('rows checked', 'preverjene vrstice')),
      C('rows_failed', 'int', '', 1, L('rows that failed', 'vrstice, ki niso prestale')),
      C('passed', 'bool', '', 1, L('below the threshold agreed for the test', 'pod pragom, dogovorjenim za test'))
    ] });
  add('decision_log', { kind: 'fact', step: 4, name: L('Decision log', 'Dnevnik odločitev'),
    grain: L('one row per decision taken at a meeting of the rhythm', 'ena vrstica na odločitev s sestanka ritma'),
    why: L('The measure of analytics is the decisions it changed. A short log per meeting shows it after a quarter (chapter 20).', 'Merilo analitike so odločitve, ki jih je spremenila. Kratek dnevnik na sestanek to pokaže po četrtletju (pogl. 20).'),
    source: L('filled in at the weekly, monthly and quarterly meeting', 'izpolni se na tedenskem, mesečnem in četrtletnem sestanku'),
    demoNote: L('Not kept in the demo; the App shows an example filled from the agendas.', 'Demo ga ne hrani; aplikacija pokaže primer, izpolnjen iz dnevnih redov.'),
    n: () => 0,
    cols: [
      C('decision_id', 'int', 'pk', 1, L('stable ID', 'stalni ID')),
      C('meeting', 'code', '', 1, L('week, month or quarter', 'teden, mesec ali četrtletje')),
      C('decision_date', 'date', 'fk:calendar', 1, L('day of the meeting', 'dan sestanka')),
      C('numbers_showed', 'text', '', 1, L('what the numbers showed, in one sentence', 'kaj so pokazale številke, v enem stavku')),
      C('decision', 'text', '', 1, L('what was decided', 'kaj je bilo odločeno')),
      C('owner_id', 'int', 'fk:employee', 1, L('who owns it', 'kdo je lastnik')),
      C('review_date', 'date', 'fk:calendar', 1, L('when it is reviewed', 'kdaj se pregleda')),
      C('outcome', 'code', '', 0, L('done, not done, what happened', 'narejeno, ni narejeno, kaj se je zgodilo'))
    ] });

  // ------------------------------------------------------------ which tables every formula needs
  const AB = { cal: 'calendar', cu: 'customer', ow: 'customer_owner', pr: 'product', pl: 'price_list', em: 'employee', te: 'territory', br: 'branch', ch: 'channel', li: 'sales_line', ac: 'activity', op: 'opportunity', oh: 'opportunity_history', tg: 'target', ev: 'event_log', pg: 'programme_membership', su: 'subscription_month', iu: 'installed_unit' , fc: 'forecast_call', lr: 'load_run', qr: 'quality_result', dl: 'decision_log' };
  const FM = {};
  (`obj:li,cal csell:em,li,ch payroll:em travelCost:em,ac chanCost:li,ch profitSell:li,em,ch gm:li hReq:cu,ac hAvail:em util:em,ac growth:li,cal share: sdec: ` +
   `revId:li,cu,cal activeN:li,cu freq:li lpo:li vpl:li logDecomp:li,cu arrId:su,cu seatsPer:su arrPerSeat:su projId:op,li dealsWon:op avgDeal:op svcRev:li,iu bookings:op bucket:li,cu gmPct:li gmRate:li ` +
   `pvmP:li,pr pvmV:li pvmM:li,pr bridge:li,cu,pr arrBridge:su,cu nrr:su,cu grr:su,cu dealCount:op dealSize:op dealBridge:op,li svcPerUnit:li,iu ` +
   `gini:li,cu abc:li,cu wallet:cu,li sow:cu,li gap:cu,li atRisk:li,cu pAlive:li,cu usageRisk:su retention:li,cu clv:li,cu clvInf:li,cu rfm:li,cu ` +
   `nreps:cu,ac,em ramp:em neff:em rampLoss:em,li cVisit:em,ac response:ac,li,cu vStar:ac,li,cu contribV:ac,li omegaR:cu,te,ac hR:cu,te,ac cvOmega:cu,te,em,ow cvH:cu,te,em,ow disrupt:ow,cu,li cvRep:li,em,ow rampTime:em,li ` +
   `quota:tg,li,cu,ow quotaSum:tg corrAttPot:tg,li,cu,ow payout:tg,li,ow cos:em,li roiRep:em,li attain:tg,li,ow shareAtTarget:tg,li,em,ow ` +
   `leak:li breakEven:li priceRise:li,pl corridorFlag:li,cu,pr leakMoney:li priceReal:li ` +
   `fcst:li,cal season:li,cal workdays:cal bias:tg,li,oh,fc mape:li,cal pipeCov:op,tg velocity:op winRate:op cycleTime:op ` +
   `cts:li,ch,ac,cu contrib:li,ch,ac multiUplift:li,cu,ch rop:li,pr eoq:li,pr autoReplPayback:li,pg did:li,pg,cu ` +
   `dq:cu,li,em attrib:li,ow,ch ` +
   `planRev:li,tg lift:li,pr tierGM:li,pr clvBase:iu,li nrrGen:li,cu saveRate:li,cu,ac km:li,cu hazard:li,cu uShare:ac,em aboveExp:cu,li,te auc:li,cu tierMigration:li,pr,cu tau:li,ev,pg ` +
   `matStage: phaseDur: roadTotal: fcSkill:li,cal dupShare:cu matchRate:cu histShare:li,ow,cu loadTime:li,lr freshness:lr dqScore:cu,li,ow,qr qShare:cu manualHours: stake:li,cu,op,em rptUnused: defSpread:li,em pctShare:li,cu gmBridge:li,pr growthBridge:li,cu,tg`)
    .split(/\s+/).forEach(s => { const [id, list] = s.split(':'); FM[id] = list ? list.split(',').map(k => AB[k]) : []; });

  // which tables every view of the Sales Ops App reads (page/tab); shown in chapter 17 and under each App page
  const APPV = {};
  (`overview:li,tg,cal,cu customers/portfolio:li,cu,ow,em,te customers/abc:li,cu customers/risk:li,cu,ow,em,ac customers/flow:li,cu customers/space:li,cu,pr customers/renew:su,cu customers/list:li,cu,ow,em ` +
   `sellers:tg,li,ow,em,cu,ac fieldmap/map:cu,te,ow,em,li fieldmap/balance:cu,te,ow,em,ac fieldmap/capacity:em,ac,cu fieldmap/visits:ac,li,cu,em fieldmap/ramp:em,li ` +
   `revenue/bridge:li,cu,pr revenue/margin:li,pr,cu revenue/breakdown:li,cu,em,pr,te revenue/tree:li,cu forecast:li,cal,tg,fc ` +
   `deals/funnel:op,tg deals/aging:op,oh deals/winloss:op,cu,em deals/speed:op deals/list:op,cu,em ` +
   `prices:li,pl,pr,cu channels:li,ch,cu,ac,pg week:li,cu,op,ac month:li,cu,pr,tg quarter:tg,li,ow,em,cu year/bridge:li,cu,tg year/wizard:li,cu,em,ac,te,tg year/scenarios:li,cu,em,tg ` +
   `me:cu,li,op,ac,ow,em c360:cu,li,ac,op,ow,em,pr data/health:lr,qr data/tests:cu,li,ow,em,qr data/catalog: data/lineage:li,lr`)
    .split(/\s+/).forEach(s => { const [id, list] = s.split(':'); APPV[id] = list ? list.split(',').map(k => AB[k]) : []; });
  const DM = window.DM = {
    T, FM, APPV, iso, mIso,
    // App views that read a table
    appFeeds: id => Object.keys(APPV).filter(v => APPV[v].indexOf(id) >= 0),
    tables: () => T.filter(x => x.presets.indexOf(State.preset) >= 0),
    get: id => T.find(x => x.id === id),
    cols: tb => tb.cols.filter(c => !c.only || c.only.indexOf(State.preset) >= 0),
    // step of a table in the chosen industry: the subscription table is part of the core in SaaS
    step: tb => tb.step,
    fkTarget: c => { const m = /fk:([a-z_]+)/.exec(c.key || ''); return m ? m[1] : null; },
    isPk: c => /\bpk\b/.test(c.key || ''),
    // formulas that need this table (for the chosen industry)
    feeds: id => F.list.filter(f => f.presets.indexOf(State.preset) >= 0 && (FM[f.id] || []).indexOf(id) >= 0),
    // formulas that need data, and whether a set of tables opens them
    dataFormulas: () => F.list.filter(f => f.presets.indexOf(State.preset) >= 0 && FM[f.id] && FM[f.id].length),
    open: (f, have) => (FM[f.id] || []).every(k => have.has(k)),
    // check: every formula is mapped and every mapped table exists
    check: () => { const miss = F.list.filter(f => !FM[f.id]).map(f => f.id), bad = Object.keys(FM).filter(k => FM[k].some(x => !T.find(t => t.id === x))); return { ok: !miss.length && !bad.length, miss, bad }; }
  };
})();
