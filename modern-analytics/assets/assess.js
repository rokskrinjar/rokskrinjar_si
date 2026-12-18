/* Modern Analytics assessment: questionnaire + deterministic scoring. Everything runs in the browser.
   Answers live in localStorage and, when shared, in the URL hash. Nothing is sent anywhere. */
(function () {
  "use strict";
  const DATA = JSON.parse(document.getElementById("ma-data").textContent);
  const app = document.getElementById("app");
  const KEY = "ma-assess-v1";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- questions (text in content/en-assess.json) ----------
  const F = DATA.form, FU = F.ui;
  const tpl = (str, o) => String(str).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  const Q = F.steps.flatMap(st => st.questions.map(q => Object.assign({ step: st.id }, q)));
  const label = (id, v) => {
    if (v === "other") { const x = A && A[id + "_other"]; return x || FU.other_label; }
    const q = Q.find(x => x.id === id); const o = q && q.opts && q.opts.find(o => o[0] === v); return o ? o[1] : v;
  };
  const DEFAULTS = Object.fromEntries(Q.map(q => [q.id, Array.isArray(q.default) ? q.default.slice() : q.default]));

  // ---------- state ----------
  let A = null, W = null, shown = false;
  function load() {
    try {
      if (location.hash.length > 3) {
        const s = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(1)))));
        if (s && s.a) { A = s.a; W = s.w || null; shown = true; return; }
      }
    } catch (e) { /* ignore bad hash */ }
    try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.a) { A = s.a; W = s.w || null; } } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ a: A, w: W })); } catch (e) {} }
  const shareLink = () => location.href.split("#")[0] + "#" + btoa(unescape(encodeURIComponent(JSON.stringify({ a: A, w: W }))));

  // ---------- weights from answers ----------
  function weightsFrom(a) {
    const w = { fit: 3, cost: 2, skills: 2, openness: 2, ai: 1.5, eu: 1, maturity: 2 };
    const why = [];
    if (a.budget === "b1") { w.cost += 2; why.push("tight budget: cost weighs more"); }
    else if (a.budget === "b2") { w.cost += 1; }
    else if (a.budget === "b4") { w.cost -= 1; }
    if (a.size === "s") w.cost += 0.5;
    else if (a.size === "xl") w.cost -= 0.5;
    if (a.access === "strict") { w.maturity += 1; w.eu += 0.5; why.push("strict access rules: maturity weighs more"); }
    if (a.horizon === "h3") { w.skills += 0.5; w.maturity += 0.5; why.push("first results within 3 months: ease and maturity weigh more"); }
    if (a.team === "none") { w.skills += 2; why.push("no data people yet: ease of use weighs more"); }
    else if (a.team === "analyst") { w.skills += 1; why.push("no data engineer: ease of use weighs more"); }
    else if (a.team === "team") { w.skills -= 1; }
    if (a.eu === "strict") { w.eu += 3; why.push("EU data required: EU & GDPR weighs much more"); }
    else if (a.eu === "preferred") { w.eu += 1; }
    if (a.aiready === "agents") { w.ai += 2; why.push("agents planned: AI readiness weighs more"); }
    else if (a.aiready === "explore") { w.ai += 1; }
    else { w.ai -= 0.5; }
    if (a.priority === "cost") { w.cost += 1.5; why.push("priority on running cost"); }
    if (a.priority === "speed") { w.skills += 1; w.maturity += 1; why.push("priority on fast, low-risk results: ease and maturity weigh more"); }
    if (a.priority === "independence") { w.openness += 2; why.push("priority on independence: openness weighs more"); }
    for (const k in w) w[k] = Math.max(0, Math.round(w[k] * 2) / 2);
    return { w, why };
  }

  // ---------- fit (1–5) and hard exclusions ----------
  function fitOf(v, a, ctx) {
    let f = 3; const r = []; let excluded = null;
    const eco = (v.fit && v.fit.ecosystems) || [];
    const dep = v.deployment || [];
    const team0 = { none: 0, analyst: 1, engineer: 2, team: 3 }[a.team];
    const team = Math.min(3, team0 + (a.partner === "yes" && team0 < 2 ? 1 : 0)); // an implementation partner covers part of the engineering
    const need = { none: 0, analyst: 1, engineer: 2 }[(v.fit && v.fit.min_team) || "analyst"];
    const vol = a.volume === "unknown" ? "medium" : a.volume;
    const tied = eco.length && !eco.includes("neutral");
    if (["microsoft", "google", "aws"].includes(a.cloud)) {
      const name = label("cloud", a.cloud).split(" /")[0];
      if (eco.includes(a.cloud) && tied) { f += 2; r.push(`+ native to your ${name} environment`); }
      else if (eco.includes(a.cloud)) { f += 0.5; r.push(`+ runs in your ${name} environment`); }
      else if (tied && !eco.includes("sap")) { f -= 1.5; r.push(`− tied to another cloud than ${name}`); }
    }
    if (a.cloud === "onprem") {
      if (dep.includes("on-prem") || dep.includes("self-hosted")) { f += 1; r.push("+ can run on your own servers"); }
      else excluded = "cannot run on your own servers";
    }
    if (a.eu === "strict" && v.eu === "no") excluded = excluded || "no EU data option";
    if (a.eu === "strict" && v.eu === "partial") { f -= 1; r.push("− EU data only partly covered"); }
    if (v.layer === "ingest") {
      if (a.erp === "sap" && eco.includes("sap")) { f += 1.5; r.push("+ strong for SAP sources"); }
      if (a.erp === "dynamics" && eco.includes("microsoft")) { f += 0.5; r.push("+ native to Dynamics"); }
    }
    if (team > team0 && need > team0 && need <= team) r.push("+ your implementation partner can cover the engineering it needs");
    const sk = a.skills || [];
    if (/python|notebook/i.test(v.subcategory || "") && !sk.includes("python")) { f -= 1; r.push("− needs Python, which your team does not list"); }
    if (v.layer === "ingest" && a.refresh === "minutes") {
      if (/change data capture|CDC|streaming/i.test(v.subcategory || "")) { f += 1; r.push("+ loads changes within minutes"); }
    }
    if (v.layer === "ingest" && a.nsources === "many" && /managed ELT|open-core ELT|enterprise data integration/i.test(v.subcategory || "")) { f += 0.5; r.push("+ broad connector catalogue for many sources"); }
    if (team < need) { f -= 2 * (need - team); r.push(need === 2 ? "− needs a data engineer you do not have yet" : "− needs some technical skills"); }
    else if (need === 0 && team <= 1) { f += 0.5; r.push("+ manageable without a data engineer"); }
    const scale = (v.fit && v.fit.data_scale) || [];
    if (scale.length) {
      if (scale.includes(vol)) { f += 0.5; r.push(`+ suits ${vol} data volumes`); }
      else { f -= 1; r.push(`− not a natural fit for ${vol} data volumes`); }
    }
    const id = v.id.toLowerCase();
    let inc = 0; // keeping today's tools: applied after the cap, so it still counts when fit is already 5
    const RUN = { sqlserver: "sql-server", postgres: "postgresql", snowflake: "snowflake", bigquery: "bigquery", databricks: "databricks", fabric: "fabric", redshift: "amazon-redshift" }[a.store_now];
    if (v.layer === "store" && RUN === v.id) { inc += 1.5; r.push("+ you already run it: no migration of the data you have"); }
    const BI = INCUMBENT[a.bi];
    if ((v.layer === "consume" || v.layer === "semantic") && BI && BI.test(id)) {
      inc += v.layer === "consume" ? 2.5 : 2;
      r.push(v.layer === "consume" ? `+ you already use ${label("bi", a.bi)}: no relearning and no rebuild of every report` : `+ you already use ${label("bi", a.bi)}`);
    }
    if (v.layer === "consume" && BI && !isSide(v) && !BI.test(id)) {
      const big = a.users === "u3" || a.users === "u4" || a.reports_n === "r3";
      inc -= big ? 1.5 : 1; r.push(`− replacing ${label("bi", a.bi)} means rebuilding ${a.reports_n === "r3" ? "over 100 reports" : "reports"} and retraining ${label("users", a.users).toLowerCase()} readers`);
    }
    if (v.layer === "consume" && /custom|own-?pages|web/.test(id) && team < 2) { f -= 1; r.push("− own pages need someone to maintain software"); }
    if (v.layer === "store" && a.bi === "powerbi" && id === "fabric") { f += 1; r.push("+ same platform as your Power BI"); }
    // the stack must fit together: options that only run on a given base, and native pairings
    const nm = x => (DATA.vendors.find(y => y.id === x) || { name: x }).name;
    const dep2 = NEEDS[v.id];
    if (dep2) {
      const ok = Object.entries(dep2).some(([layer, ids]) => ids.includes(ctx[layer]));
      if (!ok) excluded = excluded || `works only together with ${Object.values(dep2).flat().map(nm).join(" or ")}, which did not score best in its layer for you (change the weights to see it)`;
      else { f += 1; r.push("+ native to the rest of your suggested stack"); }
    }
    const pair = PAIRS[v.id];
    if (pair && Object.entries(pair).some(([layer, ids]) => ids.includes(ctx[layer]))) { f += 1; r.push("+ pairs natively with the rest of your suggested stack"); }
    const clamp = x => Math.max(1, Math.min(5, x));
    return { fit: clamp(clamp(f) + inc), reasons: r, excluded };
  }

  // Today's reporting tool, matched against option ids (semantic models included).
  const INCUMBENT = { powerbi: /power-?bi|^fabric$/, qlik: /qlik/, tableau: /tableau/, looker: /looker|google-data-studio/, sac: /sap-analytic/, opensource: /metabase|superset/ };
  // Options that only work on top of a given pick in another layer, and options that pair natively with one.
  const NEEDS = {
    "snowflake-semantic-views": { store: ["snowflake"] },
    "databricks-metric-views": { store: ["databricks"] },
    "dataform": { store: ["bigquery"] },
    "fabric-data-agent": { store: ["fabric"], semantic: ["powerbi-semantic-model"] },
    "fabric-onelake-catalog": { store: ["fabric"] },
    "powerbi-semantic-model": { consume: ["power-bi"] },
    "databricks-lakeflow-connect": { store: ["databricks"] },
    "snowflake-openflow": { store: ["snowflake"] },
    "google-datastream-dts": { store: ["bigquery"] },
    "databricks-lakeflow-pipelines": { store: ["databricks"] },
    "snowflake-dynamic-tables": { store: ["snowflake"] },
    "fabric-dataflows-gen2": { store: ["fabric"] },
    "looker-lookml": { consume: ["looker"] },
    "tableau-semantics": { consume: ["tableau"] },
    "qlik-data-model": { consume: ["qlik-cloud-analytics"] },
    "analysis-services": { consume: ["power-bi"] },
    "sap-analytic-model": { store: ["sap-business-data-cloud"], consume: ["sap-analytics-cloud"] },
    "snowflake-cortex-agents": { store: ["snowflake"] },
    "databricks-genie": { store: ["databricks"] },
    "google-conversational-analytics": { store: ["bigquery"], consume: ["looker", "google-data-studio"] },
    "copilot-power-bi": { consume: ["power-bi"] },
    "qlik-answers": { consume: ["qlik-cloud-analytics"] },
    "tableau-agent": { consume: ["tableau"] },
    "unity-catalog": { store: ["databricks"] },
    "snowflake-horizon": { store: ["snowflake"] },
    "google-knowledge-catalog": { store: ["bigquery"] },
  };
  const PAIRS = {
    "fabric-data-factory": { store: ["fabric"] },
    "azure-data-factory": { store: ["fabric", "sql-server"] },
    "aws-glue": { store: ["amazon-redshift"] },
    "dbt-platform": { store: ["snowflake", "databricks", "bigquery"] },
    "amazon-bedrock": { store: ["amazon-redshift"] },
    "microsoft-foundry": { store: ["fabric", "sql-server"] },
    "google-agent-platform": { store: ["bigquery"] },
    "looker": { store: ["bigquery"] },
    "google-data-studio": { store: ["bigquery"] },
    "sap-analytics-cloud": { store: ["sap-business-data-cloud"] },
  };
  // Options that do a side job in their layer (local analysis, spreadsheets, notebooks): ranked, never the main pick.
  const isSide = v => v.layer === "consume" && /local|in-browser|spreadsheet|notebook|data app/i.test(v.subcategory || "");
  // Layers are scored in this order, so each layer can see the picks it depends on.
  const ORDER = ["store", "ingest", "transform", "consume", "semantic", "ai", "govern"];

  function scoreAll(a, w) {
    const out = {}; const ctx = {};
    for (const lid of ORDER) {
      out[lid] = DATA.vendors.filter(v => v.layer === lid).map(v => {
        const { fit, reasons, excluded } = fitOf(v, a, ctx);
        const s = Object.assign({}, v.scores, { fit });
        let num = 0, den = 0;
        for (const c of DATA.criteria) { const x = s[c.id] || 0; num += (w[c.id] || 0) * x; den += w[c.id] || 0; }
        const avg = den ? num / den : 0;
        return { v, s, fit, reasons, excluded, score: Math.round(((avg - 1) / 4) * 100) };
      }).sort((x, y) => (!!x.excluded - !!y.excluded) || y.score - x.score);
      // keep today's BI tool as the main way to use data: migrate report by report, decide on replacing it later
      const keep = { powerbi: "power-bi", qlik: "qlik-cloud-analytics", tableau: "tableau", looker: "looker", sac: "sap-analytics-cloud", opensource: "metabase" }[a.bi];
      if (lid === "consume" && keep && a.priority !== "independence") {
        const i = out[lid].findIndex(x => x.v.id === keep && !x.excluded);
        if (i > 0) { const [k] = out[lid].splice(i, 1); k.kept = true; k.reasons.unshift(`+ kept as the main tool because you use it today; replace it report by report only if an alternative clearly wins (it scores ${k.score} here)`); out[lid].unshift(k); }
      }
      const top = out[lid].find(x => !x.excluded && !isSide(x.v));
      ctx[lid] = top ? top.v.id : null;
    }
    return out;
  }

  // Layers whose options do different jobs are ranked per group, and the stack takes the best of each group.
  const GROUPS = {
    ai: [["Language model", /language model/i], ["Model platform", /model platform/i], ["Agent platform", /agent platform/i], ["Assistant in a BI tool", /assistant built into/i], ["Interface", /interface/i], ["Typed judgements", /judgement/i], ["Self-hosted model serving", /self-hosted model/i]],
    consume: [["Reports, dashboards & pages", /BI|custom|report/i], ["Spreadsheets", /spreadsheet/i], ["Notebooks & data apps", /notebook|data app/i], ["Local & in-browser analysis", /local|in-browser/i]],
    govern: [["Orchestration", /orchestration/i], ["Data quality", /data quality|data observability/i], ["Catalog & access", /catalog/i], ["Agent observability & evals", /AI observability|eval/i]],
  };
  function groupsOf(layerId, list) {
    const g = GROUPS[layerId];
    if (!g) return [[null, list]];
    const out = g.map(([name, re]) => [name, list.filter(x => re.test(x.v.subcategory || ""))]).filter(([, l]) => l.length);
    const rest = list.filter(x => !g.some(([, re]) => re.test(x.v.subcategory || "")));
    if (rest.length) out.push(["Other", rest]);
    return out;
  }
  const best = (R, id, group) => {
    const gs = groupsOf(id, R[id]);
    const l = group ? (gs.find(([n]) => n === group) || [null, []])[1] : gs[0][1];
    return l.find(x => !x.excluded);
  };
  const stackPicks = (R, id) => groupsOf(id, R[id]).filter(([n]) => !["Typed judgements", "Agent platform", "Model platform", "Assistant in a BI tool", "Self-hosted model serving", "Spreadsheets", "Notebooks & data apps", "Local & in-browser analysis", "Other"].includes(n)).map(([n, l]) => l.find(x => !x.excluded)).filter(Boolean);

  // ---------- plan ----------
  function plan(a, R) {
    const n = (id, g) => (best(R, id, g) || { v: { name: "—" } }).v.name;
    const uses = (a.uses && a.uses.length ? a.uses : ["sales"]).map(u => label("uses", u).toLowerCase());
    const bi = label("bi", a.bi);
    const p1 = [], p2 = [], p3 = [];
    if (a.team === "none" || a.team === "analyst") p1.push("Find one data engineer, employed or contracted, before building. Until then keep the scope to one domain inside one platform.");
    if (a.partner === "yes") p1.push("Agree with your partner who owns which layer after go-live, and keep the code in your own git repository.");
    p1.push(`List every ${bi === "Mostly Excel" ? "recurring Excel report" : bi + " report"}${a.reports_n === "r3" ? " (over 100: expect many duplicates)" : ""}, its readers and how often it is opened. Pick the three to five most used to move first.`);
    const crm = (a.crm || []).filter(c => c !== "none");
    p1.push(`Load ${label("erp", a.erp)}${crm.length ? " and " + crm.map(c => label("crm", c)).join(", ") : ""} with ${n("ingest")} into ${n("store")}${a.refresh === "minutes" ? ", loading changes within minutes where it matters" : a.refresh === "hourly" ? ", every hour" : ", every night"}.`);
    p1.push(`Model ${uses[0]} in ${n("transform")} and define its 10–15 key metrics in ${n("semantic")}. Reconcile them with the numbers people trust today.`);
    if (a.eu !== "no") p1.push("Choose EU regions for every service and sign a data processing agreement with each vendor.");
    if (a.access !== "open") p1.push(`Write down who may see which rows (per department, region or customer) and define these rules once, in ${n("semantic")}${a.access === "strict" ? ", with an audit log of who saw what" : ""}.`);
    p2.push(`Rebuild the most used reports on the semantic layer, run old and new side by side, and switch off each old report once the numbers match.`);
    if (uses.length > 1) p2.push(`Add ${uses.slice(1).join(", ")} to the model and the semantic layer, one domain at a time.`);
    p2.push(`Schedule loads with ${n("govern", "Orchestration")} and add data quality tests with ${n("govern", "Data quality")}, with an alert before anyone sees a wrong number.`);
    if (a.aiready !== "not" && (a.ai_uses || []).includes("classify")) p2.push(`Sort and score free text (feedback, tickets, emails) with ${n("ai", "Typed judgements")} or a language model, during loading or transformation, and store the result as a column that reports can use.`);
    if (a.aiready !== "not") p2.push(`Pilot an assistant for ${uses[0]} questions with ${n("ai", "Language model")}, reaching the semantic layer through MCP. Start with a set of 30–50 questions with known answers, and log every question and answer with ${n("govern", "Agent observability & evals")}.`);
    p3.push(`Retire the remaining legacy reports whose new version is trusted. Keep ${bi === "Mostly Excel" ? "Excel" : bi} only where it still earns its licence.`);
    if (a.aiready === "agents") p3.push("Bring agents to where people work (Teams or Slack), each answer showing its metric and filters. Grow the evaluation set with every new question type.");
    else if (a.aiready === "explore") p3.push("Decide from the pilot's evaluation results whether to roll an assistant out more widely.");
    else p3.push("Revisit AI once the semantic layer is trusted: the foundation you built is what makes an assistant reliable.");
    p3.push("Review the vendor choice of each layer once a year. Open formats and logic in git keep every exit open.");
    return [["0–3 months", "Foundation", p1], ["3–9 months", "Move and expand", p2], ["9–18 months", "Retire and scale", p3]];
  }

  function summary(a, R) {
    const bits = [];
    bits.push(a.cloud === "onprem" ? "data on your own servers" : a.cloud === "none" ? "no cloud preference" : a.cloud === "multi" ? "several clouds" : `${a.cloud === "aws" ? "an" : "a"} ${label("cloud", a.cloud).split(" /")[0]} environment`);
    bits.push({ none: "no data team yet", analyst: "analysts but no data engineer", engineer: "one data engineer", team: "a data team" }[a.team]);
    bits.push(`a yearly platform budget of ${label("budget", a.budget).replace(/^U/, "u").replace(/^O/, "o")}`);
    const st = (R.store.find(x => !x.excluded) || {}).v;
    return `With ${bits.join(", ")}, the best-scoring foundation is ${st ? st.name : "not clear"}, with the semantic layer as the single source for reports and agents.`;
  }

  // ---------- render: form (one step at a time) ----------
  let step = 0;
  function renderForm() {
    const S = F.steps, nQ = Q.filter(q => !q.text).length;
    const opt = q => {
      const base = q.opts.map(([v, l]) => { const on = q.multi ? (A[q.id] || []).includes(v) : A[q.id] === v; return `<label class="opt"><input type="${q.multi ? "checkbox" : "radio"}" name="${q.id}" value="${v}"${on ? " checked" : ""}><span>${esc(l)}</span></label>`; });
      if (q.other) { const on = q.multi ? (A[q.id] || []).includes("other") : A[q.id] === "other"; base.push(`<label class="opt"><input type="${q.multi ? "checkbox" : "radio"}" name="${q.id}" value="other"${on ? " checked" : ""}><span>${esc(FU.other_label)}…</span></label>`); }
      return `<div class="opts">${base.join("")}</div>${q.other ? `<input class="other" type="text" name="${q.id}_other" maxlength="80" placeholder="${esc(FU.other_placeholder)}" value="${esc(A[q.id + "_other"] || "")}" aria-label="${esc(q.q)} ${esc(FU.other_label)}">` : ""}`;
    };
    app.innerHTML = `
<section class="layer-head"><div class="wrap">
  <div class="kicker">${esc(F.kicker)}</div>
  <h1>${esc(F.h1)}</h1>
  <p class="lead">${esc(tpl(F.lead, { n: nQ, steps: S.length }))}</p>
  <p class="privacy small"><b>${esc(F.privacy[0])}</b> ${esc(F.privacy[1])}</p>
</div></section>
<form class="wrap qform" novalidate>
  <ol class="qsteps">${S.map((st, i) => `<li><button type="button" data-step="${i}"><span>${String(i + 1).padStart(2, "0")}</span>${esc(st.name)}</button></li>`).join("")}</ol>
  ${S.map((st, i) => `<fieldset class="qgroup" data-pane="${i}"${i === step ? "" : " hidden"}><legend><small>${esc(tpl(FU.step_of, { n: i + 1, total: S.length }))}</small>${esc(st.name)}</legend>
  ${Q.filter(q => q.step === st.id).map(q => `<div class="q${q.other ? " has-other" : ""}" data-q="${q.id}">
    <p class="qq">${esc(q.q)}${q.multi ? ` <span class="muted small">(${esc(FU.choose_any)})</span>` : ""}</p>
    ${q.help ? `<p class="qh">${esc(q.help)}</p>` : ""}
    ${q.text ? `<textarea name="${q.id}" rows="3" maxlength="800" placeholder="${esc(q.placeholder || "")}">${esc(A[q.id] || "")}</textarea>` : opt(q)}
    ${q.scored === false && !q.text ? `<p class="qns">${esc(FU.not_scored)}</p>` : ""}
  </div>`).join("")}
  <div class="actions">
    ${i > 0 ? `<button class="btn quiet" type="button" data-go="${i - 1}">← ${esc(FU.back)}</button>` : ""}
    ${i < S.length - 1 ? `<button class="btn primary" type="button" data-go="${i + 1}">${esc(tpl(FU.next, { name: S[i + 1].name }))} →</button><button class="btn ghost" type="submit">${esc(FU.show_now)}</button>` : `<button class="btn primary" type="submit">${esc(FU.show)}</button>`}
    <button class="btn ghost" type="button" data-reset>${esc(FU.reset)}</button>
  </div>
</fieldset>`).join("")}
</form>
<div id="result"></div>`;
    const form = app.querySelector("form");
    const go = i => {
      step = i;
      form.querySelectorAll("[data-pane]").forEach(p => { p.hidden = +p.dataset.pane !== i; });
      form.querySelectorAll("[data-step]").forEach(b => { const k = +b.dataset.step; b.setAttribute("aria-current", k === i ? "step" : "false"); b.classList.toggle("done", k < i); });
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    form.querySelectorAll("[data-step], [data-go]").forEach(b => b.addEventListener("click", () => go(+(b.dataset.step ?? b.dataset.go))));
    const syncOther = () => form.querySelectorAll(".has-other").forEach(d => d.classList.toggle("other-on", !!d.querySelector('input[value="other"]:checked')));
    form.addEventListener("change", () => { read(form); save(); syncOther(); if (shown) renderResult(false); });
    form.addEventListener("input", e => { if (e.target.tagName === "TEXTAREA" || e.target.classList.contains("other")) { read(form); save(); } });
    form.addEventListener("submit", e => { e.preventDefault(); read(form); save(); shown = true; renderResult(true); });
    form.querySelectorAll("[data-reset]").forEach(b => b.addEventListener("click", () => { A = Object.assign({}, DEFAULTS); W = null; shown = false; step = 0; save(); history.replaceState(null, "", location.pathname); renderForm(); }));
    syncOther();
    form.querySelectorAll("[data-step]").forEach(b => { const k = +b.dataset.step; b.setAttribute("aria-current", k === step ? "step" : "false"); b.classList.toggle("done", k < step); });
    if (shown) renderResult(false);
  }
  function read(form) {
    for (const q of Q) {
      if (q.text) A[q.id] = form.querySelector(`[name=${q.id}]`).value;
      else if (q.multi) A[q.id] = [...form.querySelectorAll(`[name=${q.id}]:checked`)].map(i => i.value);
      else { const c = form.querySelector(`[name=${q.id}]:checked`); if (c) A[q.id] = c.value; }
      if (q.other) A[q.id + "_other"] = form.querySelector(`[name=${q.id}_other]`).value.trim();
    }
  }

  // ---------- render: result ----------
  function renderResult(scroll) {
    const auto = weightsFrom(A);
    const w = W || auto.w;
    const R = scoreAll(A, w);
    const P = plan(A, R);
    const el = document.getElementById("result");
    const total = DATA.vendors.length;
    const excl = Object.values(R).flat().filter(x => x.excluded).length;
    const main = DATA.layers.filter(l => l.id !== "govern");
    const gov = DATA.layers.find(l => l.id === "govern");
    const picks = id => stackPicks(R, id);
    const band = l => { const p = picks(l.id); return `<a class="band ${l.id}" href="#L-${l.id}"><span class="n">${l.n}</span><div><b>${esc(l.name)}</b><span>${p.length ? esc(p.filter(x => x.v.id !== "mcp").map(x => x.v.name).join(" + ") + (p.some(x => x.v.id === "mcp") ? " via MCP" : "")) : "no option fits"}</span></div><span class="sc">${p.length ? p[0].score : "–"}</span></a>`; };
    el.innerHTML = `
<section class="block result-top"><div class="wrap">
  <div class="kicker">Your result</div>
  <h2>Suggested stack</h2>
  <p class="lead">${esc(summary(A, R))}</p>
  <div class="res-grid">
    <div class="stack res-stack"><div class="bands">${main.map(band).join("")}</div>
      <a class="side" href="#L-govern">${gov.n} · ${esc(gov.name)}</a></div>
    <p class="small muted gov-picks"><b>${gov.n}. ${esc(gov.name)}:</b> ${picks("govern").map(x => esc(x.v.name)).join(" · ") || "no option fits"}</p>
    <div class="kpis">
      <div><b>${total}</b><span>options scored across 7 layers</span></div>
      <div><b>${excl}</b><span>excluded by a hard requirement</span></div>
      <div><b>${DATA.checked.split("-").reverse().join(". ")}</b><span>vendor facts last checked</span></div>
      <p class="small muted">Scores are 0–100: the weighted average of seven criteria. The number on each layer is the top option's score.</p>
    </div>
  </div>
</div></section>

<section class="block no-print-break"><div class="wrap split">
  <div><h2>Weights</h2><p class="small muted">Set from your answers${auto.why.length ? ": " + esc(auto.why.join("; ")) : ""}. Change them and the ranking updates.</p>
  ${W ? '<button class="btn quiet small-btn no-print" data-resetw>Reset to my answers</button>' : ""}</div>
  <div class="weights">${DATA.criteria.map(c => `<label class="wrow"><span title="${esc(c.desc)}">${esc(c.name)}</span><input type="range" min="0" max="8" step="0.5" value="${w[c.id]}" data-w="${c.id}" aria-label="Weight for ${esc(c.name)}"><output>${w[c.id]}</output></label>`).join("")}</div>
</div></section>

<section class="block"><div class="wrap">
  <h2>Every option, layer by layer</h2>
  <p class="muted">The top option is highlighted. Open a row to see why it scored as it did.</p>
  ${DATA.layers.map(L => `<div class="lrank" id="L-${L.id}">
    <h3><span class="muted">${L.n}.</span> ${esc(L.name)} <a class="small" href="../layers/${L.id}/index.html">read the layer →</a></h3>
    ${groupsOf(L.id, R[L.id]).map(([gname, list]) => `${gname ? `<p class="rgroup">${esc(gname)}</p>` : ""}${list.map((x, i) => `<details class="rrow${i === 0 && !x.excluded ? " best" : ""}${x.excluded ? " out" : ""}">
      <summary><span class="rname">${esc(x.v.name)}<span class="muted small"> ${esc(x.v.subcategory || "")}</span></span>
      <span class="rbar"><i style="width:${x.excluded ? 0 : Math.max(2, x.score)}%"></i></span><span class="rsc">${x.excluded ? "out" : x.score}</span></summary>
      <div class="rwhy">
        ${x.excluded ? `<p><b>Excluded:</b> ${esc(x.excluded)}.</p>` : ""}
        ${x.reasons.length ? `<p><b>Fit ${x.fit.toFixed(1)}/5:</b> ${x.reasons.map(esc).join("; ")}.</p>` : `<p><b>Fit ${x.fit.toFixed(1)}/5:</b> neutral for your answers.</p>`}
        <ul>${DATA.criteria.filter(c => c.id !== "fit").map(c => `<li><b>${esc(c.short)} ${x.s[c.id] ?? "?"}</b>${x.v.why && x.v.why[c.id] ? ": " + esc(x.v.why[c.id]) : ""}</li>`).join("")}</ul>
        <p><a href="../layers/${L.id}/index.html#${esc(x.v.id)}">Full profile and sources →</a></p>
      </div></details>`).join("")}`).join("")}
  </div>`).join("")}
</div></section>

<section class="block"><div class="wrap">
  <h2>Phased plan</h2>
  <div class="phases">${P.map(([t, h, items]) => `<div class="phase"><p class="kicker">${t}</p><h3>${h}</h3><ul>${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("")}</div>
</div></section>

<section class="block no-print"><div class="wrap">
  <h2>Keep or share it</h2>
  <div class="actions">
    <button class="btn primary" data-print>Save as PDF</button>
    <button class="btn ghost" data-link>Copy link with my answers</button>
    <button class="btn ghost" data-prompt>Copy a prompt for your AI assistant</button>
  </div>
  <p class="small muted" data-msg style="margin-top:12px">The link contains your answers in the part after #, which browsers do not send to servers. Anyone you send it to can read them. The AI prompt is optional: paste it into the assistant your company already uses to get a plain-language explanation; this page calls no AI service.</p>
</div></section>`;
    el.querySelectorAll("[data-w]").forEach(r => r.addEventListener("input", () => {
      W = Object.assign({}, W || auto.w, { [r.dataset.w]: +r.value }); save();
      const y = window.scrollY; renderResult(false); window.scrollTo(0, y);
      const again = el.querySelector(`[data-w="${r.dataset.w}"]`); if (again) again.focus();
    }));
    const rw = el.querySelector("[data-resetw]"); if (rw) rw.addEventListener("click", () => { W = null; save(); const y = window.scrollY; renderResult(false); window.scrollTo(0, y); });
    const msg = el.querySelector("[data-msg]");
    const copy = (t, ok) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { msg.textContent = ok; }, () => { window.prompt("Copy:", t); });
    el.querySelector("[data-print]").addEventListener("click", () => window.print());
    el.querySelector("[data-link]").addEventListener("click", () => { const l = shareLink(); history.replaceState(null, "", l); copy(l, "Link copied. It contains your answers."); });
    el.querySelector("[data-prompt]").addEventListener("click", () => copy(promptText(A, R, w, P), "Prompt copied. Paste it into your AI assistant."));
    if (scroll) el.scrollIntoView({ behavior: "smooth" });
  }

  function promptText(a, R, w, P) {
    const ans = Q.filter(q => !q.text).map(q => `- ${q.q} ${q.multi ? (a[q.id] || []).map(v => label(q.id, v)).join(", ") : label(q.id, a[q.id])}`).join("\n");
    const res = DATA.layers.map(L => `- ${L.name}: ${R[L.id].filter(x => !x.excluded).slice(0, 3).map(x => `${x.v.name} (${x.score})`).join(", ")}`).join("\n");
    return `I used a vendor-neutral assessment for modern analytics in a mid-size company. Explain the result to our management in plain language: why these options rank highest for us, the main risks, and what to check with vendors before deciding. Do not invent prices or features; tell me what to verify.

Our answers:
${ans}${a.notes ? `\n- Additional context: ${a.notes}` : ""}

Weights used (0–8): ${DATA.criteria.map(c => `${c.name} ${w[c.id]}`).join("; ")}

Top options per layer (score 0–100):
${res}

Phased plan:
${P.map(([t, h, items]) => `${t} (${h}):\n${items.map(i => "  - " + i).join("\n")}`).join("\n")}

Vendor facts were checked on ${DATA.checked}.`;
  }

  // build step: the home page's example companies are scored with this same code
  if (window.MA_SCORE_ONLY) { window.MA = { scoreAll, weightsFrom, stackPicks, label, DEFAULTS }; return; }
  load();
  A = Object.assign({}, DEFAULTS, A || {});
  renderForm();
})();
