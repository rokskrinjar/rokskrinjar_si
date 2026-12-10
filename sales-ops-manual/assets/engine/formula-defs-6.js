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
})();
