/* 9 · Pobude in učinek — kampanje s kontrolno skupino, uplift z intervalom zaupanja, kalkulator velikosti vzorca */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,Ch=OTP.Ch,D=OTP.D,esc=OTP.esc;
if(!document.getElementById('v9-css')){const st=document.createElement('style');st.id='v9-css';st.textContent=`
.v9-calc{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.v9-calc label{font-size:12px;color:var(--ink3);font-weight:600;display:grid;gap:4px}
.v9-out{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:12px}
.v9-pr{display:grid;gap:10px;font-size:13px;margin:0;padding:0;list-style:none}
.v9-pr li{display:grid;grid-template-columns:26px 1fr;gap:8px}
.v9-pr li i{font-style:normal;width:22px;height:22px;border-radius:6px;background:#eef2f6;color:var(--ac-d);display:grid;place-items:center;font-weight:700;font-size:12px}
`;document.head.appendChild(st)}
const good=c=>c.good==='down'?c.uplift<0:c.uplift>0;
const sig=c=>c.p<.05;
const name=c=>T(c.sl,c.en);
// slovenska množina: 1 pobuda, 2 pobudi, 3–4 pobude, 5+ pobud
const plSl=(n,f)=>{const m=n%100;return f[m===1?0:m===2?1:m===3||m===4?2:3]};
const pob=n=>T(n+' '+plSl(n,['pobuda','pobudi','pobude','pobud']),n+' initiative'+(n===1?'':'s'));
OTP.view({id:'pobude',n:9,group:'ukr',sl:'Pobude in učinek',en:'Initiatives & impact',
 dsl:'Vsaka pobuda ima kontrolno skupino, vnaprej določen kazalnik in izmerjen dodatni učinek (uplift), ne le odziv.',
 den:'Every initiative has a control group, a pre-registered KPI and a measured incremental effect (uplift), not just a response rate.',
 qsl:'Ali naši ukrepi res delujejo?',qen:'Do our initiatives actually work?',
 render(){
  const C=D.camps;const sel=S.ui.pb_c||C[0].id;const c=C.find(x=>x.id===sel)||C[0];
  const totV=OTP.sum(C.filter(x=>sig(x)&&good(x)).map(x=>x.value)),totC=OTP.sum(C.map(x=>x.cost));
  const nSig=C.filter(x=>sig(x)&&good(x)).length;
  const nRun=C.filter(x=>x.status!=='done').length,notSig=C.filter(x=>!sig(x));const roiAll=totC?(totV-totC)/totC:0;
  const bestR=C.filter(x=>sig(x)&&good(x)&&x.roi!=null).sort((a,b)=>b.roi-a.roi)[0];
  const hero=OTP.hero({h:T(`${nSig} od ${C.length} pobud ima potrjen učinek — skupaj ${F.eurC(totV)} dodatne vrednosti.`,`${nSig} of ${C.length} initiatives have a confirmed effect — ${F.eurC(totV)} of incremental value in total.`),
   p:(notSig.length?T(`Brez potrjenega učinka: ${notSig.map(x=>'»'+x.sl+'«').join(', ')} — zato je ne skaliramo. `,`No confirmed effect: ${notSig.map(x=>'"'+x.en+'"').join(', ')} — so it is not scaled. `):'')+T('Vsaka pobuda se meri proti kontrolni skupini; ROI štejemo samo za značilne učinke.','Every initiative is measured against a control group; ROI counts significant effects only.'),
   items:[{k:T('Merjene pobude','Measured initiatives'),v:String(C.length),sub:`${nRun} ${T('v teku','running')}`},
    {k:T('S potrjenim učinkom','With a confirmed effect'),v:`${nSig} / ${C.length}`,sub:T('p < 0,05 in v pravi smeri','p < 0.05 and in the right direction')},
    {k:T('Dodatna vrednost','Incremental value'),v:F.eurC(totV),sub:`${T('strošek vseh','cost of all')} ${F.eurC(totC)}`},
    {k:T('Skupni ROI','Overall ROI'),v:F.n(roiAll,1)+'×',sub:`<span class="${roiAll>0?'up':'dn'}">${roiAll>0?T('pozitiven','positive'):T('negativen','negative')}</span>`}],
   foot:bestR?[`${T('Najvišji ROI','Highest ROI')}: <b>${esc(name(bestR))}</b> (${F.n(bestR.roi,1)}×)`]:[]});
  const cols=[{k:'nm',l:T('Pobuda','Initiative'),fmt:(v,r)=>`<div style="min-width:190px"><b>${esc(v)}</b><div class="muted" style="font-size:11.5px">${esc(r.tg)}</div></div>`},
   {k:'n',l:T('Test / kontrola','Test / control'),r:1,fmt:(v,r)=>`<span style="white-space:nowrap">${F.nC(r.nt)} / ${F.nC(r.nc)}</span>`},
   {k:'rt',l:T('Test','Test'),r:1,fmt:v=>`<span style="white-space:nowrap">${F.pct(v,1)}</span>`},{k:'rc',l:T('Kontrola','Control'),r:1,fmt:v=>`<span style="white-space:nowrap">${F.pct(v,1)}</span>`},
   {k:'up',l:'Uplift',r:1,fmt:(v,r)=>`<div style="white-space:nowrap"><b class="${r.s?(r.g?'up':'dn'):''}">${F.pp(v)}</b><div class="muted" style="font-size:11px">${F.pp(r.ci[0])} … ${F.pp(r.ci[1])}</div></div>`},
   {k:'p',l:T('p-vrednost','p-value'),r:1,fmt:(v,r)=>`<span style="white-space:nowrap">${v<.001?'< 0,001'.replace(',',S.lang==='en'?'.':','):F.n(v,3)} <span class="pill ${r.s?(r.g?'good':'bad'):'warn'}">${r.s?T('značilno','significant'):T('ni značilno','not significant')}</span></span>`},
   {k:'inc',l:T('Dodatni izidi','Incremental outcomes'),r:1,fmt:v=>F.sgn(v,F.int)},
   {k:'val',l:T('Vrednost','Value'),r:1,fmt:v=>F.eurC(v)},{k:'cost',l:T('Strošek','Cost'),r:1,fmt:v=>F.eurC(v)},
   {k:'roi',l:'ROI',r:1,fmt:(v,r)=>v==null?'—':`<span class="${r.s&&r.g&&v>0?'up':v<0?'dn':''}">${F.n(v,1)}×</span>`},
   {k:'st',l:T('Status','Status'),fmt:v=>`<span class="pill ${v==='done'?'':'brand'}">${v==='done'?T('zaključena','completed'):T('v teku','running')}</span>`}];
  const rows=C.map(x=>({_i:x.id,nm:name(x),tg:T(x.target_sl,x.target_en),n:x.n_test,nt:x.n_test,nc:x.n_ctl,rt:x.r_test,rc:x.r_ctl,up:x.uplift,ci:x.ci,p:x.p,s:sig(x),g:good(x),inc:x.incr*(x.good==='down'?-1:1),val:x.value,cost:x.cost,roi:x.roi,st:x.status}));
  const tbl=OTP.table('pb',cols,rows,{click:'pbc'});
  // test vs kontrola z intervali zaupanja
  const tc=ciChart(c);
  // časovnica
  const tl=timeline(C,sel);
  const learn=[
   OTP.insight({tone:'good',t:T('Skalirati: »Plača k nam« in »Aktivacija v 90 dneh«','Scale: "Salary to us" and "90-day activation"'),d:T('Oba povečata delež strank s prilivom plače — to je najmočnejši kazalnik dolgoročne vrednosti in najmočnejši zaščitni dejavnik pred odlivom.','Both raise the share of customers with a salary inflow — the strongest driver of long-term value and the strongest protection against churn.'),a:T('Vključiti v standardni proces pridobivanja in letni plan; kontrolno skupino ohraniti pri 10 %.','Make them part of the standard acquisition process and annual plan; keep a 10 % control group.'),o:T('CVM + Digitalna prodaja','CVM + Digital sales'),kpi:T('priliv plače v 90 dneh','salary inflow within 90 days')}),
   OTP.insight({tone:'good',t:T('Zadrževanje ogroženih se splača pri zgornjih decilih tveganja','Retention pays off in the top risk deciles'),d:T('Odliv v testni skupini je bil približno pol nižji kot v kontrolni. Obseg akcije določimo s simulatorjem (optimum po vrednosti v tveganju).','Churn in the test group was roughly half that of the control group. The reach is set with the simulator (optimum by value at risk).'),a:T('Tedenski seznam za poslovalnice in kontaktni center; spremljati kapaciteto in delež doseženih.','Weekly list for branches and the contact centre; monitor capacity and contact rate.'),o:T('Mreža poslovalnic','Branch network'),kpi:T('preprečeni odhodi proti kontroli','prevented churn vs control')}),
   OTP.insight({tone:'bad',t:T('Kreditna kartica — digitalna ponudba: učinek ni značilen','Credit card — digital offer: no significant effect'),d:T('Odziv testne skupine se ne razlikuje od kontrolne. Visok »odziv« brez kontrolne skupine bi bil zavajajoč.','The test group responds no differently than control. A high "response" without a control group would have been misleading.'),a:T('Ne skalirati. Preoblikovati ciljno skupino z modelom nagnjenosti in ponudbo (npr. brez letnine prvo leto), nato ponovno testirati.','Do not scale. Redesign the target group with the propensity model and the offer (e.g. no annual fee in year one), then test again.'),o:T('Produkti — kartice','Products — cards'),kpi:'uplift'})].join('');
  return `${hero}
  <div class="grid mt">
   ${OTP.card(bestR?T(`Največji donos na vložen evro ima »${bestR.sl}« (ROI ${F.n(bestR.roi,1)}×)`,`"${bestR.en}" has the highest return per euro (ROI ${F.n(bestR.roi,1)}×)`):T('Pregled pobud','Initiative overview'),T('Uplift = test − kontrola, s 95-% intervalom zaupanja · klik na vrstico izbere pobudo','Uplift = test − control, with a 95 % confidence interval · click a row to select it'),`<div class="v9-t">${tbl}</div><style>.v9-t table.t{font-size:11.6px}.v9-t table.t td,.v9-t table.t th{padding:6px 4px}.v9-t table.t th{white-space:normal;vertical-align:bottom}</style>`,{cls:'s12',note:T('Število strank je preračunano na velikost banke. Pri »Zadrževanju« je dober izid nižji odliv. Pobude se merijo na celotni banki, zato globalne izbire tu ne veljajo.','Customer counts are scaled to bank size. For "Retention" a lower churn rate is the good outcome. Initiatives are measured bank-wide, so global selections do not apply here.')})}
   ${OTP.card(tcTitle(c),`${esc(name(c))} · ${esc(T(c.metric_sl,c.metric_en))}`,tc,{cls:'s6',right:`<select class="inp" style="width:auto" data-pbsel>${C.map(x=>`<option value="${x.id}" ${x.id===c.id?'selected':''}>${esc(name(x))}</option>`).join('')}</select>`})}
   ${OTP.card(T(`Zaključenih pobud: ${C.length-nRun}, v teku: ${nRun}`,`Initiatives completed: ${C.length-nRun}, running: ${nRun}`),T('Obdobje izvajanja; merjenje sledi še 3 mesece','Run period; measurement follows for another 3 months'),tl,{cls:'s6'})}
   ${OTP.card(T('Kaj smo se naučili','What we learned'),T('Odločitve na podlagi izmerjenega učinka','Decisions based on measured impact'),`<div class="ins">${learn}</div>`,{cls:'s7'})}
   ${OTP.card(T('Kako merimo','How we measure'),T('Pravila, ki veljajo za vsako pobudo','Rules that apply to every initiative'),`<ol class="v9-pr">
     <li><i>1</i><div><b>${T('Kontrolna skupina (holdout)','Control group (holdout)')}</b><br><span class="muted">${T('Naključno izbranih 10–20 % ciljne skupine ne prejme ponudbe.','A random 10–20 % of the target group does not get the offer.')}</span></div></li>
     <li><i>2</i><div><b>${T('Kazalnik določen vnaprej','KPI fixed in advance')}</b><br><span class="muted">${T('Kazalnik, obdobje merjenja in minimalni učinek zapišemo pred zagonom.','KPI, measurement window and minimum effect are written down before launch.')}</span></div></li>
     <li><i>3</i><div><b>${T('Uplift, ne odziv','Uplift, not response')}</b><br><span class="muted">${T('Šteje razlika proti kontroli — del strank bi produkt kupil tudi brez akcije.','What counts is the difference to control — some customers would have bought anyway.')}</span></div></li>
     <li><i>4</i><div><b>${T('Vrednost v evrih','Value in euros')}</b><br><span class="muted">${T('Dodatni izidi × vrednost izida − strošek; ROI samo za značilne učinke.','Incremental outcomes × value per outcome − cost; ROI only for significant effects.')}</span></div></li>
     <li><i>5</i><div><b>${T('Velikost vzorca vnaprej','Sample size up front')}</b><br><span class="muted">${T('Kalkulator spodaj pove, ali je test dovolj velik, da učinek sploh zaznamo.','The calculator below tells whether a test is large enough to detect the effect at all.')}</span></div></li></ol>`,{cls:'s5'})}
   ${OTP.card(T('Kalkulator velikosti vzorca','Sample size calculator'),T('Dva deleža, α = 5 % (dvostransko), moč 80 %','Two proportions, α = 5 % (two-sided), power 80 %'),calcHtml(),{cls:'s12',id:'v9calc'})}
  </div>`},
 after(el){
  el.querySelector('[data-pbsel]')?.addEventListener('change',e=>{S.ui.pb_c=e.target.value;OTP.render()});
  OTP.$$('[data-pbc]',el).forEach(tr=>tr.addEventListener('click',()=>{S.ui.pb_c=tr.dataset.pbc;OTP.render()}));
  OTP.$$('[data-v9]',el).forEach(inp=>inp.addEventListener('input',()=>{const v=parseFloat(String(inp.value).replace(',','.'));if(!isFinite(v))return;S.ui[inp.dataset.v9]=v;const o=el.querySelector('#v9-res');if(o)o.innerHTML=calcOut()}));
 }});
function tcTitle(c){const nm=esc(name(c));if(!sig(c))return T(`${nm}: učinka ne moremo potrditi (p = ${F.n(c.p,2)})`,`${nm}: the effect cannot be confirmed (p = ${F.n(c.p,2)})`);
 return good(c)?T(`${nm}: ${F.pp(c.uplift)} proti kontroli — učinek je potrjen`,`${nm}: ${F.pp(c.uplift)} versus control — the effect is confirmed`):T(`${nm}: ${F.pp(c.uplift)} proti kontroli — učinek je v napačno smer`,`${nm}: ${F.pp(c.uplift)} versus control — the effect goes the wrong way`)}
function ciChart(c){const W=560,h=230,x0=40,x1=W-10,y0=14,y1=h-36;
 const se=(p,n)=>Math.sqrt(p*(1-p)/(n/OTP.W));   // n je preračunan na banko; vzorec = n/W
 const bars=[{l:T('Kontrola','Control'),p:c.r_ctl,s:se(c.r_ctl,c.n_ctl),col:'var(--py)'},{l:T('Test','Test'),p:c.r_test,s:se(c.r_test,c.n_test),col:'var(--ac)'}];
 const mx=Math.max(...bars.map(b=>b.p+1.96*b.s))*1.15;const sc=Ch.nice(mx,0);const ys=v=>y1-v/sc.max*(y1-y0);
 let g='';for(let v=0;v<=sc.max+1e-9;v+=sc.step)g+=`<line x1="${x0}" x2="${x1}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)"/><text x="${x0-6}" y="${ys(v)+4}" text-anchor="end" font-size="10.5" fill="var(--ink3)">${F.n(v*100,0)} %</text>`;
 const bw=(x1-x0)/2;bars.forEach((b,i)=>{const cx=x0+bw*(i+.5),w=Math.min(90,bw*.45);const lo=Math.max(0,b.p-1.96*b.s),hi=b.p+1.96*b.s;
  g+=`<rect x="${cx-w/2}" y="${ys(b.p)}" width="${w}" height="${y1-ys(b.p)}" fill="${b.col}" rx="2" data-tip="${esc(`${b.l}\n|${T('Delež','Rate')}|${F.pct(b.p,2)}\n|95 % CI|${F.pct(lo,2)} – ${F.pct(hi,2)}`)}"/>`;
  g+=`<line x1="${cx}" x2="${cx}" y1="${ys(lo)}" y2="${ys(hi)}" stroke="var(--ink)" stroke-width="1.4"/><line x1="${cx-8}" x2="${cx+8}" y1="${ys(lo)}" y2="${ys(lo)}" stroke="var(--ink)" stroke-width="1.4"/><line x1="${cx-8}" x2="${cx+8}" y1="${ys(hi)}" y2="${ys(hi)}" stroke="var(--ink)" stroke-width="1.4"/>`;
  g+=`<text x="${cx+w/2+6}" y="${ys(b.p)+4}" font-size="12" font-weight="600" fill="var(--ink)">${F.pct(b.p,1)}</text><text x="${cx}" y="${h-16}" text-anchor="middle" font-size="12" fill="var(--ink2)">${esc(b.l)}</text>`});
 const gd=good(c),sg=sig(c);
 return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(T('Test proti kontroli','Test versus control'))}">${g}</svg></div>
 <div class="row mt" style="gap:8px"><span class="pill ${sg?(gd?'good':'bad'):'warn'}">Uplift ${F.pp(c.uplift)} · 95 % CI ${F.pp(c.ci[0])} … ${F.pp(c.ci[1])}</span><span class="pill">p = ${c.p<.001?'< 0,001':F.n(c.p,3)}</span><span class="pill">${T('Dodatni izidi','Incremental outcomes')}: ${F.int(Math.abs(c.incr))}</span></div>
 <p class="note">${T('Črte so 95-% intervali zaupanja na vzorcu. Če se intervala prekrivata in p > 0,05, učinka ne moremo potrditi.','Whiskers are 95 % confidence intervals on the sample. If they overlap and p > 0.05, the effect cannot be confirmed.')}</p>`}
function timeline(C,sel){const m0=22,m1=OTP.L+3;const n=m1-m0+1;const W=600,lw=170,rowH=30,h=C.length*rowH+34;const x=m=>lw+(m-m0)/n*(W-lw-6);
 let g='';for(let m=m0;m<=m1;m++){if((m-m0)%3===0){g+=`<line x1="${x(m)}" x2="${x(m)}" y1="0" y2="${h-22}" stroke="var(--line2)"/>`;if(m<=OTP.L)g+=`<text x="${x(m)+2}" y="${h-8}" font-size="10.5" fill="var(--ink3)">${OTP.mShort(m)}</text>`}}
 g+=`<line x1="${x(OTP.L+1)}" x2="${x(OTP.L+1)}" y1="0" y2="${h-22}" stroke="var(--ink3)" stroke-dasharray="3 3"/><text x="${x(OTP.L+1)-4}" y="10" text-anchor="end" font-size="10" fill="var(--ink2)">${T('danes','today')}</text>`;
 C.forEach((c,i)=>{const y=8+i*rowH;const on=c.id===sel;
  g+=`<text x="0" y="${y+15}" font-size="11.5" fill="var(--ink)" font-weight="${on?700:500}">${esc(name(c).length>26?name(c).slice(0,25)+'…':name(c))}</text>`;
  g+=`<rect x="${x(c.m0)}" y="${y+4}" width="${x(c.m1+1)-x(c.m0)}" height="14" rx="3" fill="${on?'var(--ac-d)':'var(--py-l)'}" data-tip="${esc(`${name(c)}\n|${T('Izvedba','Run')}|${OTP.mShort(c.m0)} – ${OTP.mShort(c.m1)}`)}"/>`;
  g+=`<rect x="${x(c.m1+1)}" y="${y+7}" width="${Math.max(0,Math.min(x(c.m1+4),x(OTP.L+1))-x(c.m1+1))}" height="8" rx="2" fill="none" stroke="var(--q3)" stroke-dasharray="2 2"/>`});
 return `<div class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(T('Časovnica pobud','Initiative timeline'))}">${g}</svg></div>${OTP.legend([[T('izbrana pobuda','selected initiative'),'var(--ac-d)'],[T('izvedba','run'),'var(--py-l)'],[T('obdobje merjenja','measurement window'),'#fff','o']])}`}
// kalkulator
const zA=1.959964,zB=.841621;
function nPer(p1,p2,k){// k = kontrola / test
 const pb=(p1+k*p2)/(1+k);const num=zA*Math.sqrt(pb*(1-pb)*(1+1/k))+zB*Math.sqrt(p1*(1-p1)+p2*(1-p2)/k);return Math.ceil(num*num/((p1-p2)**2))}
function mde(p,nt,k){let lo=1e-5,hi=.5;for(let it=0;it<60;it++){const mid=(lo+hi)/2;if(nPer(Math.min(.999,p+mid),p,k)>nt)lo=mid;else hi=mid}return hi}
function calcHtml(){const b=S.ui.pb_b??5,u=S.ui.pb_u??1,ct=S.ui.pb_ct??15,nt=S.ui.pb_nt??20000;
 const inp=(k,v,l,step)=>`<label>${l}<input type="text" inputmode="decimal" data-v9="${k}" value="${String(v).replace('.',S.lang==='en'?'.':',')}"></label>`;
 return `<div class="v9-calc">${inp('pb_b',b,T('Izhodiščni delež (%)','Baseline rate (%)'))}${inp('pb_u',u,T('Najmanjši učinek (o. t.)','Minimum effect (pp)'))}${inp('pb_ct',ct,T('Delež kontrole (%)','Control share (%)'))}${inp('pb_nt',nt,T('Razpoložljivih strank','Customers available'))}</div><div id="v9-res">${calcOut()}</div>`}
function calcOut(){const b=(S.ui.pb_b??5)/100,u=(S.ui.pb_u??1)/100,ct=Math.min(.9,Math.max(.02,(S.ui.pb_ct??15)/100)),N=S.ui.pb_nt??20000;
 if(!(b>0&&b<1&&u>0&&b+u<1&&N>0))return `<p class="note">${T('Vnesi veljavne vrednosti.','Enter valid values.')}</p>`;
 const k=ct/(1-ct);const nt=nPer(b+u,b,k),nc=Math.ceil(nt*k);const tot=nt+nc;const md=mde(b,N*(1-ct),k);
 const ok=tot<=N;
 return `<div class="v9-out"><div class="kpi"><div class="k">${T('Potrebno v testni skupini','Needed in test group')}</div><div class="v num">${F.int(nt)}</div></div><div class="kpi"><div class="k">${T('Potrebno v kontrolni skupini','Needed in control group')}</div><div class="v num">${F.int(nc)}</div></div><div class="kpi"><div class="k">${T('Skupaj','Total')}</div><div class="v num ${ok?'up':'dn'}">${F.int(tot)}</div><div class="d"><span>${ok?T('razpoložljivih je dovolj','enough customers available'):T('premalo strank','not enough customers')}</span></div></div><div class="kpi"><div class="k">${T('Zaznaven učinek z razpoložljivimi','Detectable effect with those available')}</div><div class="v num">${F.pp(md,2)}</div><div class="d"><span>${T('pri izhodišču','at a baseline of')} ${F.pct(b,1)}</span></div></div></div>
 <p class="note">${T('Če je zaznaven učinek večji od realno pričakovanega, test ne bo dal odgovora — povečaj ciljno skupino, podaljšaj merjenje ali izberi kazalnik z večjim izhodiščem.','If the detectable effect is larger than what is realistic, the test will not give an answer — widen the target group, extend the window or pick a KPI with a higher baseline.')}</p>`}
})();
