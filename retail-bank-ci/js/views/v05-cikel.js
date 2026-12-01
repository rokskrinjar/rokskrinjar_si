/* 5 · Življenjski cikel — pridobivanje, aktivacija v 90 dneh, kohorte zadržanja, pot produktov, staž */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,W=OTP.W,Ch=OTP.Ch,U=OTP.U,L=OTP.L,esc=OTP.esc;
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
if(!document.getElementById('v5-css')){const st=document.createElement('style');st.id='v5-css';st.textContent='.v5-t td{white-space:nowrap}';document.head.appendChild(st)}
const CHC=['var(--c5)','var(--c1)','var(--c2)','var(--c4)'];
const TEN=[[0,1,'< 1'],[1,3,'1–3'],[3,5,'3–5'],[5,10,'5–10'],[10,20,'10–20'],[20,99,'20+']];
const act90=i=>U.fs[i]>=U.am[i]&&U.fs[i]-U.am[i]<=3;
const aliveAt=(i,m)=>U.cm[i]<0||U.cm[i]>m;
function surv(g,k0,K){const out=[];for(let k=0;k<=K;k++){if(k<k0){out.push(null);continue}const obs=g.filter(i=>U.am[i]+k<=L);if(obs.length<25){out.push(null);continue}
 const base=k0?obs.filter(i=>aliveAt(i,U.am[i]+k0)):obs;out.push(base.length?base.filter(i=>aliveAt(i,U.am[i]+k)).length/base.length:null)}return out}
function xsell(i){let best=99,bk=-1;for(let k=1;k<9;k++){const o=OTP.op(i,k);if(o>U.am[i]&&o<best){best=o;bk=k}}return bk<0?null:{k:bk,m:best-U.am[i]}}
function opened(i){const a=[];for(let k=1;k<9;k++){const o=OTP.op(i,k);if(o>=0&&o>U.am[i])a.push([o,k])}return a.sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x[1])}
OTP.view({id:'cikel',n:5,group:'str',
 sl:'Življenjski cikel',en:'Customer lifecycle',
 dsl:'Kako nove stranke pridemo, ali banko začnejo uporabljati kot primarno (priliv plače v 90 dneh), koliko jih ostane in kateri produkt sledi kateremu.',
 den:'How new customers arrive, whether they start using the bank as their primary bank (salary inflow within 90 days), how many stay and which product follows which.',
 qsl:'Kako se stranke razvijajo od pridobitve naprej in kje jih izgubimo?',qen:'How do customers develop after acquisition and where do we lose them?',
 render(){
  const all=OTP.custIdx({all:true});const nw=all.filter(i=>U.am[i]>=0);
  if(!nw.length)return `<div class="card empty">${T('Za izbrane filtre ni novih strank.','No new customers for the selected filters.')}</div>`;
  const inR=(i,a,b)=>U.am[i]>=a&&U.am[i]<=b;
  const n12=nw.filter(i=>inR(i,L-11,L)),p12=nw.filter(i=>inR(i,L-23,L-12));
  const mob=g=>g.length?g.filter(i=>U.ch[i]===1).length/g.length:0;
  const actG=nw.filter(i=>inR(i,L-14,L-3));const actR=avg(actG.map(act90));
  const actBy=c=>{const g=actG.filter(i=>U.ch[i]===c);return g.length?avg(g.map(act90)):0};
  const r12G=nw.filter(i=>inR(i,L-23,L-12));const r12=avg(r12G.map(i=>aliveAt(i,U.am[i]+12)?1:0));
  const xs=nw.map(i=>({i,x:xsell(i)}));const xsM=xs.filter(o=>o.x).map(o=>o.x.m);
  const dNew=p12.length?n12.length/p12.length-1:0;
  const hero=OTP.hero({h:T(`Novih strank je ${F.pct(Math.abs(dNew),0)} ${dNew>=0?'več':'manj'} kot lani, a le ${F.pct(actR,0)} jih v 90 dneh prenese plačo.`,`New customers are ${dNew>=0?'up':'down'} ${F.pct(Math.abs(dNew),0)} on last year, but only ${F.pct(actR,0)} move their salary within 90 days.`),
   p:T(`Prek aplikacije pride ${F.pct(mob(n12),0)} novih strank. Med strankami, pridobljenimi pred 3–14 meseci, se jih iz aplikacije aktivira ${F.pct(actBy(1),0)}, iz poslovalnice ${F.pct(actBy(0),0)} — aktivacija je ključ do zadržanja.`,`${F.pct(mob(n12),0)} of new customers come through the app. Of customers acquired 3–14 months ago, ${F.pct(actBy(1),0)} from the app activate versus ${F.pct(actBy(0),0)} from branches — activation is the key to retention.`),
   items:[
    {k:T('Nove stranke · 12 mes.','New customers · 12 mo.'),v:F.nC(n12.length*W),sub:`<span class="${dNew>=0?'up':'dn'}">${F.dpct(dNew,0)}</span> ${T('proti lani','vs last year')}`},
    {k:T('Delež prek aplikacije','Share via the app'),v:F.pct(mob(n12),0),sub:`${F.pp(mob(n12)-mob(p12),0)} ${T('proti lani','vs last year')}`},
    {k:T('Aktivacija v 90 dneh','90-day activation'),v:F.pct(actR,0),sub:`${T('aplikacija','app')} ${F.pct(actBy(1),0)} · ${T('poslovalnica','branch')} ${F.pct(actBy(0),0)}`,tip:T('Aktivacija v 90 dneh\n|priliv plače v prvih treh mesecih|\n|stranke, pridobljene pred 3–14 meseci|','90-day activation\n|salary inflow in the first three months|\n|customers acquired 3–14 months ago|')},
    {k:T('Zadržanje po 12 mesecih','12-month retention'),v:F.pct(r12,0),sub:T('nove stranke','new customers')}],
   foot:[`${T('Do drugega produkta (mediana)','Time to second product (median)')}: <b>${xsM.length?F.n(OTP.q(xsM,.5),0)+T(' mes.',' mo.'):'–'}</b> · ${F.pct(xsM.length/nw.length,0)} ${T('ga ima','have one')}`]});
  // --- pridobivanje po mesecih in kanalih
  const byM=[0,1,2,3].map(c=>Array.from({length:M.T},(_,m)=>0));nw.forEach(i=>byM[U.ch[i]][U.am[i]]+=W);
  const totM=Array.from({length:M.T},(_,m)=>byM.reduce((s,a)=>s+a[m],0));
  const acq=Ch.cols({labels:Array.from({length:M.T},(_,m)=>OTP.mLab(m)),stack:1,every:3,h:220,
   series:[0,1,2,3].map(c=>({kind:'ac',vals:byM[c],color:CHC[c]})).concat([{kind:'line',vals:totM,color:'transparent',w:0}]),
   tip:m=>`${OTP.mLong(m)}\n`+[3,2,1,0].map(c=>`${CHC[c]}|${OTP.lbl('chan',c)}|${F.nC(byM[c][m])}`).join('\n')+`\n|${T('Skupaj','Total')}|${F.nC(totM[m])}`});
  // --- aktivacija po kanalu in četrtletju
  const elig=nw.filter(i=>U.am[i]<=L-3);
  const actCh=[0,1,2,3].map(c=>{const g=elig.filter(i=>U.ch[i]===c);return {l:OTP.lbl('chan',c),v:avg(g.map(act90)),c:CHC[c],txt:F.pct(avg(g.map(act90)),0),tip:`${OTP.lbl('chan',c)}\n|${T('nove stranke','new customers')}|${F.nC(g.length*W)}\n|${T('aktivacija v 90 dneh','90-day activation')}|${F.pct(avg(g.map(act90)))}`}});
  const qOf=m=>Math.max(0,Math.floor((m-1)/3));const nQ=qOf(L-3)+1;
  const qLab=q=>{const m=Math.min(L,q*3+1);const o=M.months[m];return 'Q'+(Math.floor(o.mo/3)+1)+" '"+String(o.y).slice(2)};
  const actQ=[0,1,2,3].map(c=>Array.from({length:nQ},(_,q)=>{const g=elig.filter(i=>U.ch[i]===c&&qOf(U.am[i])===q);return g.length>=12?avg(g.map(act90)):null}));
  const onb=OTP.D.camps.find(c=>c.id==='onb');const onbB=onb&&qOf(onb.m0)<nQ?[{from:Math.max(0,qOf(onb.m0)-.5),to:Math.min(nQ-1,qOf(onb.m1)+.5),color:'rgba(95,125,153,.10)',label:T('kampanja aktivacije','activation campaign')}]:[];
  const actLine=Ch.line({labels:Array.from({length:nQ},(_,q)=>qLab(q)),series:[0,1,2,3].map(c=>({vals:actQ[c],color:CHC[c],w:c===1?2.8:1.8,name:OTP.lbl('chan',c)})),bands:onbB,h:220,fmt:v=>F.pct(v,0),yMin:0,yMax:1,
   tip:q=>qLab(q)+'\n'+[0,1,2,3].map(c=>`${CHC[c]}|${OTP.lbl('chan',c)}|${actQ[c][q]==null?'–':F.pct(actQ[c][q],0)}`).join('\n')});
  // --- kohorte zadržanja
  const CO=[[0,6,'H1 2024'],[7,12,'H2 2024'],[13,18,'H1 2025'],[19,24,'H2 2025'],[25,30,'H1 2026']];
  const coCol=['var(--q2)','var(--q3)','var(--q4)','var(--q5)','var(--ac)'];
  const K=24;const coS=CO.map(([a,b])=>surv(nw.filter(i=>inR(i,a,b)),0,K));
  const ret=Ch.line({labels:Array.from({length:K+1},(_,k)=>String(k)),series:coS.map((v,j)=>({vals:v,color:coCol[j],w:j===4?2.6:1.8,name:CO[j][2],short:CO[j][2]})),h:240,fmt:v=>F.pct(v,0),every:3,yMin:Math.max(0,Math.floor(Math.min(...coS.flat().filter(x=>x!=null))*10)/10-.1),endLabels:1,
   tip:k=>`${k} ${T('mesecev po pridobitvi','months after acquisition')}\n`+coS.map((v,j)=>`${coCol[j]}|${CO[j][2]}|${v[k]==null?'–':F.pct(v[k])}`).join('\n')});
  // --- aktivirani vs neaktivirani
  const aG=elig.filter(act90),nG=elig.filter(i=>!act90(i));
  const sA=surv(aG,3,K),sN=surv(nG,3,K);
  const k12=Math.min(15,K);const lossA=sA[k12]!=null?1-sA[k12]:null,lossN=sN[k12]!=null?1-sN[k12]:null;
  const actRet=Ch.line({labels:Array.from({length:K+1},(_,k)=>String(k)),series:[{vals:sA,color:'var(--ac)',w:2.6,name:T('aktivirani','activated'),short:T('aktivirani','activated')},{vals:sN,color:'var(--py-l)',w:2.6,name:T('brez plače','no salary'),short:T('brez plače','no salary')}],h:240,fmt:v=>F.pct(v,0),every:3,yMin:.6,yMax:1,endLabels:1,
   tip:k=>`${k} ${T('mesecev po pridobitvi','months after acquisition')}\nvar(--ac)|${T('priliv plače v 90 dneh','salary within 90 days')}|${sA[k]==null?'–':F.pct(sA[k])}\nvar(--py)|${T('brez priliva','no salary inflow')}|${sN[k]==null?'–':F.pct(sN[k])}`});
  let lq=nQ-1;while(lq>0&&(actQ[0][lq]==null||actQ[1][lq]==null))lq--;const gapQ=actQ[0][lq]!=null&&actQ[1][lq]!=null?actQ[0][lq]-actQ[1][lq]:null;
  // --- pot produktov
  const pj=S.ui.v5_pj||'new';
  const pool=pj==='new'?nw:all.filter(i=>U.am[i]<0);
  const seqs=pool.map(opened).filter(s=>s.length);
  const first=new Array(9).fill(0),second=new Array(9).fill(0);seqs.forEach(s=>{first[s[0]]++;if(s.length>1)second[s[1]]++});
  const fr=[1,2,3,4,5,6,7,8].map(k=>({l:OTP.lbl('prod',k),v:first[k]/seqs.length,v2:second[k]/seqs.length,txt:F.pct(first[k]/seqs.length,0),tip:`${OTP.lbl('prod',k)}\n|${T('prvi dodatni produkt','first added product')}|${F.nC(first[k]*W)}\n|${T('drugi dodatni produkt','second added product')}|${F.nC(second[k]*W)}`})).sort((a,b)=>b.v-a.v);
  const tr=Array.from({length:9},()=>new Array(9).fill(0));seqs.forEach(s=>{for(let j=0;j+1<s.length;j++)tr[s[j]][s[j+1]]++});
  const rk=[1,2,3,4,5,6,7,8].filter(k=>tr[k].reduce((a,b)=>a+b,0)>=5);const ck=[1,2,3,4,5,6,7,8];
  const short=k=>OTP.lbl('prod',k).replace(' / TRR','').replace('Varčevanje in depoziti',T('Varčevanje','Savings')).replace('Savings & deposits','Savings').replace('Potrošniški kredit',T('Potr. kredit','Cons. loan')).replace('Stanovanjski kredit',T('Stan. kredit','Mortgage')).replace('Kreditna kartica',T('Kred. kartica','Credit card')).replace('Debetna kartica',T('Deb. kartica','Debit card')).replace('Vzajemni skladi',T('Skladi','Funds'));
  const trH=rk.length?Ch.heat({rows:rk.map(short),cols:ck.map(short),corner:T('Prej \\ nato','From \\ next'),
   val:(a,b)=>{const s=tr[rk[a]].reduce((x,y)=>x+y,0);return s?tr[rk[a]][ck[b]]/s:null},txt:(a,b)=>{const s=tr[rk[a]].reduce((x,y)=>x+y,0);return s&&tr[rk[a]][ck[b]]?F.pct(tr[rk[a]][ck[b]]/s,0):'·'},
   tip:(a,b)=>`${OTP.lbl('prod',rk[a])} → ${OTP.lbl('prod',ck[b])}\n|${T('stranke','customers')}|${F.nC(tr[rk[a]][ck[b]]*W)}`}):`<p class="empty">${T('Premalo podatkov.','Not enough data.')}</p>`;
  // --- tabela po kanalih
  const chRows=[0,1,2,3].map(c=>{const g=nw.filter(i=>U.ch[i]===c);const e=g.filter(i=>U.am[i]<=L-3),e12=g.filter(i=>U.am[i]<=L-12);const xm=g.map(xsell).filter(Boolean).map(x=>x.m);
   return {_i:c,c:OTP.lbl('chan',c),n:g.length*W,n12:g.filter(i=>U.am[i]>=L-11).length*W,a:avg(e.map(act90)),x12:e12.length?avg(e12.map(i=>{const x=xsell(i);return x&&x.m<=12?1:0})):null,md:xm.length?OTP.q(xm,.5):null,r12:e12.length?avg(e12.map(i=>aliveAt(i,U.am[i]+12)?1:0)):null,clv:avg(g.filter(i=>U.cm[i]<0).map(i=>U.clv[i]))}});
  const chT=OTP.table('v5ch',[{k:'c',l:T('Kanal pridobitve','Acquisition channel'),fmt:(v,r)=>`<span class="dot" style="background:${CHC[r._i]}"></span>${esc(v)}`},{k:'n',l:T('Nove (36 m.)','New (36 mo.)'),r:1,fmt:v=>F.nC(v)},{k:'n12',l:T('Zadnjih 12 m.','Last 12 mo.'),r:1,fmt:v=>F.nC(v)},{k:'a',l:T('Aktivacija 90 d','90-day activation'),r:1,fmt:v=>F.pct(v,0)},{k:'x12',l:T('2. produkt v 12 m.','2nd product in 12 mo.'),r:1,fmt:v=>v==null?'–':F.pct(v,0)},{k:'md',l:T('Mediana do 2. prod.','Median to 2nd prod.'),r:1,fmt:v=>v==null?'–':F.n(v,0)+T(' m.',' mo.')},{k:'r12',l:T('Zadržanje 12 m.','12-mo. retention'),r:1,fmt:v=>v==null?'–':F.pct(v,0)},{k:'clv',l:T('Povp. CLV','Avg CLV'),r:1,fmt:F.eur}],chRows,{}).replace('class="tbl-wrap"','class="tbl-wrap v5-t"');
  // --- staž proti prispevku
  const act=all.filter(i=>U.cm[i]<0);const tg=TEN.map(b=>act.filter(i=>{const y=OTP.tenureY(i);return y>=b[0]&&y<b[1]}));
  const tv=tg.map(g=>avg(g.map(i=>U.ct[i])));
  const tenC=Ch.cols({labels:TEN.map(b=>b[2]+T(' let',' yrs')),series:[{kind:'ac',vals:tv,color:i=>tv[i]<0?'var(--bad)':'var(--ac)'}],h:210,fmt:F.eur,labelsOn:1,labelFmt:v=>F.n(v,0),
   tip:j=>`${TEN[j][2]} ${T('let staža','years tenure')}\n|${T('stranke','customers')}|${F.nC(tg[j].length*W)}\n|${T('prispevek / leto','contribution / yr')}|${F.eur(tv[j])}\n|${T('produktov','products')}|${F.n(avg(tg[j].map(OTP.nprod)),1)}\n|${T('priliv plače','salary inflow')}|${F.pct(avg(tg[j].map(i=>U.sal[i])),0)}`});
  const tMax=tv.reduce((b,v,j)=>v>tv[b]?j:b,0);
  // --- življenjske faze
  const lfRows=[0,1,2,3,4].map(l=>{const g=act.filter(i=>U.lf[i]===l);const nb={};g.forEach(i=>{if(U.nb[i]>=0)nb[U.nb[i]]=(nb[U.nb[i]]||0)+1});const tb=Object.entries(nb).sort((a,b)=>b[1]-a[1])[0];
   return {_i:l,l:OTP.lbl('life',l),n:g.length*W,sh:g.length/(act.length||1),age:avg(g.map(i=>U.age[i])),p:avg(g.map(OTP.nprod)),s:avg(g.map(i=>U.sal[i])),d:avg(g.map(i=>U.dg[i])),ct:avg(g.map(i=>U.ct[i])),clv:avg(g.map(i=>U.clv[i])),r:avg(g.map(i=>U.pc[i]/1000)),nb:tb?OTP.lbl('prod',+tb[0]):'–'}});
  const lfT=OTP.table('v5lf',[{k:'l',l:T('Življenjska faza','Life stage')},{k:'n',l:T('Stranke','Customers'),r:1,fmt:v=>F.nC(v)},{k:'sh',l:T('Delež','Share'),r:1,fmt:v=>F.pct(v,0)},{k:'p',l:T('Produktov','Products'),r:1,fmt:v=>F.n(v,1)},{k:'s',l:T('Priliv plače','Salary inflow'),r:1,fmt:v=>F.pct(v,0)},{k:'d',l:T('Digitalni','Digital'),r:1,fmt:v=>F.pct(v,0)},{k:'ct',l:T('Prispevek / leto','Contrib. / yr'),r:1,fmt:F.eur},{k:'clv',l:'CLV',r:1,fmt:F.eur},{k:'r',l:T('Tveganje','Risk'),r:1,fmt:v=>OTP.risk(v)},{k:'nb',l:T('Najpogostejši NBO','Most common NBO')}],lfRows,{}).replace('class="tbl-wrap"','class="tbl-wrap v5-t"');
  const lMax=lfRows.slice().sort((a,b)=>b.ct-a.ct)[0];
  // --- uvidi
  const mobN=n12.filter(i=>U.ch[i]===1).length,mobP=p12.filter(i=>U.ch[i]===1).length;
  const ins=[
   OTP.insight({tone:'opp',t:T(`Pridobivanje prek aplikacije raste (${F.dpct(mobP?mobN/mobP-1:0)}), aktivacija pa zaostaja`,`App acquisition is growing (${F.dpct(mobP?mobN/mobP-1:0)}), but activation lags`),
    d:T(`Plačo v 90 dneh prenese ${F.pct(actBy(1),0)} strank iz aplikacije proti ${F.pct(actBy(0),0)} iz poslovalnice. Rast števila strank še ne pomeni rasti primarnih odnosov.`,`${F.pct(actBy(1),0)} of app customers move their salary within 90 days, against ${F.pct(actBy(0),0)} from branches. More customers does not yet mean more primary relationships.`),
    a:T('Uvesti 90-dnevni program aktivacije (opomniki, ugodnost ob prenosu plače, klic svetovalca na 30. dan) in ga meriti s kontrolno skupino.','Run a 90-day activation journey (nudges, a salary-switch benefit, an adviser call on day 30) and measure it against a control group.'),o:T('Digitalna prodaja','Digital sales'),kpi:T('aktivacija v 90 dneh','90-day activation')}),
   OTP.insight({tone:'good',t:T('Aktivirane stranke ostanejo bistveno pogosteje','Activated customers stay far more often'),
    d:lossA!=null&&lossN!=null?T(`Od 3. do ${k12}. meseca odide ${F.pct(lossA)} aktiviranih in ${F.pct(lossN)} neaktiviranih strank.`,`Between month 3 and month ${k12}, ${F.pct(lossA)} of activated and ${F.pct(lossN)} of non-activated customers leave.`):'',
    a:T('Prenos plače postaviti kot glavni cilj prvih 90 dni, ne odprtje računa.','Make the salary switch — not the account opening — the main goal of the first 90 days.'),o:'CVM',kpi:T('zadržanje po 12 mesecih','12-month retention')}),
   OTP.insight({tone:'opp',t:T(`Prvi dodatni produkt je najpogosteje ${fr[0]?fr[0].l.toLowerCase():'–'}`,`The first added product is most often ${fr[0]?fr[0].l.toLowerCase():'–'}`),
    d:T('Zaporedje produktov kaže naravno pot odnosa; ponudba, ki sledi tej poti, ima višjo konverzijo.','The product sequence shows the natural path of a relationship; offers that follow it convert better.'),
    a:T('Naslednji produkt v aplikaciji ponuditi glede na zadnji sklenjeni produkt in model nagnjenosti.','Suggest the next product in the app based on the last product taken and the propensity model.'),o:T('Produkti','Products'),kpi:T('čas do drugega produkta','time to second product')}),
  ];
  return `${hero}
  <div class="grid mt">
   ${OTP.card(T(`${F.pct(mob(n12),0)} novih strank v zadnjem letu pride prek aplikacije (lani ${F.pct(mob(p12),0)})`,`${F.pct(mob(n12),0)} of last year's new customers came through the app (prior year ${F.pct(mob(p12),0)})`),T('Nove stranke po mesecih in kanalih · tudi stranke, ki so pozneje odšle','New customers by month and channel · including customers who left later'),acq+OTP.legend([0,1,2,3].map(c=>[OTP.lbl('chan',c),CHC[c]])),{cls:'s8'})}
   ${OTP.card(T(`Aplikacija aktivira ${actCh[1].txt}, poslovalnica ${actCh[0].txt}`,`The app activates ${actCh[1].txt}, branches ${actCh[0].txt}`),T('Priliv plače v prvih treh mesecih · vse pridobitve v zadnjih 36 mesecih','Salary inflow in the first three months · all acquisitions in the last 36 months'),Ch.hbar(actCh,{max:1,lw:150}),{cls:'s4',note:T('Brez strank, pridobljenih v zadnjih 3 mesecih.','Excludes customers acquired in the last 3 months.')})}
   ${OTP.card(gapQ!=null?T(`V zadnjem četrtletju zaostaja aplikacija za poslovalnico ${F.n(Math.abs(gapQ)*100,0)} o. t.`,`In the latest quarter the app trails branches by ${F.n(Math.abs(gapQ)*100,0)} pp`):T('Aktivacija po četrtletju pridobitve','Activation by acquisition quarter'),T('Aktivacija v 90 dneh po četrtletju pridobitve · ali se razlika med kanali zapira?','90-day activation by acquisition quarter · is the gap between channels closing?'),actLine+OTP.legend([0,1,2,3].map(c=>[OTP.lbl('chan',c),CHC[c],'l'])),{cls:'s6'})}
   ${OTP.card(T(`Po 12 mesecih je aktivnih še ${F.pct(r12,0)} novih strank`,`${F.pct(r12,0)} of new customers are still active after 12 months`),T('Delež strank, ki so še aktivne, po mesecih od pridobitve','Share still active by months since acquisition'),ret,{cls:'s6'})}
   ${OTP.card(lossA&&lossN!=null?T(`Stranke brez priliva plače odhajajo ${F.n(lossN/lossA,1)}-krat pogosteje`,`Customers without salary inflow leave ${F.n(lossN/lossA,1)}× as often`):T('Aktivirani proti neaktiviranim','Activated vs not activated'),T('Zadržanje od 3. meseca naprej (pogojno na to, da so takrat še stranke)','Retention from month 3 on (given they were still customers then)'),actRet,{cls:'s6'})}
   ${OTP.card(fr[0]?T(`Prvi dodatni produkt je najpogosteje ${fr[0].l.toLowerCase()} (${fr[0].txt})`,`The first added product is most often ${fr[0].l.toLowerCase()} (${fr[0].txt})`):T('Kateri produkt pride prvi','Which product comes first'),T('Prvi (temno) in drugi (sivo) dodatni produkt po pridobitvi','First (dark) and second (grey) product added after acquisition'),Ch.hbar(fr,{lw:170})+OTP.legend([[T('prvi','first'),'var(--ac)'],[T('drugi','second'),'var(--py)']]),{cls:'s6',right:OTP.segCtl('v5_pj',[['new',T('Nove','New')],['stock',T('Obstoječe','Existing')]],pj)})}
   ${OTP.card(T('Pot produktov: kaj sledi čemu','Product path: what follows what'),T('Delež vrstice · zaporedni produkti, sklenjeni po pridobitvi','Row share · consecutive products taken after acquisition'),trH,{cls:'s12'})}
   ${OTP.card(T('Kanali pridobitve: celotna pot','Acquisition channels: the full path'),T('Od pridobitve do aktivacije, drugega produkta in zadržanja','From acquisition to activation, second product and retention'),chT,{cls:'s12'})}
   ${OTP.card(T(`Največ prispevka prinesejo stranke s stažem ${TEN[tMax][2]} let (${F.eur(tv[tMax])} na leto)`,`Customers with ${TEN[tMax][2]} years of tenure contribute most (${F.eur(tv[tMax])} a year)`),T('Povprečni letni prispevek aktivnih strank','Average annual contribution of active customers'),tenC,{cls:'s12'})}
   ${OTP.card(lMax?T(`Največ prispevka na stranko: ${lMax.l.toLowerCase()}, ${F.eur(lMax.ct)} na leto`,`Highest contribution per customer: ${lMax.l.toLowerCase()}, ${F.eur(lMax.ct)} a year`):T('Življenjske faze','Life stages'),T('Profil aktivnih strank po starosti','Profile of active customers by age'),lfT,{cls:'s12'})}
   ${OTP.card(T('Uvidi in priporočila','Insights and recommendations'),'',`<div class="split" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${ins.join('')}</div>`,{cls:'s12'})}
  </div>`}
});
})();
