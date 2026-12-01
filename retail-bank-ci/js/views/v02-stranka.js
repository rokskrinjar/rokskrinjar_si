/* 2 · Stranka 360 — iskanje, profil, produkti, časovnica, P&L stranke, tveganje, naslednje najboljše dejanje */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,U=OTP.U,W=OTP.W,Ch=OTP.Ch,esc=OTP.esc,L=OTP.L;
const H=OTP._H={};const loading={};
OTP.hist=(c,obj)=>{Object.assign(H,obj);loading[c]=2;if(S.view==='stranka')OTP.render()};
function loadHist(i){const c=i%64;if(loading[c])return;loading[c]=1;const s=document.createElement('script');s.src='data/h/'+String(c).padStart(2,'0')+'.js';s.onerror=()=>{loading[c]=3;OTP.render()};document.head.appendChild(s)}
const vatR=i=>U.pc[i]/1000*Math.max(0,U.clv[i]);
let EX=null;
function examples(){if(EX&&EX.lang===S.lang)return EX;const N=OTP.N;const act=[];for(let i=0;i<N;i++)if(U.cm[i]<0)act.push(i);
 const best=(arr,f)=>arr.reduce((b,i)=>f(i)>f(b)?i:b,arr[0]);
 const ex=[];
 ex.push([best(act,vatR),T('Največja vrednost v tveganju','Highest value at risk')]);
 const nact=act.filter(i=>U.ch[i]===1&&U.am[i]>=25&&U.am[i]<=L-4&&U.fs[i]<0);ex.push([best(nact,i=>U.clp[i]),T('Nova digitalna stranka brez plače','New digital customer, no salary')]);
 const sv=act.filter(i=>!OTP.owns(i,7)&&U.nb[i]===7);ex.push([best(sv,i=>OTP.prop(i,7)*U.dep[i]),T('Varčevalec — priložnost za sklade','Saver — fund opportunity')]);
 ex.push([best(act,i=>U.clv[i]),T('Najvišji CLV','Highest CLV')]);
 const ls=act.filter(i=>U.ss[i]>=L-3);ex.push([best(ls,i=>U.clv[i]),T('Nedavno izgubljen priliv plače','Recently lost salary inflow')]);
 const fam=act.filter(i=>U.cl[i]===2&&OTP.owns(i,5));ex.push([best(fam,i=>U.ct[i]),T('Družina s stanovanjskim kreditom','Family with a mortgage')]);
 const gone=[];for(let i=0;i<N;i++)if(U.cm[i]>=L-2)gone.push(i);ex.push([best(gone,i=>U.ct[i]),T('Stranka, ki je odšla','A customer who left')]);
 EX=ex.filter(e=>e[0]!=null);EX.lang=S.lang;return EX}
function search(q){q=q.trim().toLowerCase();if(q.length<2)return [];const out=[];const N=OTP.N;
 for(let i=0;i<N&&out.length<10;i++){if(OTP.name(i).toLowerCase().includes(q)||OTP.cid(i).toLowerCase().includes(q))out.push(i)}return out}
function nba(i){const p=U.pc[i]/1000,act=U.cm[i]<0;if(!act)return {t:T('Win-back','Win-back'),d:T('Stranka je odšla. Ponudba za vrnitev le, če je bil prispevek pozitiven.','The customer has left. Offer a win-back only if past contribution was positive.'),ch:T('Pismo + klic','Letter + call')};
 const dig=U.dg[i]&&U.lg[i]>=3;const ch=dig?T('Mobilna aplikacija (push + ponudba v aplikaciji)','Mobile app (push + in-app offer)'):U.br[i]>=3?T('Osebni bančnik v poslovalnici','Personal banker in branch'):T('Kontaktni center (klic)','Contact centre (call)');
 if((p>=.06&&p*Math.max(0,U.clv[i])>=250)||(p>=.12&&U.clv[i]>300))return {t:T('Zadrževalni pogovor','Retention conversation'),d:T(`Tveganje odhoda ${F.pct(p)} v 3 mesecih pri CLV ${F.eur(U.clv[i])}. Najprej razumeti razlog (glej dejavnike), nato ponudba.`,`Churn risk ${F.pct(p)} in 3 months with CLV ${F.eur(U.clv[i])}. First understand the reason (see drivers), then make an offer.`),ch:U.br[i]>=1?T('Osebni bančnik','Personal banker'):T('Kontaktni center','Contact centre')};
 if(!U.sal[i]&&U.age[i]<65&&U.emp[i]!==1)return {t:T('Prenos plače na banko','Move salary to the bank'),d:T('Brez priliva plače stranka ni primarna. Ponudba: brezplačno vodenje paketa 6 mesecev ob prenosu plače.','Without a salary inflow the bank is not primary. Offer: 6 months free bundle fee when salary is moved.'),ch};
 if(U.nb[i]>=0)return {t:T('Ponudba: ','Offer: ')+OTP.lbl('prod',U.nb[i]),d:T(`Najvišja pričakovana vrednost med produkti, ki jih stranka še nima (verjetnost ${F.pct(OTP.prop(i,U.nb[i]))}).`,`Highest expected value among products the customer does not hold yet (probability ${F.pct(OTP.prop(i,U.nb[i]))}).`),ch};
 return {t:T('Ohranjati odnos','Maintain relationship'),d:T('Brez nujnega ukrepa.','No urgent action.'),ch}}
OTP.view({id:'stranka',n:2,group:'str',
 sl:'Stranka 360',en:'Customer 360',
 dsl:'Vse o eni stranki na enem mestu: profil, produkti, finančni odnos skozi čas, prispevek, tveganje odhoda in naslednje najboljše dejanje.',
 den:'Everything about one customer in one place: profile, products, relationship over time, contribution, churn risk and the next best action.',
 qsl:'Kdo je stranka, koliko je vredna in kaj ji ponuditi?',qen:'Who is this customer, what are they worth and what should we offer?',
 render(){
  const ex=examples();if(S.cust==null)S.cust=ex[0][0];const i=S.cust;
  const act=U.cm[i]<0;const per=U.cl[i];const town=M.towns[U.t[i]].n,reg=M.regions[U.r[i]].name;
  const q=S.ui.q||'';const res=search(q);
  const side=`<div class="card"><div style="display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:18px" class="v2-top"><div style="position:relative"><h3>${T('Poišči stranko','Find a customer')}</h3><input type="search" id="v2q" placeholder="${T('Ime, priimek ali ID …','Name or ID …')}" value="${esc(q)}" autocomplete="off" style="margin-top:8px"><div id="v2res" style="margin-top:4px">${resHtml(res,q)}</div></div>
   <div><h3>${T('Zanimivi primeri','Interesting examples')}</h3><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${ex.map(([j,l])=>`<button type="button" class="btn" style="text-align:left;font-weight:500;padding:6px 10px;${j===i?'border-color:var(--brand);background:var(--brand-soft)':''}" data-cust="${j}"><span class="muted" style="font-size:11px;display:block">${l}</span>${esc(OTP.name(j))}</button>`).join('')}</div></div></div></div>
   <style>@media(max-width:700px){.v2-top{grid-template-columns:1fr!important}}</style>`;
  // glava
  const tags=[`<span class="pill brand">${OTP.lbl('vseg',U.vs[i])}</span>`,`<span class="pill">${OTP.lbl('life',U.lf[i])}</span>`,`<span class="pill" style="background:#fff;color:var(--ink)"><span class="dot" style="background:${OTP.persColor(per)}"></span>${OTP.lbl('persona',per)}</span>`,
   U.sal[i]?`<span class="pill good">${T('Primarna banka','Primary bank')}</span>`:`<span class="pill warn">${T('Brez priliva plače','No salary inflow')}</span>`,U.dg[i]?`<span class="pill">${T('Digitalni uporabnik','Digital user')}</span>`:'',!act?`<span class="pill bad">${T('Odšla','Left')} · ${OTP.mLong(U.cm[i]-1)}</span>`:''].join(' ');
  const ten=OTP.tenureY(i);
  const p=U.pc[i]/1000;const rs=OTP.reasons(i);const feats=(OTP.D.models.churn.reas||OTP.D.models.churn.feats)[S.lang];
  const a=nba(i);const bAvg=bankAvgP();const nm=esc(OTP.name(i));const nxt=a.t.startsWith(T('Ponudba: ','Offer: '))?T('ponuditi ','offer ')+a.t.slice(T('Ponudba: ','Offer: ').length).toLowerCase():a.t.charAt(0).toLowerCase()+a.t.slice(1);
  const rW=p>=.08?T('visokim','a high'):p>=Math.max(.03,bAvg*1.5)?T('povišanim','an elevated'):T('nizkim','a low');
  const hH=!act?T(`${nm} je odšla v ${OTP.mLong(U.cm[i]-1)}; v zadnjem letu je prinesla ${F.eur(U.ct[i])} prispevka.`,`${nm} left in ${OTP.mLong(U.cm[i]-1)}; the last year brought ${F.eur(U.ct[i])} of contribution.`)
   :T(`${nm} je stranka z ${rW} tveganjem odhoda in CLV ${F.eur(U.clv[i])} — naslednji korak: ${nxt}.`,`${nm} is a customer with ${rW} churn risk and a CLV of ${F.eur(U.clv[i])} — next step: ${nxt}.`);
  const hP=`${OTP.cid(i)} · ${U.age[i]} ${T('let','yrs')} · ${esc(town)}, ${esc(reg)} · ${OTP.lbl('emp',U.emp[i])}${U.inc[i]?` · ${T('neto dohodek','net income')} ${F.eur(U.inc[i])}`:''}<br>${T('Stranka od','Customer since')} ${U.am[i]>=0?OTP.mLong(U.am[i]):U.ay[i]} (${F.n(ten,1)} ${T('let','yrs')}) · ${T('kanal','via')} ${OTP.lbl('chan',U.ch[i])} · ${T('paket','bundle')} ${M.pkg[U.pk[i]]} ${F.eur2(M.pkgFee[U.pk[i]]+(U.pk[i]===1||U.pk[i]===2?1:0))}/${T('mes.','mo')}`;
  const nps=U.nps[i]>=0?`NPS <b>${U.nps[i]} / 10</b> · ${U.nps[i]>=9?T('promotor','promoter'):U.nps[i]<=6?T('kritik','detractor'):T('pasiven','passive')}`:`NPS: ${T('ni ankete','no survey')}`;
  const head=OTP.hero({h:hH,p:hP,items:[
   {k:T('Prispevek (12 mes.)','Contribution (12 mo.)'),v:F.eur(U.ct[i]),sub:`${T('segment povp.','segment avg.')} ${F.eur(segAvg(per,'ct'))}`},
   {k:'CLV',v:act?F.eur(U.clv[i]):'—',sub:act&&U.clp[i]>U.clv[i]+20?`${T('potencial','potential')} <span class="up">+${F.eur(U.clp[i]-U.clv[i])}</span>`:T('življenjska vrednost','lifetime value')},
   {k:T('Tveganje odhoda (3 mes.)','Churn risk (3 mo.)'),v:act?F.pct(p):'—',sub:act?`<span class="${p>bAvg*1.5?'dn':''}">${F.n(p/bAvg,1)}×</span> ${T('povprečja banke','bank average')}`:''},
   {k:T('Naslednji produkt','Next best product'),v:`<span style="font-size:19px">${U.nb[i]>=0&&act?OTP.lbl('prod',U.nb[i]):'—'}</span>`,sub:U.nb[i]>=0&&act?`${T('verjetnost','probability')} ${F.pct(OTP.prop(i,U.nb[i]))}`:''}],
   foot:[tags,`${T('Produktov','Products')}: <b>${OTP.nprod(i)} / 9</b> (${T('segment','segment')} ${F.n(segAvg(per,'np'),1)})`,nps]});
  const kp='';
  // produkti
  const prods=`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px">${Array.from({length:9},(_,k)=>{const o=OTP.owns(i,k),op=OTP.op(i,k);const pr=OTP.prop(i,k);
   return `<div style="border:1px solid ${o?'var(--brand-soft2)':'var(--line)'};background:${o?'var(--brand-soft)':'#fff'};border-radius:9px;padding:9px 10px"><div style="font-weight:600;font-size:12.8px">${OTP.lbl('prod',k)}</div><div class="muted" style="font-size:11.8px;margin-top:2px">${o?(op>=0?T('od ','since ')+OTP.mShort(op):T('pred 2024','before 2024')):k>=2&&act?`${T('verjetnost','probability')} <b style="color:var(--ink)">${F.pct(pr)}</b>${U.nb[i]===k?` · <b style="color:var(--brand-d)">NBO</b>`:''}`:T('nima','not held')}</div></div>`}).join('')}</div>`;
  const bal=`<dl class="kv" style="margin-top:12px"><dt>${T('Depoziti','Deposits')}</dt><dd>${F.eur(U.dep[i])} <span class="muted">(${T('vpogled','sight')} ${F.eur(U.sgt[i])})</span></dd><dt>${T('Skladi','Funds')}</dt><dd>${F.eur(U.aum[i])}</dd><dt>${T('Stanovanjski kredit','Mortgage')}</dt><dd>${F.eur(U.hl[i])}</dd><dt>${T('Drugi krediti in kartice','Other loans & cards')}</dt><dd>${F.eur(U.cln[i])}</dd></dl>`;
  // zgodovina
  const h=H[i];let hist,finT=null;
  if(!h){loadHist(i);hist=`<div class="loading">${loading[i%64]===3?T('Zgodovine ni mogoče naložiti (odpri prek strežnika).','History could not be loaded (open via a web server).'):T('Nalagam zgodovino …','Loading history …')}</div>`}
  else{const ms=Array.from({length:OTP.M.T},(_,m)=>m);const lab=ms.map(OTP.mLab);const al=h[8];const nz=(a)=>a.map((v,m)=>al[m]?v:null);
   const fin=Ch.line({labels:lab,every:6,h:200,series:[{vals:nz(h[0]),color:'var(--c1)',name:T('Depoziti','Deposits'),area:1},{vals:nz(h[1]),color:'var(--c3)',name:T('Skladi','Funds')},{vals:nz(h[2]),color:'var(--c4)',name:T('Krediti','Loans')}],fmt:F.eurC,
    marks:(()=>{const mk=[...(U.ss[i]>=0?[{i:U.ss[i],label:T('izguba plače','salary lost')}]:[]),...(U.cm[i]>=0?[{i:U.cm[i]-1,label:T('odhod','left')}]:[])];
     if((U.pk[i]===1||U.pk[i]===2)&&(U.cm[i]<0||U.cm[i]>16))mk.push({i:16,label:T('paket +1 €','bundle +€1')});
     ['sal','fund','prem','onb','ret','cc'].forEach((k,j)=>{if(OTP.flag(i,j)===1){const c=OTP.D.camps.find(x=>x.id===k);if(c)mk.push({i:c.m0,label:T('kampanja','campaign')})}});
     mk.sort((x,y)=>x.i-y.i);return mk.filter((x,k)=>k===0||x.i-mk[k-1].i>=4).slice(0,4)})(),
    tip:m=>`${OTP.mLong(m)}\nvar(--c1)|${T('Depoziti','Deposits')}|${F.eur(h[0][m])}\nvar(--c3)|${T('Skladi','Funds')}|${F.eur(h[1][m])}\nvar(--c4)|${T('Krediti','Loans')}|${F.eur(h[2][m])}\n|${T('Priliv plače','Salary inflow')}|${h[6][m]?T('da','yes'):T('ne','no')}`});
   const strip=`<div style="display:grid;grid-template-columns:repeat(${OTP.M.T},1fr);gap:2px;margin:6px 0 0 48px">${ms.map(m=>`<div data-tip="${esc(OTP.mLong(m)+'\n|'+T('Priliv plače','Salary inflow')+'|'+(al[m]?(h[6][m]?T('da','yes'):T('ne','no')):'—'))}" style="height:10px;border-radius:2px;background:${!al[m]?'var(--line2)':h[6][m]?'var(--good)':'var(--q3)'}"></div>`).join('')}</div><div class="legend" style="margin-left:48px"><span><i style="background:var(--good)"></i>${T('priliv plače','salary inflow')}</span><span><i style="background:var(--q3)"></i>${T('brez priliva','no inflow')}</span></div>`;
   const actv=Ch.cols({labels:lab,every:6,h:170,series:[{kind:'ac',vals:nz(h[3]),color:'var(--c2)'},{kind:'line',vals:nz(h[4]),color:'var(--c4)',w:1.8}],fmt:v=>F.n(v),tip:m=>`${OTP.mLong(m)}\nvar(--c2)|${T('Prijave v aplikacijo','App logins')}|${h[3][m]}\nvar(--c4)|${T('Kartične transakcije','Card transactions')}|${h[4][m]}\n|${T('Obiski poslovalnice','Branch visits')}|${h[5][m]}`});
   const ctb=Ch.cols({labels:lab,every:6,h:150,series:[{kind:'ac',vals:nz(h[7]),color:m=>h[7][m]<0?'var(--bad)':'var(--ac)'}],fmt:v=>F.eur(v),tip:m=>`${OTP.mLong(m)}\n|${T('Prispevek','Contribution')}|${F.eur2(h[7][m])}`});
   const d0=h[0][Math.max(0,L-12)],d1=h[0][L];finT=al[L]&&al[Math.max(0,L-12)]&&d0>100?T(`Depoziti so se v zadnjem letu ${d1>=d0?'povečali':'zmanjšali'} za ${F.pct(Math.abs(d1/d0-1),0)}`,`Deposits ${d1>=d0?'grew':'fell'} by ${F.pct(Math.abs(d1/d0-1),0)} over the last year`):null;
   hist={fin:fin+OTP.legend([[T('Depoziti','Deposits'),'var(--c1)','l'],[T('Skladi','Funds'),'var(--c3)','l'],[T('Krediti','Loans'),'var(--c4)','l']])+strip,actv:actv+OTP.legend([[T('Prijave v aplikacijo','App logins'),'var(--c2)'],[T('Kartične transakcije','Card transactions'),'var(--c4)','l']]),ctb}}
  // P&L
  const wf=Ch.waterfall({steps:[{l:T('NOP depoziti','NII deposits'),v:U.rd[i]},{l:T('NOP krediti','NII loans'),v:U.rl[i]},{l:T('Provizije','Fees'),v:U.rf[i]},{l:T('Stroški strežbe','Cost to serve'),v:-U.co[i]},{l:T('Strošek tveganja','Risk cost'),v:-U.rk[i]},{l:T('Prispevek','Contribution'),v:U.ct[i],total:1}],h:250,W:400,wrap:10,fmt:F.eur});
  // tveganje
  const riskBody=act?`<div class="row"><div class="big">${F.pct(p)}</div><div class="muted" style="font-size:12.5px">${T('verjetnost odhoda v 3 mesecih','probability of leaving within 3 months')}<br>${T('povprečje banke','bank average')} ${F.pct(bankAvgP())}</div></div>
   <div class="mt">${rs.length?Ch.hbar(rs.map((r,k)=>({l:feats[r],v:3-k,c:'var(--bad)',txt:'#'+(k+1)})),{lw:220}):`<p class="muted">${T('Ni izrazitih dejavnikov tveganja.','No pronounced risk drivers.')}</p>`}</div><p class="note">${T('Dejavniki so izračunani za to stranko: koliko bi se tveganje znižalo, če bi bil dejavnik na »zdravi« ravni.','Drivers are computed for this customer: how much the risk would drop if the factor were at a "healthy" level.')}</p>`:`<p>${T('Stranka je odšla v ','The customer left in ')}${OTP.mLong(U.cm[i]-1)}.</p>${U.ss[i]>=0?`<p class="muted">${T('Priliv plače je izgubila ','Salary inflow was lost ')}${U.cm[i]-1-U.ss[i]} ${T('mesecev pred odhodom — tipičen zgodnji signal.','months before leaving — a typical early signal.')}</p>`:''}`;
  const nbaBody=`<div class="insight ${act&&p>=.08?'bad':'opp'}" style="border-left-width:3px"><div class="t">${a.t}</div><div class="muted" style="font-size:12.8px">${a.d}</div><div class="r"><span>${T('Kanal','Channel')}</span><div>${a.ch}</div></div></div>`;
  // kampanje
  const CN=OTP.D.camps;const KEYS=['sal','fund','prem','onb','ret','cc'];const inC=KEYS.map((k,j)=>[k,OTP.flag(i,j)]).filter(x=>x[1]>0);
  const campBody=inC.length?`<div style="display:grid;gap:6px">${inC.map(([k,f])=>{const c=CN.find(x=>x.id===k);return `<div class="row" style="justify-content:space-between"><span>${T(c.sl,c.en)} <span class="muted" style="font-size:12px">· ${OTP.mShort(c.m0)}</span></span><span class="pill ${f===1?'brand':''}">${f===1?T('testna skupina','test group'):T('kontrolna skupina','control group')}</span></div>`}).join('')}</div>`:`<p class="muted">${T('Stranka ni bila vključena v merjene kampanje.','The customer was not part of measured campaigns.')}</p>`;
  // primerjava s segmentom
  const cmp=[[T('Prispevek (12 mes.)','Contribution (12 mo.)'),U.ct[i],segAvg(per,'ct'),F.eur],[T('Depoziti','Deposits'),U.dep[i],segAvg(per,'dep'),F.eur],[T('Prijave / mes.','Logins / mo.'),U.lg[i],segAvg(per,'lg'),v=>F.n(v,0)],[T('Kartične transakcije / mes.','Card txns / mo.'),U.tx[i],segAvg(per,'tx'),v=>F.n(v,0)]];
  const cmpBody=`<div class="tbl-wrap"><table class="t"><thead><tr><th></th><th class="r">${T('Stranka','Customer')}</th><th class="r">${T('Povp. segmenta','Segment avg.')}</th></tr></thead><tbody>${cmp.map(([l,a,b,f])=>`<tr><td>${l}</td><td class="r"><b>${f(a)}</b></td><td class="r muted">${f(b)}</td></tr>`).join('')}</tbody></table></div><p class="note">${T('Segment','Segment')}: ${OTP.lbl('persona',per)}</p>`;
  return `${side}<div class="mt">${head}${kp}
   <div class="grid mt">
    ${OTP.card(T('Naslednje najboljše dejanje','Next best action'),T('Priporočilo za svetovalca','Recommendation for the adviser'),nbaBody,{cls:'s6'})}
    ${OTP.card(act?T(`Tveganje odhoda je ${F.n(p/bAvg,1)}× povprečje banke`,`Churn risk is ${F.n(p/bAvg,1)}× the bank average`):T('Stranka je odšla','The customer has left'),T('Model odliva · glavni dejavniki','Churn model · main drivers'),riskBody,{cls:'s6'})}
    ${OTP.card(T(`Ima ${OTP.nprod(i)} od 9 produktov${U.nb[i]>=0&&act?'; največja priložnost: '+OTP.lbl('prod',U.nb[i]):''}`,`Holds ${OTP.nprod(i)} of 9 products${U.nb[i]>=0&&act?'; biggest opportunity: '+OTP.lbl('prod',U.nb[i]):''}`),T('Kaj ima in kaj bi verjetno sklenila','What they hold and what they would likely take'),prods+bal,{cls:'s12'})}
    ${OTP.card(finT||T('Finančni odnos skozi čas','Relationship over time'),T('Stanja ob koncu meseca · 36 mesecev','Month-end balances · 36 months'),typeof hist==='string'?hist:hist.fin,{cls:'s8'})}
    ${OTP.card(U.ct[i]>=0?T(`Stranka prinese ${F.eur(U.ct[i])} prispevka na leto`,`The customer brings ${F.eur(U.ct[i])} contribution a year`):T(`Stranka je neprofitna: ${F.eur(U.ct[i])} na leto`,`The customer is unprofitable: ${F.eur(U.ct[i])} a year`),T('P&L zadnjih 12 mesecev','P&L over the last 12 months'),wf,{cls:'s4'})}
    ${OTP.card(T('Aktivnost','Activity'),T('Digitalno in kartice po mesecih','Digital and cards by month'),typeof hist==='string'?'':hist.actv,{cls:'s6'})}
    ${OTP.card(T('Prispevek po mesecih','Contribution by month'),'',typeof hist==='string'?'':hist.ctb,{cls:'s6'})}
    ${OTP.card((()=>{const sa=segAvg(per,'ct');return sa>0?T(`Prispevek je ${F.n(U.ct[i]/sa,1)}× povprečja segmenta`,`Contribution is ${F.n(U.ct[i]/sa,1)}× the segment average`):T('Primerjava s segmentom','Compared with segment')})(),T('Stranka proti povprečju vedenjskega segmenta','Customer vs behavioural-segment average'),cmpBody,{cls:'s6'})}
    ${OTP.card(T('Kampanje','Campaigns'),T('Merjene pobude, v katerih je sodelovala','Measured initiatives the customer was part of'),campBody,{cls:'s6'})}
   </div></div>`},
 after(el){const inp=el.querySelector('#v2q');if(!inp)return;inp.addEventListener('input',()=>{S.ui.q=inp.value;el.querySelector('#v2res').innerHTML=resHtml(search(inp.value),inp.value)});
  if(S.ui.qFocus){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);S.ui.qFocus=0}}
});
function resHtml(res,q){if(!q||q.trim().length<2)return `<p class="note" style="margin:4px 0 0">${T('Vpiši vsaj 2 znaka. Primer: Novak, K-24','Type at least 2 characters. E.g. Novak, K-24')}</p>`;
 if(!res.length)return `<p class="note">${T('Ni zadetkov.','No matches.')}</p>`;
 return `<div style="display:grid;gap:2px;max-height:260px;overflow:auto">${res.map(j=>`<button type="button" data-cust="${j}" style="text-align:left;border:0;background:none;padding:6px 6px;border-radius:6px;cursor:pointer" onmouseover="this.style.background='var(--line2)'" onmouseout="this.style.background='none'"><b style="font-weight:600">${esc(OTP.name(j))}</b> <span class="muted" style="font-size:11.5px">${OTP.cid(j)} · ${U.age[j]} · ${esc(M.regions[U.r[j]].name)}${U.cm[j]>=0?' · '+T('odšla','left'):''}</span></button>`).join('')}</div>`}
let SA=null;
function segAvg(p,k){if(!SA){SA={};for(let c=0;c<7;c++)SA[c]={n:0,ct:0,dep:0,lg:0,tx:0,np:0};for(let i=0;i<OTP.N;i++){if(U.cm[i]>=0)continue;const o=SA[U.cl[i]];o.n++;o.ct+=U.ct[i];o.dep+=U.dep[i];o.lg+=U.lg[i];o.tx+=U.tx[i];o.np+=OTP.nprod(i)}}
 const o=SA[p];return o[k]/Math.max(1,o.n)}
let BA=null;function bankAvgP(){if(BA==null){let s=0,n=0;for(let i=0;i<OTP.N;i++)if(U.cm[i]<0){s+=U.pc[i];n++}BA=s/n/1000}return BA}
})();
