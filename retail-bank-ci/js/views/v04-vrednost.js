/* 4 · Vrednost in CLV — P&L stranke, krivulja dobičkonosnosti, decili, CLV po dimenzijah, vrednost v tveganju */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,W=OTP.W,Ch=OTP.Ch,U=OTP.U,esc=OTP.esc;
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
if(!document.getElementById('v4-css')){const st=document.createElement('style');st.id='v4-css';st.textContent='.v4-t td{white-space:nowrap}';document.head.appendChild(st)}
const TEN=[[0,1,'< 1'],[1,3,'1–3'],[3,5,'3–5'],[5,10,'5–10'],[10,20,'10–20'],[20,99,'20+']];
const tenB=i=>{const y=OTP.tenureY(i);return TEN.findIndex(b=>y>=b[0]&&y<b[1])};
OTP.view({id:'vrednost',n:4,group:'str',
 sl:'Vrednost in CLV',en:'Value & CLV',
 dsl:'Profitabilnost na ravni stranke (prihodki − stroški strežbe − strošek tveganja) in življenjska vrednost stranke (CLV) iz modela odliva.',
 den:'Customer-level profitability (income − cost to serve − risk cost) and customer lifetime value (CLV) from the churn model.',
 qsl:'Kdo ustvarja vrednost, kdo jo uničuje in koliko vrednosti je v tveganju?',qen:'Who creates value, who destroys it and how much value is at risk?',
 render(){
  const ix=OTP.custIdx();if(!ix.length)return `<div class="card empty">${T('Za izbrane filtre ni strank.','No customers for the selected filters.')}</div>`;
  const n=ix.length;const sum=f=>ix.reduce((s,i)=>s+f(i),0);
  const rd=sum(i=>U.rd[i]),rl=sum(i=>U.rl[i]),rf=sum(i=>U.rf[i]),co=sum(i=>U.co[i]),rk=sum(i=>U.rk[i]),ct=sum(i=>U.ct[i]);
  const clvT=sum(i=>U.clv[i]),var_=sum(i=>U.clv[i]>0?U.clv[i]*U.pc[i]/1000:0),pot=sum(i=>Math.max(0,U.clp[i]-U.clv[i]));
  const sorted=ix.slice().sort((a,b)=>U.ct[b]-U.ct[a]);
  const neg=ix.filter(i=>U.ct[i]<0).length;
  const top20=sorted.slice(0,Math.round(n*.2)).reduce((s,i)=>s+U.ct[i],0);
  // krivulja dobičkonosnosti
  const P=50,cum=[0];let run=0,k=0;for(let p=1;p<=P;p++){const to=Math.round(n*p/P);while(k<to){run+=U.ct[sorted[k]];k++}cum.push(run/ct)}
  const peak=cum.reduce((b,v,j)=>v>cum[b]?j:b,0);
  const negV=sorted.filter(i=>U.ct[i]<0).reduce((s,i)=>s+U.ct[i],0);
  const hero=OTP.hero({h:T(`20 % najboljših strank ustvari ${F.pct(top20/ct,0)} prispevka, ${F.pct(neg/n,0)} strank pa vrednost uničuje.`,`The best 20% of customers create ${F.pct(top20/ct,0)} of contribution, while ${F.pct(neg/n,0)} destroy value.`),
   p:T(`Portfelj je vreden ${F.eurC(clvT*W)} življenjske vrednosti; ${F.eurC(var_*W)} je v tveganju odhoda, naslednji najboljši produkt bi dodal ${F.eurC(pot*W)}.`,`The portfolio is worth ${F.eurC(clvT*W)} in lifetime value; ${F.eurC(var_*W)} is at risk of churn, and the next best offer would add ${F.eurC(pot*W)}.`),
   items:[
    {k:T('Vrednost portfelja (CLV)','Portfolio value (CLV)'),v:F.eurC(clvT*W),sub:`${T('povp.','avg')} ${F.eur(clvT/n)}`,tip:T('CLV portfelja\n|vsota diskontiranih prihodnjih prispevkov|\n|aktivnih strank v izbiri|','Portfolio CLV\n|sum of discounted future contribution|\n|of active customers in selection|')},
    {k:T('Prispevek · 12 mes.','Contribution · 12 mo.'),v:F.eurC(ct*W),sub:`${T('na stranko','per customer')} ${F.eur(ct/n)}`},
    {k:T('Vrednost v tveganju','Value at risk'),v:F.eurC(var_*W),sub:`CLV × ${T('verj. odliva (3 m.)','churn prob. (3 mo.)')}`,tip:T('Vrednost v tveganju\n|Σ CLV × verjetnost odliva v 3 mesecih|','Value at risk\n|Σ CLV × 3-month churn probability|')},
    {k:T('Potencial z naslednjim produktom','Next-best-offer potential'),v:F.eurC(pot*W),sub:`<span class="up">+${F.pct(clvT?pot/clvT:0,1)}</span> CLV`}],
   foot:[`${T('Stranke z negativnim prispevkom','Customers with negative contribution')}: <b>${F.pct(neg/n)}</b> (<span class="dn">${F.eurC(negV*W)}</span> ${T('na leto','a year')})`,`${T('Top 20 % strank','Top 20% of customers')}: <b>${F.pct(top20/ct,0)}</b> ${T('prispevka','of contribution')}`]});
  // slap P&L
  const per=S.ui.v4_pl||'tot';const dv=per==='avg'?n:1/W;const fm=per==='avg'?F.eur:F.eurC;
  const wf=Ch.waterfall({steps:[{l:T('NOP depoziti','NII deposits'),v:rd/dv},{l:T('NOP krediti','NII loans'),v:rl/dv},{l:T('Provizije','Fees'),v:rf/dv},{l:T('Stroški strežbe','Cost to serve'),v:-co/dv},{l:T('Strošek tveganja','Risk cost'),v:-rk/dv},{l:T('Prispevek','Contribution'),v:ct/dv,total:1}],h:250,fmt:fm});
  // krivulja
  const whale=Ch.line({labels:cum.map((_,j)=>F.pct(j/P,0)),series:[{vals:cum,color:'var(--ac)',w:2.4,area:1}],h:250,fmt:v=>F.pct(v,0),every:10,yMin:0,
   marks:[{i:peak,label:T(`vrh ${F.pct(cum[peak],0)} pri ${F.pct(peak/P,0)} strank`,`peak ${F.pct(cum[peak],0)} at ${F.pct(peak/P,0)} of customers`)}],
   tip:j=>`${F.pct(j/P,0)} ${T('strank (od najboljših)','of customers (best first)')}\n|${T('kumulativni prispevek','cumulative contribution')}|${F.pct(cum[j])}`});
  // decili
  const dec=Array.from({length:10},(_,d)=>sorted.slice(Math.floor(n*d/10),Math.floor(n*(d+1)/10)));
  const dv2=dec.map(g=>avg(g.map(i=>U.ct[i])));
  const decC=Ch.cols({labels:dec.map((_,d)=>'D'+(d+1)),series:[{kind:'ac',vals:dv2,color:i=>dv2[i]<0?'var(--bad)':'var(--ac)'}],h:220,fmt:F.eur,labelsOn:1,labelFmt:v=>F.n(v,0),
   tip:d=>`${T('Decil','Decile')} ${d+1}\n|${T('prispevek / stranko','contribution / customer')}|${F.eur(dv2[d])}\n|${T('produktov','products')}|${F.n(avg(dec[d].map(OTP.nprod)),1)}\n|${T('obiski poslovalnice / leto','branch visits / yr')}|${F.n(avg(dec[d].map(i=>U.br[i])),1)}\n|${T('digitalni','digital')}|${F.pct(avg(dec[d].map(i=>U.dg[i])),0)}`});
  // CLV po dimenziji
  const dim=S.ui.v4_d||'p';
  const DIM={p:[7,i=>U.cl[i],k=>OTP.lbl('persona',k),k=>OTP.persColor(k)],v:[4,i=>U.vs[i],k=>OTP.lbl('vseg',k),()=>'var(--ac)'],c:[4,i=>U.ch[i],k=>OTP.lbl('chan',k),()=>'var(--ac)'],t:[6,tenB,k=>TEN[k][2]+T(' let',' yrs'),()=>'var(--ac)']};
  const [nd,gf,lf,cf]=DIM[dim];const gr=Array.from({length:nd},()=>[]);ix.forEach(i=>{const g=gf(i);if(g>=0)gr[g].push(i)});
  const dimRows=gr.map((g,k)=>({l:lf(k),v:avg(g.map(i=>U.clv[i])),c:cf(k),txt:`${F.eur(avg(g.map(i=>U.clv[i])))}`,tip:`${lf(k)}\n|${T('stranke','customers')}|${F.nC(g.length*W)}\n|${T('povp. CLV','avg CLV')}|${F.eur(avg(g.map(i=>U.clv[i])))}\n|${T('delež CLV portfelja','share of portfolio CLV')}|${F.pct(g.reduce((s,i)=>s+U.clv[i],0)/clvT)}\n|${T('prispevek / leto','contribution / yr')}|${F.eur(avg(g.map(i=>U.ct[i])))}`})).filter((r,k)=>gr[k].length);
  const dimHtml=Ch.hbar(dimRows,{lw:190});const dTop=dimRows.slice().sort((a,b)=>b.v-a.v)[0];
  // razsevni: CLV × tveganje
  const step=Math.max(1,Math.floor(n/360));const samp=new Set();ix.forEach((i,j)=>{if(j%step===0)samp.add(i)});sorted.slice(0,40).forEach(i=>samp.add(i));
  const pts=[...samp].map(i=>({x:U.pc[i]/1000,y:U.clv[i],r:3.2,c:OTP.persColor(U.cl[i]),id:i,op:.7,tip:`${OTP.name(i)}\n|${OTP.lbl('persona',U.cl[i])}|\n|CLV|${F.eur(U.clv[i])}\n|${T('tveganje odliva','churn risk')}|${F.pct(U.pc[i]/1000)}\n|${T('vrednost v tveganju','value at risk')}|${F.eur(U.clv[i]*U.pc[i]/1000)}`}));
  const clvHi=OTP.q(ix.map(i=>U.clv[i]),.8),riskHi=Math.max(.01,OTP.q(ix.map(i=>U.pc[i]/1000),.8));
  const xMax=Math.max(riskHi*2,OTP.q(pts.map(p=>p.x),.97)),yMax=OTP.q(pts.map(p=>p.y),.985);pts.forEach(p=>{if(p.x>xMax){p.x=xMax;p.op=.35}if(p.y>yMax){p.y=yMax;p.op=.35}});
  const sc=Ch.scatter({pts,h:320,xMin:0,xMax,yMax,fx:v=>F.pct(v,0),fy:F.eurC,xl:T('Verjetnost odliva v 3 mesecih','Probability of churn within 3 months'),yl:'CLV',vline:riskHi,hline:clvHi,click:'cust',
   quad:[{x:'r',y:'t',t:T('Rešiti najprej','Save first')},{x:'l',y:'t',t:T('Negovati','Nurture')},{x:'r',y:'b',t:T('Poceni zadržati','Retain cheaply')},{x:'l',y:'b',t:T('Razvijati digitalno','Grow digitally')}]});
  const q1=ix.filter(i=>U.clv[i]>=clvHi&&U.pc[i]/1000>=riskHi);
  // top CLV tabela
  const rows=sorted.slice().sort((a,b)=>U.clv[b]-U.clv[a]).slice(0,60).map(i=>({_i:i,n:OTP.name(i),p:OTP.lbl('persona',U.cl[i]),pi:U.cl[i],vs:OTP.lbl('vseg',U.vs[i]),clv:U.clv[i],ct:U.ct[i],pc:U.pc[i]/1000,nb:U.nb[i]>=0?OTP.lbl('prod',U.nb[i]):'–'}));
  const tbl=OTP.table('v4top',[{k:'n',l:T('Stranka','Customer')},{k:'p',l:T('Vedenjski segment','Behavioural segment'),fmt:(v,r)=>`<span class="dot" style="background:${OTP.persColor(r.pi)}"></span>${esc(v)}`},{k:'vs',l:T('Vrednostni','Value')},{k:'clv',l:'CLV',r:1,fmt:F.eur},{k:'ct',l:T('Prispevek 12 m.','Contrib. 12 mo.'),r:1,fmt:F.eur},{k:'pc',l:T('Tveganje','Risk'),r:1,fmt:v=>OTP.risk(v)},{k:'nb',l:T('Naslednji produkt','Next best offer')}],rows,{click:'cust',sort:'clv',limit:12,h:430}).replace('class="tbl-wrap"','class="tbl-wrap v4-t"');
  // potencial po NBO
  const nb=Array.from({length:9},()=>({n:0,v:0}));ix.forEach(i=>{const k=U.nb[i];if(k>=0){nb[k].n++;nb[k].v+=Math.max(0,U.clp[i]-U.clv[i])}});
  const nbRows=nb.map((o,k)=>({l:OTP.lbl('prod',k),v:o.v*W,txt:F.eurC(o.v*W),tip:`${OTP.lbl('prod',k)}\n|${T('stranke z NBO','customers with this NBO')}|${F.nC(o.n*W)}\n|${T('dodatni CLV','extra CLV')}|${F.eurC(o.v*W)}\n|${T('na stranko','per customer')}|${F.eur(o.n?o.v/o.n:0)}`})).filter((r,k)=>nb[k].n).sort((a,b)=>b.v-a.v);
  const nbHtml=Ch.hbar(nbRows,{lw:170,fmt:F.eurC});
  // uvidi
  const ins=[
   OTP.insight({tone:'opp',t:T(`20 % najboljših strank ustvari ${F.pct(top20/ct,0)} prispevka`,`The best 20% of customers create ${F.pct(top20/ct,0)} of contribution`),
    d:T(`Spodnja polovica strank prinese le ${F.pct(1-cum[25],0)} prispevka, ${F.pct(neg/n)} strank pa vrednost uničuje (${F.eurC(sorted.filter(i=>U.ct[i]<0).reduce((s,i)=>s+U.ct[i],0)*W)} na leto) — večinoma neaktivni računi in drage poti strežbe.`,`The bottom half brings only ${F.pct(1-cum[25],0)} of contribution, and ${F.pct(neg/n)} of customers destroy value (${F.eurC(sorted.filter(i=>U.ct[i]<0).reduce((s,i)=>s+U.ct[i],0)*W)} a year) — mostly dormant accounts and expensive service paths.`),
    a:T('Stranke v spodnjih decilih preusmeriti v digitalne kanale in cenejši paket; neaktivne račune po pravilih zapreti.','Move bottom-decile customers to digital channels and a cheaper bundle; close dormant accounts by policy.'),o:T('Produkti + mreža','Products + network'),kpi:T('delež strank z negativnim prispevkom','share with negative contribution')}),
   OTP.insight({tone:'bad',t:T(`${F.nC(q1.length*W)} strank z visokim CLV ima povišano tveganje odliva`,`${F.nC(q1.length*W)} high-CLV customers carry elevated churn risk`),
    d:T(`Njihova vrednost v tveganju je ${F.eurC(q1.reduce((s,i)=>s+U.clv[i]*U.pc[i]/1000,0)*W)} — največji del celotne vrednosti v tveganju.`,`Their value at risk is ${F.eurC(q1.reduce((s,i)=>s+U.clv[i]*U.pc[i]/1000,0)*W)} — the largest part of total value at risk.`),
    a:T('Te stranke dati na vrh tedenskega seznama za zadrževanje z osebnim klicem svetovalca.','Put these customers at the top of the weekly retention list with a personal adviser call.'),o:T('Mreža poslovalnic','Branch network'),kpi:T('ohranjeni CLV proti kontroli','CLV retained vs control')}),
   OTP.insight({tone:'good',t:T(`Naslednji najboljši produkt: +${F.eurC(pot*W)} CLV`,`Next best offer: +${F.eurC(pot*W)} CLV`),
    d:T(`Največ potenciala je v produktu ${nbRows[0]?nbRows[0].l:'–'}. Potencial je pričakovana vrednost (verjetnost × marža), ne zagotovilo.`,`Most potential sits in ${nbRows[0]?nbRows[0].l:'–'}. Potential is an expected value (probability × margin), not a promise.`),
    a:T('Ponudbe v aplikaciji in v poslovalnici razvrstiti po pričakovani vrednosti, ne po produktnih ciljih.','Rank app and branch offers by expected value, not by product targets.'),o:'CVM',kpi:T('konverzija ponudb','offer conversion')}),
  ];
  return `${hero}
  <div class="grid mt">
   ${OTP.card(T(`Stroški strežbe in tveganja pojedo ${F.pct((co+rk)/Math.max(1,rd+rl+rf),0)} prihodkov`,`Cost to serve and risk eat ${F.pct((co+rk)/Math.max(1,rd+rl+rf),0)} of income`),T('Zadnjih 12 mesecev · aktivne stranke v izbiri','Last 12 months · active customers in selection'),wf,{cls:'s6',right:OTP.segCtl('v4_pl',[['tot',T('Skupaj','Total')],['avg',T('Na stranko','Per customer')]],per),note:T('NOP = neto obrestni prihodki po notranji transferni ceni (FTP). Stroški strežbe po kanalih: poslovalnica, kontaktni center, digitalno, kartice.','NII = net interest income at the internal funds transfer price (FTP). Cost to serve by channel: branch, contact centre, digital, cards.')})}
   ${OTP.card(T(`Krivulja doseže vrh ${F.pct(cum[peak],0)} pri ${F.pct(peak/P,0)} strank`,`The curve peaks at ${F.pct(cum[peak],0)} with ${F.pct(peak/P,0)} of customers`),T('Krivulja dobičkonosnosti: kumulativni prispevek, stranke razvrščene od najboljše','Profitability (whale) curve: cumulative contribution, customers ranked best first'),whale,{cls:'s6',note:T('Nad 100 % pomeni, da del strank vrednost uničuje.','Above 100% means some customers destroy value.')})}
   ${OTP.card(T(`D1 prinese ${F.eur(dv2[0])} na stranko, D10 ${F.eur(dv2[9])}`,`D1 brings ${F.eur(dv2[0])} per customer, D10 ${F.eur(dv2[9])}`),T('Povprečni letni prispevek na stranko · D1 = najboljših 10 %','Average annual contribution per customer · D1 = best 10%'),decC,{cls:'s5'})}
   ${OTP.card(dTop?T(`Najvišji povprečni CLV: ${dTop.l} (${F.eur(dTop.v)})`,`Highest average CLV: ${dTop.l} (${F.eur(dTop.v)})`):T('CLV po skupinah','CLV by group'),T('Povprečni CLV na stranko po izbrani skupini','Average CLV per customer by the selected grouping'),dimHtml,{cls:'s7',right:OTP.segCtl('v4_d',[['p',T('Vedenjski','Behavioural')],['v',T('Vrednostni','Value')],['c',T('Kanal pridobitve','Acq. channel')],['t',T('Staž','Tenure')]],dim)})}
   ${OTP.card(T(`${F.nC(q1.length*W)} strank z visokim CLV ima tudi visoko tveganje odliva`,`${F.nC(q1.length*W)} high-CLV customers also carry high churn risk`),T(`Vzorec ${F.int(pts.length)} strank · barva = vedenjski segment · klik odpre stranko`,`Sample of ${F.int(pts.length)} customers · colour = behavioural segment · click opens the customer`),sc+`<p class="note">${T(`Črti: 20 % strank z najvišjim CLV (≥ ${F.eurC(clvHi)}) in 20 % z najvišjim tveganjem (≥ ${F.pct(riskHi)}). Bledejše točke so izven merila, prikazane na robu.`,`Lines: top 20% by CLV (≥ ${F.eurC(clvHi)}) and top 20% by risk (≥ ${F.pct(riskHi)}). Faded points are off-scale, shown on the edge.`)}</p>`+OTP.legend(M.persona[S.lang].map((l,k)=>[l,OTP.persColor(k)])),{cls:'s7'})}
   ${OTP.card(nbRows[0]?T(`Največ potenciala: ${nbRows[0].l.toLowerCase()}, +${nbRows[0].txt}`,`Most potential: ${nbRows[0].l.toLowerCase()}, +${nbRows[0].txt}`):T('Potencial po naslednjem produktu','Potential by next best offer'),T('Dodatni CLV, če stranka sklene predlagani produkt','Extra CLV if the customer takes the suggested product'),nbHtml,{cls:'s5'})}
   ${OTP.card(T('Stranke z najvišjim CLV','Highest-CLV customers'),T('Klik odpre Stranko 360','Click opens Customer 360'),tbl,{cls:'s12'})}
   ${OTP.card(T('Uvidi in priporočila','Insights and recommendations'),'',`<div class="split" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${ins.join('')}</div>`,{cls:'s12'})}
   ${OTP.card(T('Kako je izračunan CLV','How CLV is calculated'),'',`<pre>CLV = m × Σ<sub>t=1..120</sub> (r / d)<sup>t</sup>
m = ${T('povprečni mesečni prispevek zadnjih 6 mesecev','average monthly contribution, last 6 months')}
r = (1 − p<sub>3m</sub>)<sup>1/3</sup>   ${T('mesečna verjetnost, da stranka ostane (model odliva)','monthly retention probability (churn model)')}
d = 1,08<sup>1/12</sup>        ${T('8 % letna diskontna stopnja, obzorje 10 let','8% annual discount rate, 10-year horizon')}
CLV<sub>pot</sub> = CLV + ${T('verjetnost NBO × letna marža produkta','NBO probability × annual product margin')}</pre>`,{cls:'s12',note:T('Poenostavitev za demo: brez rasti marže in brez kapitalskega stroška. V produkciji bi dodali strošek kapitala in scenarije obrestnih mer.','Simplified for the demo: no margin growth and no capital charge. In production we would add the cost of capital and interest-rate scenarios.')})}
  </div>`}
});
})();
