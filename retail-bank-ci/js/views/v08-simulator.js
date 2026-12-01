/* 8 · Simulator sprememb — cena paketa, obrestna mera za vezane depozite, velikost zadrževalne akcije */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,W=OTP.W,Ch=OTP.Ch,D=OTP.D,esc=OTP.esc;
if(!document.getElementById('v8-css')){const st=document.createElement('style');st.id='v8-css';st.textContent=`
.v8-ctl{display:grid;gap:14px}
.v8-ctl label.h{display:flex;justify-content:space-between;font-size:12.5px;font-weight:600;color:var(--ink2);margin-bottom:4px}
.v8-ctl label.h b{font-variant-numeric:tabular-nums;color:var(--ink)}
.v8-pk{display:flex;flex-wrap:wrap;gap:6px}
.v8-pk label{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:8px;padding:5px 9px;font-size:12.5px;cursor:pointer;background:#fff}
.v8-pk label.on{background:#eef2f6;border-color:var(--q2);color:var(--ac-d);font-weight:600}
.v8-pk input{accent-color:var(--ac-d)}
.v8-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.v8-res .kpi .v{font-size:20px}
.v8-ass{background:#f6f8fa;border:1px dashed var(--q2);border-radius:10px;padding:12px 14px;font-size:12.5px;color:var(--ink2)}
.v8-ass b{display:block;color:var(--ink);margin-bottom:4px;font-size:12px;text-transform:uppercase;letter-spacing:.06em}
.v8-ass ul{margin:0;padding-left:18px;display:grid;gap:3px}
.v8-num{width:90px!important;padding:4px 8px!important}
`;document.head.appendChild(st)}
OTP.view({id:'simulator',n:8,group:'ukr',sl:'Simulator sprememb',en:'Change simulator',
 dsl:'Vpliv sprememb cen in ponudbe na stranke in rezultat, ocenjen iz preteklega obnašanja strank (elastičnosti) in izmerjenih učinkov kampanj.',
 den:'Impact of pricing and offer changes on customers and results, estimated from past customer behaviour (elasticities) and measured campaign effects.',
 qsl:'Kaj se zgodi, če spremenimo ceno ali ponudbo?',qen:'What happens if we change a price or an offer?',
 render(){
  const tab=S.ui.sim_tab||'fee';
  const tabs=OTP.segCtl('sim_tab',[['fee',T('Cena paketa','Bundle fee')],['dep',T('Obrestna mera depozitov','Deposit rate')],['ret',T('Zadrževalna akcija','Retention campaign')]],tab);
  let body=tab==='fee'?feeView():tab==='dep'?depView():retView();
  return `<div id="v8-hero">${heroFor(tab)}</div><div class="row" style="margin:14px 0">${tabs}<span class="muted" style="font-size:12.5px">${T('Simulacija upošteva globalne izbire (regija, segment, faza).','The simulation respects the global selections (region, segment, life stage).')}</span></div>${body}`},
 after(el){
  OTP.$$('[data-v8]',el).forEach(inp=>{const k=inp.dataset.v8;const ev=inp.type==='range'?'input':'change';
   inp.addEventListener(ev,()=>{S.ui[k]=+inp.value;const lab=el.querySelector(`[data-v8l="${k}"]`);if(lab)lab.textContent=fmtCtl(k,+inp.value);
    clearTimeout(inp._t);inp._t=setTimeout(()=>{const t=S.ui.sim_tab||'fee';const r=el.querySelector('#v8-out');if(r)r.innerHTML=outFor(t);const h=el.querySelector('#v8-hero');if(h)h.innerHTML=heroFor(t)},40)})});
  OTP.$$('[data-v8pk]',el).forEach(cb=>cb.addEventListener('change',()=>{const v=+cb.value;let a=pkSel().slice();a=cb.checked?[...new Set([...a,v])]:a.filter(x=>x!==v);S.ui.sim_pk=a;OTP.render()}));
 }});
function fmtCtl(k,v){if(k==='sim_df')return F.sgn(v,x=>F.n(x,2))+' € / '+T('mes.','mo.');if(k==='sim_bps')return F.sgn(v,x=>F.int(x))+' '+T('b. t.','bps');if(k==='sim_eps')return F.n(v,2)+' '+T('o. t.','pp');if(k==='sim_rep')return F.int(v)+' %';if(k==='sim_n')return F.int(v)+' %';if(k==='sim_cpc')return F.n(v,1)+' €';if(k==='sim_save')return F.int(v)+' %';return v}
const slider=(k,min,max,step,v,lab)=>`<div><label class="h"><span>${lab}</span><b data-v8l="${k}">${fmtCtl(k,v)}</b></label><input type="range" data-v8="${k}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${esc(lab)}"></div>`;
const ass=items=>`<div class="v8-ass"><b>${T('Predpostavke','Assumptions')}</b><ul>${items.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;
const kp=(k,v,cls,sub)=>`<div class="kpi"><div class="k"><span>${k}</span></div><div class="v num ${cls||''}">${v}</div>${sub?`<div class="d"><span>${sub}</span></div>`:''}</div>`;
const cg=v=>v>0?'up':v<0?'dn':'';
function outFor(tab){return tab==='fee'?feeOut():tab==='dep'?depOut():retOut()}
const sp=(v,txt)=>`<span class="${v>0?'up':v<0?'dn':''}">${txt}</span>`;
// pas s sklepom za izbrani scenarij (osveži se skupaj z drsniki)
function heroFor(tab){
 if(tab==='fee'){const df=S.ui.sim_df??1,r=feeCalc(df);const st=[];for(let x=-2;x<=3.0001;x+=.25)st.push(+x.toFixed(2));const nets=st.map(x=>feeCalc(x).net);let bi=0;nets.forEach((v,i)=>{if(v>nets[bi])bi=i});
  const dfs=F.sgn(df,v=>F.n(v,2))+' €',pk=pkSel().map(i=>M.pkg[i]).join(', ');
  const h=df===0?T('Brez spremembe nadomestila ni učinka — premakni drsnik.','No fee change, no effect — move the slider.')
   :df>0?T(`Podražitev za ${dfs} na mesec prinese ${F.eurC(r.net)} neto v 12 mesecih, a odide ${F.int(r.lv)} strank več.`,`A ${dfs} monthly fee rise brings ${F.eurC(r.net)} net in 12 months, but ${F.int(r.lv)} more customers leave.`)
   :T(`Pocenitev za ${F.n(-df,2)} € na mesec stane ${F.eurC(-r.net)} neto v 12 mesecih in zadrži ${F.int(-r.lv)} strank.`,`A €${F.n(-df,2)} monthly fee cut costs ${F.eurC(-r.net)} net in 12 months and keeps ${F.int(-r.lv)} customers.`);
  const p=(df>0&&r.clv>Math.abs(r.net)?T(`Izgubljena CLV odhajajočih (${F.eurC(r.clv)}) je večja od letnega neto učinka. `,`The CLV lost with leavers (${F.eurC(r.clv)}) exceeds the annual net effect. `):'')+T(`Paketi: ${pk}. V razponu od −2 do +3 € je 12-mesečni optimum pri ${F.sgn(st[bi],v=>F.n(v,2))} €.`,`Bundles: ${pk}. Between −€2 and +€3 the 12-month optimum is at ${F.sgn(st[bi],v=>F.n(v,2))} €.`);
  return OTP.hero({h,p,items:[{k:T('Prizadete stranke','Affected customers'),v:F.nC(r.n)},{k:T('Dodatni odhodi','Extra leavers'),v:F.int(r.lv),sub:sp(-r.lv,F.pct(r.n?r.lv/r.n:0,2))+' '+T('prizadetih','of affected')},{k:T('Neto učinek 12 mes.','Net effect 12 mo.'),v:F.eurC(r.net),sub:sp(r.net,r.net>=0?T('dobiček','gain'):T('izguba','loss'))},{k:T('CLV odhajajočih','CLV of leavers'),v:F.eurC(-r.clv),sub:T('dolgoročni učinek','long-term effect')}]})}
 if(tab==='dep'){const bps=S.ui.sim_bps??25,eps=S.ui.sim_eps??.8,rep=S.ui.sim_rep??60,r=depCalc(bps,eps,rep);const xs=[];for(let b=-50;b<=100;b+=5)xs.push(b);const nets=xs.map(b=>depCalc(b,eps,rep).net);let bi=0;nets.forEach((v,i)=>{if(v>nets[bi])bi=i});
  const bs=F.int(Math.abs(bps))+' '+T('b. t.','bps');
  const h=bps===0?T('Brez spremembe obrestne mere ni učinka — premakni drsnik.','No rate change, no effect — move the slider.'):T(`${bps>0?'Povišanje':'Znižanje'} obrestne mere za ${bs} ${r.net>=0?'prinese':'stane'} ${F.eurC(Math.abs(r.net))} neto v 12 mesecih.`,`A rate ${bps>0?'rise':'cut'} of ${bs} ${r.net>=0?'brings':'costs'} ${F.eurC(Math.abs(r.net))} net in 12 months.`);
  const p=T(`Pri izbrani elastičnosti je neto učinek največji pri ${F.sgn(xs[bi],F.int)} b. t. Ciljano povišanje za stranke z visoko verjetnostjo odtoka je cenejše od povišanja za vse.`,`At the chosen elasticity the net effect peaks at ${F.sgn(xs[bi],F.int)} bps. A targeted rise for customers likely to move funds is cheaper than raising it for everyone.`);
  return OTP.hero({h,p,items:[{k:T('Vezani depoziti in varčevanje','Term deposits & savings'),v:F.eurC(r.B),sub:F.nC(r.n)+' '+T('strank','customers')},{k:T('Zadržana / izgubljena sredstva','Funds retained / lost'),v:F.eurC(r.retained),sub:sp(r.retained,r.retained>=0?T('zadržano','retained'):T('odteče','flows out'))},{k:T('Strošek obresti','Interest cost'),v:F.eurC(-r.cost)},{k:T('Neto učinek 12 mes.','Net effect 12 mo.'),v:F.eurC(r.net),sub:sp(r.net,r.net>=0?T('dobiček','gain'):T('izguba','loss'))}]})}
 const c=RET();const save0=Math.round((c.r_ctl-c.r_test)/c.r_ctl*100);const pct=S.ui.sim_n??10,cpc=S.ui.sim_cpc??c.unit_cost,save=S.ui.sim_save??save0;
 const rows=retBase(),r=retCalc(rows,pct,cpc,save);let bi=1,bn=-Infinity;for(let x=1;x<=50;x++){const v=retCalc(rows,x,cpc,save).net;if(v>bn){bn=v;bi=x}}
 const h=T(`Kontakt zgornjih ${pct} % po vrednosti v tveganju reši ${F.eurC(r.saved)} CLV — neto ${F.eurC(r.net)}.`,`Contacting the top ${pct}% by value at risk saves ${F.eurC(r.saved)} of CLV — ${F.eurC(r.net)} net.`);
 const p=T(`Optimum je pri ${bi} % (neto ${F.eurC(bn)}). Učinek ${save} % manj odhodov je izmerjen v kampanji s kontrolno skupino.`,`The optimum is at ${bi}% (net ${F.eurC(bn)}). The ${save}% churn reduction is measured in a campaign with a control group.`);
 return OTP.hero({h,p,items:[{k:T('Kontaktiranih strank','Customers contacted'),v:F.nC(r.k)},{k:T('Preprečeni odhodi','Prevented leavers'),v:F.int(r.svN),sub:sp(1,T('manj odhodov','fewer leavers'))},{k:T('Strošek kontaktov','Contact cost'),v:F.eurC(r.cost),sub:F.n(cpc,1)+' € / '+T('kontakt','contact')},{k:T('Neto vrednost','Net value'),v:F.eurC(r.net),sub:sp(r.net,r.net>=0?T('dobiček','gain'):T('izguba','loss'))}]})}
// ================================================================ (a) cena paketa
const pkSel=()=>S.ui.sim_pk||[1,2];
const EL=()=>[0,1,2].map(e=>Math.max(0,D.models.elast[String(e)].did6m));
const SCALE12=1.3,CUT=.5;
function feeCalc(df){const U=OTP.U,pk=pkSel(),el=EL();const idx=OTP.custIdx().filter(i=>pk.includes(U.pk[i]));
 let n=0,lv=0,gain=0,lost=0,clv=0;const bySeg=[0,1,2,3].map(()=>({n:0,lv:0,net:0})),byEng=[0,1,2].map(()=>({n:0,lv:0,net:0}));
 for(const i of idx){const e=U.en[i];let p=el[e]*SCALE12*df;if(df<0)p=el[e]*SCALE12*df*CUT;   // p<0 = manj odhodov
  const g=df*12*(1-Math.max(0,p))+df*6*Math.max(0,p);const l=p*U.ct[i]*.5;const net=g-l;
  n++;lv+=p;gain+=g;lost+=l;clv+=p*Math.max(0,U.clv[i]);
  const s=bySeg[U.vs[i]];s.n++;s.lv+=p;s.net+=net;const b=byEng[e];b.n++;b.lv+=p;b.net+=net}
 return{n:n*W,lv:lv*W,gain:gain*W,lost:lost*W,net:(gain-lost)*W,clv:clv*W,bySeg,byEng}}
function feeView(){const pk=pkSel(),df=S.ui.sim_df??1;
 const pkh=`<div class="v8-pk">${M.pkg.map((p,i)=>`<label class="${pk.includes(i)?'on':''}"><input type="checkbox" data-v8pk value="${i}" ${pk.includes(i)?'checked':''}> ${esc(p)} <span class="muted">${F.n(M.pkgFee[i]+(i===1||i===2?1:0),1)} €</span></label>`).join('')}</div>`;
 const el=EL(),raw=[0,1,2].map(e=>D.models.elast[String(e)]);
 const elTbl=`<div class="tbl-wrap"><table class="t"><thead><tr><th>${T('Angažiranost','Engagement')}</th><th class="r">${T('Odliv prej','Churn before')}</th><th class="r">${T('Odliv po','Churn after')}</th><th class="r">${T('Kontrola Δ','Control Δ')}</th><th class="r">DiD / +1 €</th></tr></thead><tbody>${raw.map((x,e)=>`<tr><td>${engL(e)}</td><td class="r">${F.pct(x.aff.before)}</td><td class="r">${F.pct(x.aff.after)}</td><td class="r">${F.pp(x.ctl.after-x.ctl.before)}</td><td class="r"><b>${F.pp(x.did6m,2)}</b></td></tr>`).join('')}</tbody></table></div>`;
 return `<div class="grid">
  ${OTP.card(T('Nastavitve','Settings'),T('Izberi pakete in spremembo mesečnega nadomestila','Choose bundles and the monthly fee change'),`<div class="v8-ctl"><div>${pkh}</div>${slider('sim_df',-2,3,.25,df,T('Sprememba nadomestila','Fee change'))}</div>`,{cls:'s4'})}
  <div class="s8" id="v8-out">${feeOut()}</div>
  ${OTP.card(elTitle(raw),T('Podražitev paketov Komplet in Ekstra za 1 € (apr 2025): razlika v razlikah proti paketom brez podražitve, 6 mesecev','Komplet and Ekstra +€1 fee change (Apr 2025): difference-in-differences against unchanged bundles, 6 months'),elTbl,{cls:'s6',note:T('Pri srednji in visoki angažiranosti učinek ni razločljiv od nič; v simulaciji je negativna ocena postavljena na 0.','For medium and high engagement the effect cannot be told apart from zero; negative estimates are set to 0 in the simulation.')})}
  <div class="s6">${ass([T(`Dodatni odliv na +1 € v 12 mesecih = DiD (6 mes.) × ${F.n(SCALE12,1)}; linearno v višini spremembe.`,`Extra 12-month churn per +€1 = DiD (6 mo.) × ${F.n(SCALE12,1)}; linear in the size of the change.`),
   T(`Pri pocenitvi je učinek na zadržanje ${F.int(CUT*100)} % učinka podražitve (asimetrija).`,`For a price cut the retention effect is ${F.int(CUT*100)} % of the price-rise effect (asymmetry).`),
   T('Odhajajoči v povprečju odidejo sredi leta: izgubimo pol letnega prispevka in pol povišanega nadomestila.','Leavers leave mid-year on average: half of the annual contribution and half of the higher fee is lost.'),
   T('Angažiranost = prijave v aplikacijo + 3 × število produktov (nizka < 8, srednja < 25).','Engagement = app logins + 3 × number of products (low < 8, medium < 25).'),
   T('Dolgoročni učinek je prikazan kot izgubljena CLV odhajajočih strank.','The long-term effect is shown as the CLV lost with leavers.')])}</div>
 </div>`}
function elTitle(raw){const k=raw.reduce((b,x,e)=>x.did6m>raw[b].did6m?e:b,0);return T(`Na podražitev so se odzvale stranke z ${['nizko','srednjo','visoko'][k]} angažiranostjo: ${F.pp(raw[k].did6m,1)} odliva`,`Customers with ${engL(k)} engagement reacted to the fee rise: ${F.pp(raw[k].did6m,1)} churn`)}
const engL=e=>[T('nizka','low'),T('srednja','medium'),T('visoka','high')][e];
function feeOut(){const df=S.ui.sim_df??1;const r=feeCalc(df);
 const steps=[];for(let x=-2;x<=3.0001;x+=.25)steps.push(+x.toFixed(2));const nets=steps.map(x=>feeCalc(x).net);
 let bi=0;nets.forEach((v,i)=>{if(v>nets[bi])bi=i});
 const line=Ch.line({labels:steps.map(x=>F.sgn(x,v=>F.n(v,2))),series:[{vals:nets,color:'var(--ac)',w:2.2}],h:190,fmt:v=>F.eurC(v),every:4,yMin:Math.min(0,...nets),
  marks:[{i:steps.indexOf(Math.round(df*4)/4),label:T('izbrano','selected')},{i:bi,label:T('optimum','optimum')}],
  tip:i=>`${F.sgn(steps[i],v=>F.n(v,2))} € / ${T('mes.','mo.')}\n|${T('Neto učinek 12 mes.','Net 12-month effect')}|${F.eurC(nets[i])}`});
 const tbl=(rows,lab)=>`<div class="tbl-wrap"><table class="t"><thead><tr><th>${lab}</th><th class="r">${T('Strank','Customers')}</th><th class="r">${T('Dodatni odhodi','Extra leavers')}</th><th class="r">${T('Neto 12 mes.','Net 12 mo.')}</th></tr></thead><tbody>${rows.map(([l,s])=>`<tr><td>${l}</td><td class="r">${F.nC(s.n*W)}</td><td class="r">${F.int(s.lv*W)}</td><td class="r ${cg(s.net)}">${F.eurC(s.net*W)}</td></tr>`).join('')}</tbody></table></div>`;
 return OTP.card(T(`Neto učinek v 12 mesecih je največji pri ${F.sgn(steps[bi],v=>F.n(v,2))} € na mesec`,`The 12-month net effect peaks at ${F.sgn(steps[bi],v=>F.n(v,2))} € a month`),T('Prizadete stranke, dodatni odhodi in neto učinek na prispevek','Affected customers, extra leavers and net effect on contribution'),
  `<div class="v8-res">${kp(T('Prizadete stranke','Affected customers'),F.nC(r.n))}${kp(T('Dodatni odhodi','Extra leavers'),F.int(r.lv),r.lv>0?'dn':r.lv<0?'up':'',F.pct(r.n?r.lv/r.n:0,2))}${kp(T('Sprememba provizij','Fee change'),F.eurC(r.gain),cg(r.gain))}${kp(T('Izgubljen prispevek','Lost contribution'),F.eurC(-r.lost),cg(-r.lost))}${kp(T('Neto učinek','Net effect'),F.eurC(r.net),cg(r.net))}${kp(T('CLV odhajajočih','CLV of leavers'),F.eurC(-r.clv),cg(-r.clv),T('dolgoročno','long term'))}</div>
  <div class="mt"><p class="sub" style="margin:0 0 6px">${T('Neto učinek glede na spremembo nadomestila','Net effect by fee change')}</p>${line}</div><div class="mt">${tbl(r.bySeg.map((s,i)=>[OTP.lbl('vseg',i),s]).filter(x=>x[1].n),T('Segment','Segment'))}</div><div class="mt">${tbl(r.byEng.map((s,i)=>[engL(i),s]).filter(x=>x[1].n),T('Angažiranost','Engagement'))}</div>
  <p class="note">${r.clv>Math.abs(r.net)&&df>0?T(`V 12 mesecih je učinek pozitiven, a izgubljena CLV odhajajočih (${F.eurC(r.clv)}) je večja od letnega neto učinka — podražitev se dolgoročno ne izplača brez predhodne aktivacije strank z nizko angažiranostjo, ki se nanjo najbolj odzovejo.`,`The 12-month effect is positive, but the CLV lost with leavers (${F.eurC(r.clv)}) exceeds the annual net effect — the price rise does not pay off long term unless low-engagement customers, who react most, are activated first.`):T(`V izbranem razponu je 12-mesečni neto učinek največji pri ${F.sgn(steps[bi],v=>F.n(v,2))} €/mes. Na spremembo se odzivajo predvsem stranke z nizko angažiranostjo.`,`Within the range shown, the 12-month net effect peaks at ${F.sgn(steps[bi],v=>F.n(v,2))} €/mo. Mainly low-engagement customers react to the change.`)}</p>`)}
// ================================================================ (b) obrestna mera vezanih depozitov
function depCalc(bps,eps,rep){const U=OTP.U;let B=0,n=0;for(const i of OTP.custIdx()){const t=U.dep[i]-U.sgt[i];if(t>0){B+=t;n++}}B*=W;n*=W;
 const d=bps/1e4,ref=M.ref[OTP.L],margin=ref*.32+.001;const base=.086;
 const retained=B*Math.min(base,Math.max(-base,eps/100*bps/10));   // zadržani / dodatni odtok
 const cost=B*(rep/100)*d;const gain=retained*(margin-d);const net=gain-cost;
 const be=B*(rep/100)*d>0&&(margin-d)>0?(B*(rep/100)*d)/((margin-d)*B)*100/(bps/10):null;  // potrebna semi-elastičnost (o. t. na 10 b. t.)
 return{B,n,cost,retained,gain,net,margin,base,be}}
function depView(){const bps=S.ui.sim_bps??25,eps=S.ui.sim_eps??.8,rep=S.ui.sim_rep??60;
 return `<div class="grid">
  ${OTP.card(T('Nastavitve','Settings'),T('Sprememba obrestne mere za vezane depozite in varčevanje','Change of the term deposit and savings rate'),`<div class="v8-ctl">${slider('sim_bps',-50,100,5,bps,T('Sprememba obrestne mere','Rate change'))}${slider('sim_eps',0,2,.05,eps,T('Semi-elastičnost (manj odtoka na +10 b. t.)','Semi-elasticity (less outflow per +10 bps)'))}${slider('sim_rep',20,100,5,rep,T('Delež stanja, ki se preceni v 12 mes.','Share of balance repriced within 12 mo.'))}</div>`,{cls:'s4'})}
  <div class="s8" id="v8-out">${depOut()}</div>
  <div class="s12">${ass([T('Osnova: stanje vezanih depozitov in varčevanja izbranih strank (stanje − vpogled).','Base: term deposit and savings balance of the selected customers (balance − sight).'),
   T(`Brez spremembe odteka pri varčevalcih približno ${F.pct(.086,1)} stanja na leto (opaženo v podatkih po padcu obrestnih mer).`,`Without a change, about ${F.pct(.086,1)} of the balance flows out per year (observed after rates fell).`),
   T('Semi-elastičnost: za vsakih +10 b. t. se letni odtok zmanjša za izbrano število odstotnih točk stanja (in obratno); omejeno z osnovnim odtokom.','Semi-elasticity: every +10 bps reduces the annual outflow by the chosen percentage points of balance (and vice versa); capped at the base outflow.'),
   T(`Marža na vezane depozite (FTP − izplačana obrestna mera) ≈ ${F.pct(M.ref[OTP.L]*.32+.001,2)}; zadržana sredstva prinesejo maržo, zmanjšano za povišanje.`,`Term deposit margin (FTP − rate paid) ≈ ${F.pct(M.ref[OTP.L]*.32+.001,2)}; retained funds earn the margin less the rate increase.`),
   T('Strošek = precenjeni del stanja × sprememba obrestne mere (12 mesecev).','Cost = repriced part of the balance × rate change (12 months).')])}</div>
 </div>`}
function depOut(){const bps=S.ui.sim_bps??25,eps=S.ui.sim_eps??.8,rep=S.ui.sim_rep??60;const r=depCalc(bps,eps,rep);
 const xs=[];for(let b=-50;b<=100;b+=5)xs.push(b);const nets=xs.map(b=>depCalc(b,eps,rep).net);let bi=0;nets.forEach((v,i)=>{if(v>nets[bi])bi=i});
 const line=Ch.line({labels:xs.map(b=>F.sgn(b,F.int)),series:[{vals:nets,color:'var(--ac)',w:2.2}],h:190,fmt:F.eurC,every:5,yMin:Math.min(0,...nets),marks:[{i:xs.indexOf(bps),label:T('izbrano','selected')},{i:bi,label:'optimum'}],tip:i=>`${F.sgn(xs[i],F.int)} ${T('b. t.','bps')}\n|${T('Neto učinek','Net effect')}|${F.eurC(nets[i])}`});
 return OTP.card(T(`Neto učinek je največji pri ${F.sgn(xs[bi],F.int)} b. t. (${F.eurC(nets[bi])})`,`The net effect peaks at ${F.sgn(xs[bi],F.int)} bps (${F.eurC(nets[bi])})`),T('Strošek višje obrestne mere proti zadržanim sredstvom','Cost of a higher rate versus retained funds'),
  `<div class="v8-res">${kp(T('Vezani depoziti in varčevanje','Term deposits & savings'),F.eurC(r.B),'',F.nC(r.n)+' '+T('strank','customers'))}${kp(T('Zadržana / izgubljena sredstva','Funds retained / lost'),F.eurC(r.retained),cg(r.retained))}${kp(T('Marža na zadržanih','Margin on retained'),F.eurC(r.gain),cg(r.gain))}${kp(T('Strošek obresti','Interest cost'),F.eurC(-r.cost),cg(-r.cost))}${kp(T('Neto učinek','Net effect'),F.eurC(r.net),cg(r.net))}</div>
  <div class="mt"><p class="sub" style="margin:0 0 6px">${T('Neto učinek glede na spremembo obrestne mere','Net effect by rate change')}</p>${line}</div>
  <p class="note">${T('Pri sedanjih maržah se povišanje obrestne mere za vse redko splača; bolje je ciljano povišanje za stranke z visoko verjetnostjo odtoka (glej Odliv) ali ponudba skladov.','At current margins a rate rise for everyone rarely pays off; a targeted rise for customers likely to move funds (see Churn) or a funds offer works better.')}</p>`)}
// ================================================================ (c) zadrževalna akcija
const RET=()=>D.camps.find(c=>c.id==='ret');
function retBase(){const U=OTP.U;const rows=[];for(const i of OTP.custIdx()){const p=U.pc[i]/1000,v=Math.max(0,U.clv[i]);rows.push({i,p,v,var:p*v})}rows.sort((a,b)=>b.var-a.var);return rows}
function retCalc(rows,pct,cpc,save){const k=Math.round(rows.length*pct/100);let saved=0,lv=0;for(let j=0;j<k;j++){saved+=rows[j].var*save/100;lv+=rows[j].p}
 const cost=k*W*cpc;return{k:k*W,saved:saved*W,cost,net:saved*W-cost,lv:lv*W,svN:lv*save/100*W}}
function retView(){const c=RET();const save0=Math.round((c.r_ctl-c.r_test)/c.r_ctl*100);
 const pct=S.ui.sim_n??10,cpc=S.ui.sim_cpc??c.unit_cost,save=S.ui.sim_save??save0;
 return `<div class="grid">
  ${OTP.card(T('Nastavitve','Settings'),T('Koliko strank z največjo vrednostjo v tveganju kontaktirati','How many customers with the highest value at risk to contact'),`<div class="v8-ctl">${slider('sim_n',1,50,1,pct,T('Kontaktiramo zgornjih','Contact the top'))}${slider('sim_cpc',2,40,.5,cpc,T('Strošek na kontakt','Cost per contact'))}${slider('sim_save',5,80,1,save,T('Relativno zmanjšanje odliva','Relative churn reduction'))}</div>`,{cls:'s4',note:T(`Privzeto iz kampanje »${c.sl}«: odliv ${F.pct(c.r_test)} v testni proti ${F.pct(c.r_ctl)} v kontrolni skupini.`,`Defaults from the "${c.en}" campaign: churn ${F.pct(c.r_test)} in test versus ${F.pct(c.r_ctl)} in control.`)})}
  <div class="s8" id="v8-out">${retOut()}</div>
  <div class="s12">${ass([T('Vrednost v tveganju = verjetnost odhoda v 3 mesecih (model odliva) × CLV (negativna CLV = 0).','Value at risk = probability of leaving within 3 months (churn model) × CLV (negative CLV = 0).'),
   T('Rešena vrednost = vrednost v tveganju × relativno zmanjšanje odliva, izmerjeno s kontrolno skupino.','Saved value = value at risk × relative churn reduction measured against a control group.'),
   T('Predpostavimo enak učinek pri vseh kontaktiranih; v praksi učinek pri manj ogroženih upade, zato je optimum previden.','We assume the same effect for everyone contacted; in practice it fades for lower-risk customers, so the optimum is conservative.'),
   T('Kapaciteta poslovalnic in kontaktnega centra ni omejena — v praksi omeji N.','Branch and contact-centre capacity is not capped here — in practice it limits N.')])}</div>
 </div>`}
function retOut(){const c=RET();const save0=Math.round((c.r_ctl-c.r_test)/c.r_ctl*100);const pct=S.ui.sim_n??10,cpc=S.ui.sim_cpc??c.unit_cost,save=S.ui.sim_save??save0;
 const rows=retBase();const r=retCalc(rows,pct,cpc,save);const xs=Array.from({length:50},(_,j)=>j+1);const nets=xs.map(x=>retCalc(rows,x,cpc,save).net);let bi=0;nets.forEach((v,i)=>{if(v>nets[bi])bi=i});
 const line=Ch.line({labels:xs.map(x=>x+' %'),series:[{vals:nets,color:'var(--ac)',w:2.2}],h:190,fmt:F.eurC,every:7,yMin:Math.min(0,...nets),marks:[{i:pct-1,label:T('izbrano','selected')},{i:bi,label:'optimum'}],tip:i=>`${T('Zgornjih','Top')} ${xs[i]} %\n|${T('Neto vrednost','Net value')}|${F.eurC(nets[i])}`});
 const top=rows.slice(0,8).map(x=>({_i:x.i,n:OTP.name(x.i),seg:OTP.lbl('vseg',OTP.U.vs[x.i]),p:x.p,clv:x.v*1,var:x.var}));
 return OTP.card(T(`Optimum: kontakt zgornjih ${xs[bi]} % prinese neto ${F.eurC(nets[bi])}`,`Optimum: contacting the top ${xs[bi]}% brings ${F.eurC(nets[bi])} net`),T('Rešena vrednost proti strošku kontaktov','Saved value versus contact cost'),
  `<div class="v8-res">${kp(T('Kontaktiranih strank','Customers contacted'),F.nC(r.k))}${kp(T('Pričakovani odhodi med njimi','Expected leavers among them'),F.int(r.lv))}${kp(T('Preprečeni odhodi','Prevented leavers'),F.int(r.svN),'up')}${kp(T('Rešena CLV','CLV saved'),F.eurC(r.saved),'up')}${kp(T('Strošek','Cost'),F.eurC(-r.cost),'dn')}${kp(T('Neto vrednost','Net value'),F.eurC(r.net),cg(r.net))}</div>
  <div class="mt"><div><p class="sub" style="margin:0 0 6px">${T(`Neto vrednost glede na obseg · optimum pri ${xs[bi]} %`,`Net value by reach · optimum at ${xs[bi]} %`)}</p>${line}</div>
  <div class="mt"><p class="sub" style="margin:0 0 6px">${T('Prvi na seznamu (klik odpre Stranko 360)','Top of the list (click opens Customer 360)')}</p>${OTP.table('v8ret',[{k:'n',l:T('Stranka','Customer')},{k:'seg',l:'Segment'},{k:'p',l:T('Tveganje','Risk'),r:1,fmt:v=>F.pct(v)},{k:'var',l:T('V tveganju','At risk'),r:1,fmt:v=>F.eur(v)}],top,{click:'cust'})}</div></div>`)}
})();
