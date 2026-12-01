/* 3 · Segmenti — vrednost × življenjska faza, vedenjski segmenti (k-means), deleži, migracije */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,W=OTP.W,Ch=OTP.Ch,U=OTP.U,esc=OTP.esc;
if(!document.getElementById('v3-css')){const st=document.createElement('style');st.id='v3-css';st.textContent=`
.v3-pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.v3-pc{border:1px solid var(--line);border-radius:10px;padding:12px 13px;cursor:pointer;background:#fff;text-align:left;font:inherit;color:inherit}
.v3-pc:hover{border-color:var(--q3)}
.v3-pc.on{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink) inset}
.v3-pc h4{margin:0 0 2px;font-size:13.5px;display:flex;align-items:center}
.v3-pc .v3-n{font-size:20px;font-weight:650;letter-spacing:-.02em;margin:4px 0 6px}
.v3-pc dl{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:0;font-size:12px}
.v3-pc dt{color:var(--ink3)}.v3-pc dd{margin:0;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.v3-pc .v3-nbo{margin-top:7px;font-size:11.5px;color:var(--ink2)}
.v3-ex td{white-space:nowrap}
`;document.head.appendChild(st)}
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const med=a=>OTP.q(a,.5);
function mode(a){const c={};let b=-1,bn=0;for(const x of a){if(x<0)continue;c[x]=(c[x]||0)+1;if(c[x]>bn){bn=c[x];b=x}}return b}
function prof(ix){const inc=ix.map(i=>U.inc[i]).filter(x=>x>0);
 return {n:ix.length,age:avg(ix.map(i=>U.age[i])),inc:inc.length?med(inc):0,prod:avg(ix.map(OTP.nprod)),dig:avg(ix.map(i=>U.dg[i])),sal:avg(ix.map(i=>U.sal[i])),
  ct:avg(ix.map(i=>U.ct[i])),ctSum:ix.reduce((s,i)=>s+U.ct[i],0),clv:avg(ix.map(i=>U.clv[i])),risk:avg(ix.map(i=>U.pc[i]/1000)),nbo:mode(ix.map(i=>U.nb[i])),
  dep:avg(ix.map(i=>U.dep[i]+U.aum[i]))}}
OTP.view({id:'segmenti',n:3,group:'str',
 sl:'Segmenti',en:'Segments',
 dsl:'Tri pogledi na iste stranke: vrednostni segment (premoženje in dohodek), življenjska faza (starost) in vedenjski segment (gručenje k-means po uporabi produktov in kanalov).',
 den:'Three lenses on the same customers: value segment (wealth and income), life stage (age) and behavioural segment (k-means clustering on product and channel usage).',
 qsl:'Katere skupine strank imamo, koliko so vredne in kako se premikajo?',qen:'Which customer groups do we have, what are they worth and how do they move?',
 render(){
  const ix=OTP.custIdx();if(!ix.length)return `<div class="card empty">${T('Za izbrane filtre ni strank.','No customers for the selected filters.')}</div>`;
  const tot=prof(ix);const totCt=tot.ctSum;
  // --- vedenjski segmenti
  const byP=Array.from({length:7},()=>[]);ix.forEach(i=>{if(U.cl[i]>=0)byP[U.cl[i]].push(i)});
  const P=byP.map(prof);
  const byV=Array.from({length:4},()=>[]);ix.forEach(i=>byV[U.vs[i]].push(i));const V=byV.map(prof);
  const topShare=(V[2].ctSum+V[3].ctSum)/totCt,topCust=(V[2].n+V[3].n)/tot.n;
  // --- migracije (lani → letos), ne glede na izbiro vrednostnega segmenta
  const mig=OTP.custIdx({all:true,f:{...S.f,v:[]}}).filter(i=>U.al0[i]===1);
  const MX=Array.from({length:4},()=>new Array(5).fill(0));mig.forEach(i=>{const c=U.cm[i]>=0?4:U.vs[i];MX[U.vs0[i]][c]++});
  let up=0,dn=0,stay=0;MX.forEach((r,a)=>r.slice(0,4).forEach((x,b)=>{if(b>a)up+=x;else if(b<a)dn+=x;else stay+=x}));const stayers=up+dn+stay;
  const kp=[
   OTP.kpi({k:T('Aktivne stranke','Active customers'),v:F.nC(tot.n*W),extra:`<span>${T('v izbiri','in selection')}</span>`}),
   OTP.kpi({k:T('Vedenjski segmenti','Behavioural segments'),v:'7',extra:`<span>k-means · ${T('ujemanje','agreement')} ${F.pct(OTP.D.models.kmeans.purity,0)}</span>`,tip:T('Vedenjski segmenti\n|gručenje k-means na 11 značilkah|\n|ujemanje z latentnimi personami v generatorju|','Behavioural segments\n|k-means on 11 features|\n|agreement with the generator’s latent personas|')}),
   OTP.kpi({k:T('Premium + Private: delež prispevka','Premium + Private: share of contribution'),v:F.pct(topShare),extra:`<span>${T('pri','from')} <b>${F.pct(topCust)}</b> ${T('strank','of customers')}</span>`}),
   OTP.kpi({k:T('Premik v višji segment (YoY)','Moved up a segment (YoY)'),v:F.pct(stayers?up/stayers:0),extra:`<span>${T('navzdol','down')} <b class="dn">${F.pct(stayers?dn/stayers:0)}</b></span>`}),
   OTP.kpi({k:T('Prispevek na stranko (12 mes.)','Contribution per customer (12 mo.)'),v:F.eur(tot.ct),extra:`<span>CLV ${F.eurC(tot.clv)}</span>`}),
  ].join('');
  // --- matrika vrednost × faza
  const hm=S.ui.v3_hm||'n';
  const cell=Array.from({length:4},()=>Array.from({length:5},()=>[]));ix.forEach(i=>cell[U.vs[i]][U.lf[i]].push(i));
  const cv=(a,b)=>{const c=cell[a][b];if(!c.length)return null;return hm==='n'?c.length*W:hm==='cpc'?avg(c.map(i=>U.ct[i])):avg(c.map(i=>U.clv[i]))};
  const vals=[];for(let a=0;a<4;a++)for(let b=0;b<5;b++){const v=cv(a,b);if(v!=null)vals.push(v)}
  const mn=Math.min(...vals),mx=Math.max(...vals);const fm=hm==='n'?F.nC:hm==='cpc'?F.eur:F.eurC;
  const heat=Ch.heat({rows:M.vseg[S.lang],cols:M.life[S.lang].map(x=>x.replace(/ \(.*\)/,'')),corner:T('Segment \\ faza','Segment \\ stage'),
   val:(a,b)=>{const v=cv(a,b);return v==null?null:(v-mn)/((mx-mn)||1)},txt:(a,b)=>{const v=cv(a,b);return v==null?'–':fm(v)},
   tip:(a,b)=>{const c=cell[a][b];return `${OTP.lbl('vseg',a)} · ${OTP.lbl('life',b)}\n|${T('stranke','customers')}|${F.nC(c.length*W)}\n|${T('prispevek / stranko','contribution / customer')}|${F.eur(avg(c.map(i=>U.ct[i])))}\n|CLV|${F.eurC(avg(c.map(i=>U.clv[i])))}\n|${T('tveganje odliva','churn risk')}|${F.pct(avg(c.map(i=>U.pc[i]/1000)))}`},
   rowTot:a=>F.nC(byV[a].length*W),rowTotL:T('Skupaj','Total')});
  // --- delež strank vs delež prispevka
  const sh=S.ui.v3_sh||'p';
  const shRows=(sh==='p'?P.map((p,k)=>({l:OTP.lbl('persona',k),c:OTP.persColor(k),p})):V.map((p,k)=>({l:OTP.lbl('vseg',k),c:'var(--ac)',p}))).map(o=>({l:o.l,v:o.p.ctSum/totCt,v2:o.p.n/tot.n,c:o.c,txt:`${F.pct(o.p.ctSum/totCt,0)} / ${F.pct(o.p.n/tot.n,0)}`,
   tip:`${o.l}\n|${T('delež prispevka','share of contribution')}|${F.pct(o.p.ctSum/totCt)}\n|${T('delež strank','share of customers')}|${F.pct(o.p.n/tot.n)}\n|${T('prispevek / stranko','contribution / customer')}|${F.eur(o.p.ct)}`}));
  const shMax=Math.max(...shRows.map(r=>Math.max(r.v,r.v2)));
  const shareHtml=Ch.hbar(shRows,{max:shMax,lw:190})+OTP.legend([[T('delež prispevka','share of contribution'),'var(--ac)'],[T('delež strank','share of customers'),'var(--py)']]);
  // --- persone
  const selP=S.ui.v3_p??-1;
  const pcards=`<div class="v3-pg">${P.map((p,k)=>`<button type="button" class="v3-pc ${selP===k?'on':''}" data-v3p="${k}"><h4><span class="dot" style="background:${OTP.persColor(k)}"></span>${esc(OTP.lbl('persona',k))}</h4><div class="v3-n num">${F.nC(p.n*W)} <span class="muted" style="font-size:12px;font-weight:500">${F.pct(p.n/tot.n,0)}</span></div>
   <dl><dt>${T('Povp. starost','Avg age')}</dt><dd>${F.n(p.age,0)}</dd><dt>${T('Mediana dohodka','Median income')}</dt><dd>${p.inc?F.eur(p.inc):'–'}</dd><dt>${T('Produktov','Products')}</dt><dd>${F.n(p.prod,1)}</dd><dt>${T('Digitalni','Digital')}</dt><dd>${F.pct(p.dig,0)}</dd><dt>${T('Priliv plače','Salary inflow')}</dt><dd>${F.pct(p.sal,0)}</dd><dt>${T('Prispevek / leto','Contribution / yr')}</dt><dd>${F.eur(p.ct)}</dd><dt>CLV</dt><dd>${F.eurC(p.clv)}</dd><dt>${T('Tveganje odliva','Churn risk')}</dt><dd>${F.pct(p.risk)}</dd></dl>
   <div class="v3-nbo">${T('Naslednji produkt','Next best offer')}: <b>${p.nbo>=0?esc(OTP.lbl('prod',p.nbo)):'–'}</b></div></button>`).join('')}</div>`;
  let exHtml='';
  if(selP>=0){const ex=byP[selP].slice().sort((a,b)=>U.clv[b]-U.clv[a]).slice(0,8).map(i=>({_i:i,n:OTP.name(i),age:U.age[i],vs:OTP.lbl('vseg',U.vs[i]),ct:U.ct[i],clv:U.clv[i],pc:U.pc[i]/1000,nb:U.nb[i]>=0?OTP.lbl('prod',U.nb[i]):'–'}));
   exHtml=`<h4 style="margin:16px 0 6px;font-size:13px">${T('Stranke z najvišjim CLV v segmentu','Highest-CLV customers in the segment')} · ${esc(OTP.lbl('persona',selP))}</h4>`+OTP.table('v3ex',[{k:'n',l:T('Stranka','Customer')},{k:'age',l:T('Starost','Age'),r:1},{k:'vs',l:T('Vrednostni segment','Value segment')},{k:'ct',l:T('Prispevek 12 m.','Contribution 12 mo.'),r:1,fmt:F.eur},{k:'clv',l:'CLV',r:1,fmt:F.eur},{k:'pc',l:T('Tveganje','Risk'),r:1,fmt:v=>OTP.risk(v)},{k:'nb',l:T('Naslednji produkt','Next best offer')}],ex,{click:'cust'}).replace('class="tbl-wrap"','class="tbl-wrap v3-ex"')}
  // --- penetracija produktov po personah
  const pen=Ch.heat({rows:P.map((p,k)=>OTP.lbl('persona',k)),cols:M.prod[S.lang].map(x=>x.replace(' / TRR','').replace(' / current account','')),corner:'',
   val:(a,b)=>{const g=byP[a];return g.length?g.filter(i=>OTP.owns(i,b)).length/g.length:null},txt:(a,b)=>{const g=byP[a];return g.length?F.pct(g.filter(i=>OTP.owns(i,b)).length/g.length,0):'–'},
   tip:(a,b)=>`${OTP.lbl('persona',a)} · ${OTP.lbl('prod',b)}\n|${T('imetniki','holders')}|${F.nC(byP[a].filter(i=>OTP.owns(i,b)).length*W)}`});
  // --- migracijska matrika
  const colsM=M.vseg[S.lang].concat([T('Odšli','Left')]);
  const migHtml=Ch.heat({rows:M.vseg[S.lang],cols:colsM,corner:T('Lani \\ danes','Last year \\ now'),
   val:(a,b)=>{const s=MX[a].reduce((x,y)=>x+y,0);return s?MX[a][b]/s:null},txt:(a,b)=>{const s=MX[a].reduce((x,y)=>x+y,0);return s?F.pct(MX[a][b]/s,1):'–'},
   tip:(a,b)=>`${OTP.lbl('vseg',a)} → ${colsM[b]}\n|${T('stranke','customers')}|${F.nC(MX[a][b]*W)}`,rowTot:a=>F.nC(MX[a].reduce((x,y)=>x+y,0)*W),rowTotL:T('Lani','Last year')});
  // --- uvidi
  const ins=[];
  const ratio=P.map((p,k)=>({k,r:(p.ctSum/totCt)/((p.n/tot.n)||1),p})).filter(x=>x.p.n>20);
  const best=ratio.slice().sort((a,b)=>b.r-a.r)[0],worst=ratio.slice().sort((a,b)=>a.r-b.r)[0];
  if(best)ins.push(OTP.insight({tone:'good',t:T(`${OTP.lbl('persona',best.k)}: ${F.pct(best.p.n/tot.n,0)} strank, ${F.pct(best.p.ctSum/totCt,0)} prispevka`,`${OTP.lbl('persona',best.k)}: ${F.pct(best.p.n/tot.n,0)} of customers, ${F.pct(best.p.ctSum/totCt,0)} of contribution`),
   d:T(`Na stranko prinesejo ${F.n(best.r,1)}-krat več od povprečja. Tveganje odliva ${F.pct(best.p.risk)}.`,`They bring ${F.n(best.r,1)}× the average per customer. Churn risk ${F.pct(best.p.risk)}.`),
   a:T('Zaščititi z osebnim bančnikom in prednostnim zadrževanjem; spremljati vsako zaprtje.','Protect with a personal banker and priority retention; review every closure.'),o:T('Premium bančništvo','Premium banking'),kpi:T('odliv segmenta','segment churn')}));
  if(worst)ins.push(OTP.insight({tone:'bad',t:T(`${OTP.lbl('persona',worst.k)}: ${F.pct(worst.p.n/tot.n,0)} strank, prispevek ${F.eur(worst.p.ct)} na leto`,`${OTP.lbl('persona',worst.k)}: ${F.pct(worst.p.n/tot.n,0)} of customers, ${F.eur(worst.p.ct)} contribution a year`),
   d:T(`Priliv plače ima le ${F.pct(worst.p.sal,0)} strank, digitalnih je ${F.pct(worst.p.dig,0)}. Stroški strežbe pojedo prihodke.`,`Only ${F.pct(worst.p.sal,0)} have a salary inflow and ${F.pct(worst.p.dig,0)} are digital. Cost to serve eats the income.`),
   a:T('Ločiti oživljive (kampanja Plača k nam) od tistih, ki jih je bolje preusmeriti v cenejši digitalni paket.','Separate the revivable (Salary to us campaign) from those better moved to a cheaper digital bundle.'),o:'CVM',kpi:T('delež s prilivom plače','share with salary inflow')}));
  const sv=P[3];if(sv&&sv.n)ins.push(OTP.insight({tone:'opp',t:T(`Varčevalci zrelih let: skladi le pri ${F.pct(byP[3].filter(i=>OTP.owns(i,7)).length/byP[3].length,0)}`,`Mature savers: only ${F.pct(byP[3].filter(i=>OTP.owns(i,7)).length/byP[3].length,0)} hold funds`),
   d:T(`Povprečno ${F.eurC(sv.dep)} premoženja pri banki; ob nižjih obrestih depoziti odtekajo.`,`On average ${F.eurC(sv.dep)} of wealth with the bank; deposits drain as rates fall.`),
   a:T('Ponuditi skladni varčevalni načrt z osebnim nasvetom, začeti pri strankah z vezanimi depoziti nad 8.000 €.','Offer a fund savings plan with advice, starting with term-deposit holders above €8,000.'),o:T('Naložbe + mreža','Investments + network'),kpi:T('penetracija skladov','fund penetration')}));
  if(stayers)ins.push(OTP.insight({tone:dn>up?'bad':'good',t:T(`Lani → danes: ${F.pct(up/stayers)} navzgor, ${F.pct(dn/stayers)} navzdol`,`Last year → now: ${F.pct(up/stayers)} up, ${F.pct(dn/stayers)} down`),
   d:T('Premiki med vrednostnimi segmenti so zgodnji kazalnik rasti ali erozije odnosa.','Moves between value segments are an early sign of a relationship growing or eroding.'),
   a:T('Stranke, ki padejo iz Mass affluent, vsak mesec poslati svetovalcem kot seznam za klic.','Send customers who drop out of Mass affluent to advisers monthly as a call list.'),o:T('Mreža poslovalnic','Branch network'),kpi:T('neto migracija navzgor','net upward migration')}));
  // hero + naslovi s sklepom
  const ratioAll=P.map((p,k)=>({k,r:(p.ctSum/totCt)/((p.n/tot.n)||1),p})).filter(x=>x.p.n>20).sort((a,b)=>b.r-a.r);
  const bP=ratioAll[0],wP=ratioAll[ratioAll.length-1];
  const hero=OTP.hero({h:T(`Premium in Private sta ${F.pct(topCust,0)} strank, a prinašata ${F.pct(topShare,0)} prispevka.`,`Premium and Private are ${F.pct(topCust,0)} of customers but bring ${F.pct(topShare,0)} of contribution.`),
   p:bP&&wP?T(`Med vedenjskimi segmenti je najdonosnejši ${OTP.lbl('persona',bP.k)} (${F.n(bP.r,1)}× povprečja na stranko), najmanj ${OTP.lbl('persona',wP.k)} (${F.eur(wP.p.ct)} na leto).`,`Among behavioural segments, ${OTP.lbl('persona',bP.k)} is the most profitable (${F.n(bP.r,1)}× the average per customer), ${OTP.lbl('persona',wP.k)} the least (${F.eur(wP.p.ct)} a year).`):'',
   items:[{k:T('Aktivne stranke','Active customers'),v:F.nC(tot.n*W),sub:T('v izbiri','in selection')},
    {k:T('Premium + Private','Premium + Private'),v:F.pct(topShare,0),sub:`${T('prispevka pri','of contribution from')} ${F.pct(topCust,0)} ${T('strank','of customers')}`},
    {k:T('Prispevek na stranko','Contribution per customer'),v:F.eur(tot.ct),sub:`CLV ${F.eurC(tot.clv)}`},
    {k:T('Premik navzgor (YoY)','Moved up (YoY)'),v:F.pct(stayers?up/stayers:0),sub:`${T('navzdol','down')} <span class="dn">${F.pct(stayers?dn/stayers:0)}</span>`}],
   foot:[`${T('Vedenjski segmenti','Behavioural segments')}: <b>7</b> · k-means · ${T('ujemanje','agreement')} ${F.pct(OTP.D.models.kmeans.purity,0)}`]});
  let hb=[-1,0,0];for(let a=0;a<4;a++)for(let b=0;b<5;b++){const v=cv(a,b);if(v!=null&&v>hb[0])hb=[v,a,b]}
  const cellNm=`${OTP.lbl('vseg',hb[1])} · ${M.life[S.lang][hb[2]].replace(/ \(.*\)/,'')}`;
  const tHeat=hm==='n'?T(`Največja skupina: ${cellNm} (${F.nC(hb[0])})`,`Largest group: ${cellNm} (${F.nC(hb[0])})`):hm==='cpc'?T(`Največ prispevka na stranko: ${cellNm} (${F.eur(hb[0])})`,`Highest contribution per customer: ${cellNm} (${F.eur(hb[0])})`):T(`Najvišji CLV: ${cellNm} (${F.eurC(hb[0])})`,`Highest CLV: ${cellNm} (${F.eurC(hb[0])})`);
  const shTop=shRows.slice().sort((a,b)=>(b.v/(b.v2||1))-(a.v/(a.v2||1)))[0];
  const tSh=shTop?T(`${shTop.l}: ${F.pct(shTop.v,0)} prispevka pri ${F.pct(shTop.v2,0)} strank`,`${shTop.l}: ${F.pct(shTop.v,0)} of contribution from ${F.pct(shTop.v2,0)} of customers`):T('Delež strank proti deležu prispevka','Share of customers vs share of contribution');
  const cts=P.filter(p=>p.n>20).map(p=>p.ct);
  const tPer=cts.length?T(`7 vedenjskih segmentov: od ${F.eur(Math.min(...cts))} do ${F.eur(Math.max(...cts))} prispevka na stranko`,`7 behavioural segments: from ${F.eur(Math.min(...cts))} to ${F.eur(Math.max(...cts))} contribution per customer`):T('Vedenjski segmenti (k-means)','Behavioural segments (k-means)');
  let gap=null;for(let b=2;b<9;b++){const r=byP.map((g,k)=>({k,v:g.length>20?g.filter(i=>OTP.owns(i,b)).length/g.length:null})).filter(x=>x.v!=null);if(r.length<2)continue;r.sort((x,y)=>y.v-x.v);const g_=r[0].v-r[r.length-1].v;if(!gap||g_>gap.g)gap={b,g:g_,hi:r[0],lo:r[r.length-1]}}
  const tPen=gap?T(`Največja razlika je pri produktu ${OTP.lbl('prod',gap.b)}: ${F.pct(gap.hi.v,0)} (${OTP.lbl('persona',gap.hi.k)}) proti ${F.pct(gap.lo.v,0)} (${OTP.lbl('persona',gap.lo.k)})`,`Biggest gap: ${OTP.lbl('prod',gap.b)} — ${F.pct(gap.hi.v,0)} (${OTP.lbl('persona',gap.hi.k)}) vs ${F.pct(gap.lo.v,0)} (${OTP.lbl('persona',gap.lo.k)})`):T('Katere produkte ima kateri segment','Which segments hold which products');
  const tMig=stayers?T(`V enem letu se je ${F.pct(up/stayers)} strank premaknilo navzgor in ${F.pct(dn/stayers)} navzdol`,`In one year ${F.pct(up/stayers)} of customers moved up and ${F.pct(dn/stayers)} moved down`):T('Migracije med vrednostnimi segmenti','Migration between value segments');
  return `${hero}
  <div class="grid mt">
   ${OTP.card(tHeat,T('Vrednostni segment × življenjska faza · temnejše = več','Value segment × life stage · darker = more'),`<div style="margin:0 0 10px">${OTP.segCtl('v3_hm',[['n',T('Stranke','Customers')],['cpc',T('Prispevek / stranko','Contribution / cust.')],['clv','CLV']],hm)}</div>`+heat,{cls:'s8',note:T('Vrednostni segment: Množični < 20.000 € premoženja · Mass affluent ≥ 20.000 € ali dohodek ≥ 2.300 € · Premium ≥ 75.000 € ali ≥ 3.600 € · Private ≥ 250.000 €.','Value segment: Mass < €20,000 wealth · Mass affluent ≥ €20,000 or income ≥ €2,300 · Premium ≥ €75,000 or ≥ €3,600 · Private ≥ €250,000.')})}
   ${OTP.card(tSh,T('Kdo nosi rezultat · prispevek zadnjih 12 mesecev','Who carries the result · contribution over the last 12 months'),`<div style="margin:0 0 10px">${OTP.segCtl('v3_sh',[['p',T('Vedenjski','Behavioural')],['v',T('Vrednostni','Value')]],sh)}</div>`+shareHtml,{cls:'s4'})}
   ${OTP.card(tPer,T('Vedenjski segmenti (k-means) · profil vsakega segmenta · klik pokaže stranke z najvišjim CLV','Behavioural segments (k-means) · profile of each segment · click to list the highest-CLV customers'),pcards+exHtml,{cls:'s12'})}
   ${OTP.card(tPen,T('Delež imetnikov v vedenjskem segmentu','Share of holders within each behavioural segment'),pen,{cls:'s12'})}
   ${OTP.card(tMig,T('Stranke pred 12 meseci → danes, delež vrstice','Customers 12 months ago → now, row share'),migHtml,{cls:'s6',note:T('Izbira vrednostnega segmenta tu ne velja, ker matrika prikazuje prehode med njimi.','The value-segment selection does not apply here, since the matrix shows moves between segments.')})}
   ${OTP.card(T('Uvidi in priporočila','Insights and recommendations'),T('Kaj segmentacija pove za ponudbo in strežbo','What segmentation means for offer and service'),`<div class="ins">${ins.join('')}</div>`,{cls:'s6'})}
  </div>`},
 after(el){OTP.$$('[data-v3p]',el).forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.v3p;S.ui.v3_p=S.ui.v3_p===k?-1:k;OTP.render()}))}
});
})();
