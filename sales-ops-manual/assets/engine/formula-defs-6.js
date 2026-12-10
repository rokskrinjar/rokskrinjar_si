/* Sales Ops Manual · formula definitions for Part II: chapter 13 (maturity model) and chapter 14 (roadmap). */
(function () {
  'use strict';
  const L = (en, sl) => ({ en, sl });
  const D_ = 'data', A_ = 'assumption';

  // ---------------- chapter 13 · maturity model
  F.add({ id: 'matStage', chapter: 13,
    name: L('Maturity stage of the company', 'Stopnja zrelosti podjetja'),
    plain: L('the typical level of the eleven dimensions, but never more than one level above the weakest part of the data floor', 'tipična stopnja enajstih dimenzij, a nikoli več kot eno stopnjo nad najšibkejšim delom podatkovnih temeljev'),
    tex: '@= = \\min\\left(@med,\\; @f + 1\\right)',
    explain: L('L_d is the level of dimension d from 1 to 5. F is the data floor: sources and master data, model and pipelines, governance and quality. The median, not the average, so one star dimension does not hide a weak one; the floor rule, because analytics cannot stand higher than the data under it.',
      'L_d je stopnja dimenzije d od 1 do 5. F so podatkovni temelji: viri in matični podatki, model in cevovodi, upravljanje in kakovost. Mediana in ne povprečje, da ena odlična dimenzija ne skrije šibke; pravilo temeljev, ker analitika ne more stati višje od podatkov pod njo.'),
    inputs: [{ k: 'med', sym: '\\lfloor \\operatorname{med}(L_d) \\rfloor', label: L('median level of the eleven dimensions, rounded down', 'mediana stopenj enajstih dimenzij, zaokrožena navzdol'), unit: 'int', src: A_ },
      { k: 'f', sym: '\\min_{d \\in F} L_d', label: L('lowest level on the data floor', 'najnižja stopnja v podatkovnih temeljih'), unit: 'int', src: A_ }],
    out: { sym: 'S', unit: 'int' }, calc: ({ med, f }) => Math.min(med, f + 1), sample: { med: 3, f: 1 } });

  // ---------------- chapter 14 · roadmap
  F.add({ id: 'phaseDur', chapter: 14,
    name: L('Length of a phase', 'Trajanje faze'),
    plain: L('typical length of the phase × size factor × share of the phase’s targets not yet reached', 'običajno trajanje faze × faktor velikosti × delež ciljev faze, ki še niso doseženi'),
    tex: '@= = @Tb \\cdot @s \\cdot \\frac{@no}{@n}',
    explain: L('Each phase brings a set of dimensions to a level. Targets you have already reached cost no time, so the same roadmap is shorter for a company that starts higher. Phase 0, the diagnosis, always runs in full.',
      'Vsaka faza pripelje skupino dimenzij na neko stopnjo. Cilji, ki jih že dosegaš, ne stanejo časa, zato je ista pot krajša za podjetje, ki začne višje. Faza 0, diagnoza, vedno teče v celoti.'),
    inputs: [{ k: 'Tb', sym: '\\bar T_k', label: L('typical length of the phase', 'običajno trajanje faze'), unit: 'months', src: A_ },
      { k: 's', sym: 's', label: L('size factor of the company', 'faktor velikosti podjetja'), unit: 'x', src: A_ },
      { k: 'no', sym: 'n_k^{open}', label: L('targets of the phase not yet reached', 'cilji faze, ki še niso doseženi'), unit: 'int', src: A_ },
      { k: 'n', sym: 'n_k', label: L('all targets of the phase', 'vsi cilji faze'), unit: 'int', src: A_ }],
    out: { sym: 'T_k', unit: 'months' }, calc: ({ Tb, s, no, n }) => n ? Tb * s * no / n : Tb * s, sample: { Tb: 5, s: 1, no: 4, n: 8 } });
  F.add({ id: 'roadTotal', chapter: 14,
    name: L('Length of the whole roadmap', 'Trajanje celotne poti'),
    plain: L('the six phases one after another', 'šest faz, ena za drugo'),
    tex: '@= = @t0 + @t1 + @t2 + @t3 + @t4 + @t5',
    explain: L('Phases follow each other because each one needs the result of the one before: no rhythm without one truth, no fair targets without the rhythm. Inside a phase the steps run in parallel.',
      'Faze si sledijo, ker vsaka potrebuje rezultat prejšnje: brez ene resnice ni ritma, brez ritma ni pravičnih ciljev. Znotraj faze koraki tečejo vzporedno.'),
    inputs: [0, 1, 2, 3, 4, 5].map(i => ({ k: 't' + i, sym: 'T_' + i, label: L('length of phase ' + i, 'trajanje faze ' + i), unit: 'months', src: A_ })),
    out: { sym: 'T', unit: 'months' }, calc: o => [0, 1, 2, 3, 4, 5].reduce((a, i) => a + (o['t' + i] || 0), 0), sample: { t0: 1.5, t1: 0, t2: 3.1, t3: 6, t4: 9, t5: 4.5 } });
  F.add({ id: 'fcSkill', chapter: 14,
    name: L('Forecast skill against a naive forecast', 'Spretnost napovedi proti naivni napovedi'),
    plain: L('one minus the forecast’s error ÷ the error of “same month last year”', 'ena minus napaka napovedi ÷ napaka napovedi »isti mesec lani«'),
    tex: '@= = 1 - \\frac{@Em}{@En}',
    explain: L('Above zero the forecast is worth its effort; at or below zero last year’s same month would have done as well. Measured on the last twelve months, the forecast made with data up to a year earlier.',
      'Nad nič je napoved vredna truda; pri nič ali manj bi bil enako dober lanski isti mesec. Merjeno na zadnjih dvanajstih mesecih, z napovedjo iz podatkov do leto prej.'),
    inputs: [{ k: 'Em', sym: '\\text{wMAPE}_{model}', label: L('weighted error of the forecast', 'tehtana napaka napovedi'), unit: 'pct', src: D_ },
      { k: 'En', sym: '\\text{wMAPE}_{naive}', label: L('weighted error of “same month last year”', 'tehtana napaka »isti mesec lani«'), unit: 'pct', src: D_ }],
    out: { sym: 'Skill', unit: 'pct' }, calc: ({ Em, En }) => En ? 1 - Em / En : 0, sample: { Em: .06, En: .09 } });

  // ---------------- chapter 16 · data sources and master data
  F.add({ id: 'dupShare', chapter: 16,
    name: L('Duplicate customer records', 'Podvojeni zapisi kupcev'),
    plain: L('CRM records that repeat a customer already there ÷ all CRM records', 'zapisi v CRM, ki ponovijo že obstoječega kupca ÷ vsi zapisi v CRM'),
    tex: '@= = \\frac{@d}{@n}',
    explain: L('A duplicate splits one customer’s history in two: half the visits on one record, half the orders on the other. Every count of customers, every share of wallet and every churn flag is wrong for that customer.', 'Dvojnik razcepi zgodovino enega kupca na dva dela: pol obiskov na enem zapisu, pol naročil na drugem. Vsako štetje kupcev, vsak delež denarnice in vsaka oznaka odliva je za tega kupca napačna.'),
    inputs: [{ k: 'd', sym: 'n_{dup}', label: L('duplicate records', 'podvojeni zapisi'), unit: 'int', src: D_ }, { k: 'n', sym: 'n_{CRM}', label: L('all customer records in the CRM', 'vsi zapisi kupcev v CRM'), unit: 'int', src: D_ }],
    out: { sym: 's_{dup}', unit: 'pct' }, calc: ({ d, n }) => n ? d / n : 0, sample: { d: 300, n: 6500 } });
  F.add({ id: 'matchRate', chapter: 16,
    name: L('Match rate', 'Delež ujemanja'),
    plain: L('CRM records matched to the system of record (by code or by name) ÷ all CRM records', 'zapisi v CRM, povezani s sistemom zapisa (po šifri ali imenu) ÷ vsi zapisi v CRM'),
    tex: '@= = \\frac{@e + @m}{@n}',
    explain: L('Rule 1 matches the same code. Rule 2 matches the same normalised name in the same region: lower case, no punctuation, no legal form. What neither rule matches waits in a review queue for a person.', 'Pravilo 1 poveže isto šifro. Pravilo 2 poveže isto normalizirano ime v isti regiji: male črke, brez ločil, brez pravne oblike. Kar ne poveže nobeno pravilo, čaka v vrsti za pregled.'),
    inputs: [{ k: 'e', sym: 'n_{code}', label: L('matched by code', 'povezani po šifri'), unit: 'int', src: D_ }, { k: 'm', sym: 'n_{name}', label: L('matched by normalised name', 'povezani po normaliziranem imenu'), unit: 'int', src: D_ }, { k: 'n', sym: 'n_{CRM}', label: L('all customer records in the CRM', 'vsi zapisi kupcev v CRM'), unit: 'int', src: D_ }],
    out: { sym: 'r_{match}', unit: 'pct' }, calc: ({ e, m, n }) => n ? (e + m) / n : 0, sample: { e: 6000, m: 400, n: 6500 } });
  F.add({ id: 'histShare', chapter: 16,
    name: L('Revenue that needs owner history', 'Prihodek, ki potrebuje zgodovino pristojnosti'),
    plain: L('revenue booked by a seller who no longer owns the customer ÷ all revenue', 'prihodek, ki ga je knjižil prodajalec, ki kupca nima več ÷ ves prihodek'),
    tex: '@= = \\frac{@x}{@R}',
    explain: L('If the CRM overwrites the owner instead of keeping the history, this revenue moves to today’s owner: targets, attainment and pay of the past are recalculated wrongly.', 'Če CRM pristojnega prepiše, namesto da hrani zgodovino, se ta prihodek preseli k današnjemu pristojnemu: cilji, doseganje in nagrade iz preteklosti se izračunajo narobe.'),
    inputs: [{ k: 'x', sym: 'R_{moved}', label: L('revenue of the last 12 months booked by a former owner', 'prihodek zadnjih 12 mesecev, ki ga je knjižil nekdanji pristojni'), unit: 'eurK', src: D_ }, { k: 'R', sym: 'R', label: L('revenue of the last 12 months with a seller', 'prihodek zadnjih 12 mesecev s prodajalcem'), unit: 'eurK', src: D_ }],
    out: { sym: 's_{hist}', unit: 'pct' }, calc: ({ x, R }) => R ? x / R : 0, sample: { x: 9e5, R: 2.5e7 } });

  // ---------------- chapter 18 · data pipelines
  F.add({ id: 'loadTime', chapter: 18,
    name: L('Load time', 'Čas nalaganja'),
    plain: L('rows to load ÷ rows loaded per minute', 'vrstice za nalaganje ÷ naložene vrstice na minuto'),
    tex: '@= = \\frac{@r}{@v}',
    explain: L('A full reload reads everything every night; an incremental load reads only what changed since the last run, plus a window for late corrections. The difference grows with every month of history.', 'Polno nalaganje vsako noč prebere vse; inkrementalno prebere le, kar se je spremenilo od zadnjega zagona, in okno za pozne popravke. Razlika raste z vsakim mesecem zgodovine.'),
    inputs: [{ k: 'r', sym: 'n_{rows}', label: L('rows to load', 'vrstice za nalaganje'), unit: 'int', src: D_ }, { k: 'v', sym: 'v', label: L('rows loaded per minute', 'naložene vrstice na minuto'), unit: 'int', src: A_ }],
    out: { sym: 'T', unit: 'min' }, calc: ({ r, v }) => v ? r / v : 0, sample: { r: 350000, v: 5000 } });
  F.add({ id: 'freshness', chapter: 18,
    name: L('Freshness', 'Svežina podatkov'),
    plain: L('nights the data was ready before the deadline ÷ all nights', 'noči, ko so bili podatki pripravljeni pred rokom ÷ vse noči'),
    tex: '@= = \\frac{@k}{@n}',
    explain: L('A late night means the morning meeting looks at yesterday’s numbers without knowing it. Freshness is the pipeline’s service level: agree the deadline, measure it, and show it on every report.', 'Zamujena noč pomeni, da jutranji sestanek gleda včerajšnje številke, ne da bi vedel. Svežina je raven storitve cevovoda: dogovori rok, meri ga in ga pokaži na vsakem poročilu.'),
    inputs: [{ k: 'k', sym: 'n_{on\\,time}', label: L('nights ready before the deadline', 'noči, pripravljene pred rokom'), unit: 'int', src: D_ }, { k: 'n', sym: 'n', label: L('nights', 'noči'), unit: 'int', src: D_ }],
    out: { sym: 'Fresh', unit: 'pct' }, calc: ({ k, n }) => n ? k / n : 0, sample: { k: 84, n: 90 } });

  // ---------------- chapter 19 · data governance and quality
  F.add({ id: 'qShare', chapter: 19,
    name: L('Share of good records', 'Delež dobrih zapisov'),
    plain: L('records that pass the check ÷ all records checked', 'zapisi, ki prestanejo preverbo ÷ vsi preverjeni zapisi'),
    tex: '@= = \\frac{@x}{@n}',
    explain: L('The same measure for validity (a valid code), uniqueness (not a duplicate) and consistency (both systems agree). Each has its own threshold, agreed at the data council.', 'Ista meritev za veljavnost (veljavna šifra), enoličnost (ni dvojnik) in skladnost (sistema se ujemata). Vsaka ima svoj prag, dogovorjen na svetu za podatke.'),
    inputs: [{ k: 'x', sym: 'n_{ok}', label: L('records that pass', 'zapisi, ki prestanejo'), unit: 'int', src: D_ }, { k: 'n', sym: 'n', label: L('records checked', 'preverjeni zapisi'), unit: 'int', src: D_ }],
    out: { sym: 'q', unit: 'pct' }, calc: ({ x, n }) => n ? x / n : 0, sample: { x: 6200, n: 6500 } });
  F.add({ id: 'dqScore', chapter: 19,
    name: L('Data quality score', 'Ocena kakovosti podatkov'),
    plain: L('average of the measured quality dimensions', 'povprečje izmerjenih razsežnosti kakovosti'),
    tex: '@= = \\frac{1}{@n}\\sum_j q_j = \\frac{@s}{@n}',
    explain: L('Completeness, validity, uniqueness, consistency and timeliness are measured automatically; accuracy needs a sample checked against reality. The average is for the council’s trend line; each dimension keeps its own threshold.', 'Popolnost, veljavnost, enoličnost, skladnost in pravočasnost se merijo samodejno; za točnost je treba vzorec preveriti z resničnostjo. Povprečje je za trend na svetu za podatke; vsaka razsežnost ima svoj prag.'),
    inputs: [{ k: 's', sym: '\\sum_j q_j', label: L('sum of the measured dimensions', 'vsota izmerjenih razsežnosti'), unit: 'dec', src: D_ }, { k: 'n', sym: 'n', label: L('measured dimensions', 'izmerjene razsežnosti'), unit: 'int', src: D_ }],
    out: { sym: 'Q', unit: 'pct' }, calc: ({ s, n }) => n ? s / n : 0, sample: { s: 4.7, n: 5 } });
})();
