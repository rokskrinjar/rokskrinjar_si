/* 6 · Produkti in kanali — penetracija, paketi, naslednja najboljša ponudba, kanali, strošek strežbe, regije */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,W=OTP.W,Ch=OTP.Ch,D=OTP.D,L=OTP.L,esc=OTP.esc;
const PROP_K=[2,3,4,5,6,7,8];
const PSHORT={sl:['Digitalni zač.','Mladi prof.','Družine','Varčevalci','Seniorji','Premožni','Neaktivni'],en:['Digital starters','Young prof.','Families','Savers','Seniors','Affluent','Dormant']};
const pShort=p=>PSHORT[S.lang][p];
function css(){if(document.getElementById('v6css'))return;const s=document.createElement('style');s.id='v6css';s.textContent=`
.v6-mapwrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(540px,1.1fr);gap:20px;align-items:start}
table[data-tbl=v6reg] td:first-child,table[data-tbl=v6pk] td:first-child{white-space:nowrap}
table[data-tbl=v6lead] td:first-child{white-space:nowrap;min-width:150px}
.v6-sub{display:block;font-size:11px;color:var(--ink3);font-weight:400}
.v6-lead{font-size:12.5px}
.v6-sw{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:0}
@media (max-width:1180px){.v6-mapwrap{grid-template-columns:minmax(0,1fr)}}`;document.head.appendChild(s)}
OTP.view({id:'produkti',n:6,group:'pk',
 sl:'Produkti in kanali',en:'Products & channels',
 dsl:'Penetracija produktov po segmentih, paketi, naslednja najboljša ponudba, uporaba kanalov, strošek strežbe in regije.',
 den:'Product penetration by segment, bundles, next best offer, channel usage, cost to serve and regions.',
 qsl:'Kje so priložnosti za rast in kako stranke uporabljajo kanale?',qen:'Where are the growth opportunities and how do customers use channels?',
 render(){css();
  const U=OTP.U,idx=OTP.custIdx(),n=idx.length||1;
  // ---------- osnovni izračuni
  let np=0,low=0,lowP=0,hiP=0,hiN=0,br=0,co=0,dig=0,ctb=0;
  for(const i of idx){const k=OTP.nprod(i);np+=k;const p=U.pc[i]/1000;if(k<=2){low++;lowP+=p}else{hiN++;hiP+=p}br+=U.br[i];co+=U.co[i];dig+=U.dg[i];ctb+=U.ct[i]}
  const mon=OTP.cube(['act','dig','mob','br','tx','prod'],{by:'m'});
  const digR=mon.dig[L]/mon.act[L],digPY=mon.dig[L-12]/mon.act[L-12];
  const prR=mon.prod[L]/mon.act[L],prPY=mon.prod[L-12]/mon.act[L-12];
  const brR=OTP.sum(Array.from({length:12},(_,j)=>mon.br[L-j]))/mon.act[L],brPY=OTP.sum(Array.from({length:12},(_,j)=>mon.br[L-12-j]))/mon.act[L-12];
  // NBO pipeline
  const thr=S.ui.v6_thr??.1;
  const pipe=PROP_K.map(k=>({k,n:0,exp:0,val:0}));const leads=[];
  for(const i of idx){let best=null;for(const pk of pipe){const p=OTP.prop(i,pk.k);if(p>=thr){pk.n++;pk.exp+=p;const v=p*M.prodMargin[pk.k];pk.val+=v;if(!best||v>best.v)best={k:pk.k,p,v}}}if(best)leads.push({i,...best})}
  const pipeVal=OTP.sum(pipe.map(p=>p.val))*W;
  const spark=(a,b)=>Ch.spark(Array.from({length:24},(_,j)=>{const i=L-23+j;return mon[a][i]/mon[b][i]}));
  const liftLow=low&&hiN?(lowP/low)/(hiP/hiN):0;const dPr=prR-prPY,dDig=digR-digPY,dBr=brPY?brR/brPY-1:0;
  const hero=OTP.hero({h:T(`${F.pct(low/n,0)} strank ima samo 1–2 produkta in ${F.n(liftLow,1)}-krat višje tveganje odliva.`,`${F.pct(low/n,0)} of customers hold only 1–2 products and carry ${F.n(liftLow,1)}× the churn risk.`),
   p:T(`Ponudbe nad pragom ${F.pct(thr,0)} imajo ${F.eurC(pipeVal)} pričakovane letne vrednosti; digitalno aktivnih je ${F.pct(digR,0)} strank.`,`Offers above the ${F.pct(thr,0)} threshold carry ${F.eurC(pipeVal)} of expected annual value; ${F.pct(digR,0)} of customers are digitally active.`),
   items:[
    {k:T('Produktov na stranko','Products per customer'),v:F.n(np/n,2),sub:`<span class="${dPr>=0?'up':'dn'}">${F.sgn(dPr,x=>F.n(x,2))}</span> ${T('proti lani','vs last year')}`},
    {k:T('Digitalno aktivni','Digitally active'),v:F.pct(digR),sub:`<span class="${dDig>=0?'up':'dn'}">${F.pp(dDig)}</span> ${T('proti lani','vs last year')}`},
    {k:T('Obiski poslovalnice / stranko / leto','Branch visits / customer / year'),v:F.n(brR,2),sub:`${F.dpct(dBr)} ${T('proti lani','vs last year')}`},
    {k:T('Potencial ponudb (letno)','Offer pipeline (annual)'),v:F.eurC(pipeVal),sub:`${T('prag','threshold')} ${F.pct(thr,0)}`,tip:T('Potencial ponudb\n|Σ verjetnost × letna marža produkta, nad pragom|','Offer pipeline\n|Σ propensity × annual product margin, above threshold|')}],
   foot:[`${T('Strošek strežbe','Cost to serve')}: <b>${F.eur(co/n)}</b> ${T('na stranko na leto','per customer a year')}`,`${T('Stranke z 1–2 produktoma','Customers with 1–2 products')}: <b>${F.nC(low*W)}</b>`]});
  // ---------- penetracija (heat)
  const pm=S.ui.v6_pen||'v';
  const groups=pm==='v'?M.vseg[S.lang].map((l,g)=>({l,f:i=>U.vs[i]===g})):Array.from({length:7},(_,g)=>({l:pShort(g),f:i=>U.cl[i]===g}));
  const gi=groups.map(g=>idx.filter(g.f));
  const pen=Array.from({length:9},(_,k)=>gi.map(a=>a.length>=5?a.reduce((s,i)=>s+OTP.owns(i,k),0)/a.length:null));
  const tot=Array.from({length:9},(_,k)=>idx.reduce((s,i)=>s+OTP.owns(i,k),0)/n);
  const heat=Ch.heat({rows:M.prod[S.lang],cols:groups.map(g=>g.l),val:(r,c)=>pen[r][c],txt:(r,c)=>pen[r][c]==null?'—':F.n(pen[r][c]*100,0),ramp:'grey',corner:T('Produkt','Product'),
   rowTot:r=>F.pct(tot[r],0),rowTotL:T('Skupaj','Total'),tip:(r,c)=>`${M.prod[S.lang][r]} · ${groups[c].l}\n|${T('penetracija','penetration')}|${pen[r][c]==null?'—':F.pct(pen[r][c])}\n|${T('stranke v skupini','customers in group')}|${F.nC(gi[c].length*W)}`});
  // ---------- paketi
  const pk=M.pkg.map((name,p)=>({_i:p,name,fee:M.pkgFee[p]+(p===1||p===2?1:0),n:0,ctb:0,np:0,dig:0,risk:0}));
  for(const i of idx){const o=pk[U.pk[i]];o.n++;o.ctb+=U.ct[i];o.np+=OTP.nprod(i);o.dig+=U.dg[i];o.risk+=U.pc[i]/1000}
  pk.forEach(o=>{o.share=o.n/n;o.cpc=o.n?o.ctb/o.n:0;o.npa=o.n?o.np/o.n:0;o.dsh=o.n?o.dig/o.n:0;o.rk=o.n?o.risk/o.n:0;o.cnt=o.n*W});
  const pkTbl=OTP.table('v6pk',[{k:'name',l:T('Paket','Bundle'),fmt:(v,r)=>`<b>${esc(v)}</b><span class="v6-sub">${F.eur2(r.fee)} / ${T('mes.','mo.')}</span>`},{k:'cnt',l:T('Stranke','Customers'),r:1,fmt:(v,r)=>`${F.nC(v)}<span class="v6-sub">${F.pct(r.share,0)}</span>`},{k:'npa',l:T('Produktov','Products'),r:1,fmt:v=>F.n(v,1)},{k:'dsh',l:T('Digit.','Digital'),r:1,fmt:v=>F.pct(v,0)},{k:'cpc',l:T('Prispevek','Contrib.'),r:1,fmt:v=>F.eur(v)},{k:'rk',l:T('Tveganje','Churn risk'),r:1,fmt:v=>OTP.risk(v)}],pk,{});
  // ---------- NBO
  const pipeRows=pipe.slice().sort((a,b)=>b.val-a.val).map(p=>({l:OTP.lbl('prod',p.k),v:p.val*W,txt:F.eurC(p.val*W),tip:`${OTP.lbl('prod',p.k)}\n|${T('stranke nad pragom','customers above threshold')}|${F.nC(p.n*W)}\n|${T('pričakovane sklenitve','expected sales')}|${F.nC(p.exp*W)}\n|${T('letna vrednost','annual value')}|${F.eurC(p.val*W)}\n|AUC|${D.models.prop[p.k]?F.n(D.models.prop[p.k],2):'—'}`}));
  const pipeTbl=OTP.table('v6pipe',[{k:'p',l:T('Produkt','Product'),fmt:(v,r)=>`${esc(v)}<span class="v6-sub">${T('marža','margin')} ${F.eur(r.m)} / ${T('leto','yr')}</span>`},{k:'n',l:T('Stranke','Customers'),r:1,fmt:v=>F.nC(v)},{k:'e',l:T('Sklenitve','Exp. sales'),r:1,fmt:v=>F.nC(v)},{k:'auc',l:'AUC',r:1,fmt:v=>v?F.n(v,2):'—'}],
   pipe.map(p=>({_i:p.k,p:OTP.lbl('prod',p.k),n:p.n*W,e:p.exp*W,m:M.prodMargin[p.k],auc:D.models.prop[p.k]})),{sort:'e'});
  leads.sort((a,b)=>b.v-a.v);
  const leadTbl=OTP.table('v6lead',[{k:'nm',l:T('Stranka','Customer'),fmt:(v,r)=>`<b>${esc(v)}</b><span class="v6-sub">${esc(r.seg)}</span>`},{k:'prod',l:T('Ponudba','Offer')},{k:'p',l:T('Verjetn.','Propensity'),r:1,fmt:v=>F.pct(v,0)},{k:'v',l:T('Vrednost','Exp. value'),r:1,fmt:v=>F.eur(v)}],
   leads.slice(0,60).map(l=>({_i:l.i,nm:OTP.name(l.i),seg:OTP.lbl('vseg',U.vs[l.i]),prod:OTP.lbl('prod',l.k),p:l.p,v:l.v})),{click:'cust',limit:8,sort:'v'});
  // ---------- kanali (mesečno + PY)
  const chm=S.ui.v6_ch||'dig';
  const CH={dig:[T('Digitalno aktivni','Digitally active'),(i)=>mon.dig[i]/mon.act[i],v=>F.pct(v,0)],mob:[T('Prijave v aplikacijo / stranko','App logins / customer'),i=>mon.mob[i]/mon.act[i],v=>F.n(v,1)],br:[T('Obiski poslovalnice / 100 strank','Branch visits / 100 customers'),i=>mon.br[i]/mon.act[i]*100,v=>F.n(v,1)],tx:[T('Kartične transakcije / stranko','Card transactions / customer'),i=>mon.tx[i]/mon.act[i],v=>F.n(v,1)]};
  const ms=Array.from({length:12},(_,j)=>L-11+j);
  const chAC=ms.map(i=>CH[chm][1](i)),chPY=ms.map(i=>CH[chm][1](i-12));
  const chChart=Ch.cols({labels:ms.map(OTP.mLab),series:[{kind:'py',vals:chPY},{kind:'ac',vals:chAC}],fmt:CH[chm][2],h:200,tip:i=>`${OTP.mLong(ms[i])}\nvar(--ac)|AC|${CH[chm][2](chAC[i])}\nvar(--py)|PY|${CH[chm][2](chPY[i])}\n|ΔPY|${F.dpct(chAC[i]/chPY[i]-1)}`});
  // ---------- strošek strežbe
  const csm=S.ui.v6_cs||'mix';
  let csRows;
  if(csm==='mix'){const G=[[T('Pretežno digitalni','Mostly digital'),i=>U.dg[i]&&U.br[i]<=1],[T('Hibridni','Hybrid'),i=>U.dg[i]&&U.br[i]>1],[T('Poslovalnica','Branch-led'),i=>!U.dg[i]]];
   csRows=G.map(([l,f])=>{const a=idx.filter(f);return {l,n:a.length,co:a.length?OTP.avg(a.map(i=>U.co[i])):0,ct:a.length?OTP.avg(a.map(i=>U.ct[i])):0,br:a.length?OTP.avg(a.map(i=>U.br[i])):0}})}
  else csRows=Array.from({length:7},(_,p)=>{const a=idx.filter(i=>U.cl[i]===p);return {l:OTP.lbl('persona',p),pre:`<span class="v6-sw" style="background:${OTP.persColor(p)}"></span>`,n:a.length,co:a.length?OTP.avg(a.map(i=>U.co[i])):0,ct:a.length?OTP.avg(a.map(i=>U.ct[i])):0,br:a.length?OTP.avg(a.map(i=>U.br[i])):0}}).filter(r=>r.n);
  const csBars=Ch.hbar(csRows.map(r=>({l:r.l,pre:r.pre,v:r.co,txt:F.eur(r.co),tip:`${r.l}\n|${T('stranke','customers')}|${F.nC(r.n*W)} (${F.pct(r.n/n,0)})\n|${T('strošek strežbe / leto','cost to serve / yr')}|${F.eur(r.co)}\n|${T('obiski poslovalnice / leto','branch visits / yr')}|${F.n(r.br,1)}\n|${T('prispevek / leto','contribution / yr')}|${F.eur(r.ct)}`})),{lw:200});
  // ---------- zemljevid
  const mm=S.ui.v6_map||'pen';
  const fNoR={...S.f,r:[]};const ridx=OTP.custIdx({f:fNoR});
  const R=M.regions.map((x,i)=>({_i:i,name:x.name,n:0,ct:0,dig:0}));for(const i of ridx){const o=R[U.r[i]];o.n++;o.ct+=U.ct[i];o.dig+=U.dg[i]}
  const cN=OTP.cube(['act','dig'],{by:'r',months:[L],f:fNoR}),cP=OTP.cube(['act'],{by:'r',months:[L-12],f:fNoR});
  R.forEach((o,i)=>{o.cnt=o.n*W;o.pen=o.cnt/M.regions[i].pop;o.dsh=cN.act[i]?cN.dig[i]/cN.act[i]:0;o.cpc=o.n?o.ct/o.n:0;o.yoy=cP.act[i]?cN.act[i]/cP.act[i]-1:0});
  const MP={cust:[T('Stranke','Customers'),o=>o.cnt,v=>F.nC(v)],pen:[T('Penetracija','Penetration'),o=>o.pen,v=>F.pct(v,0)],dig:[T('Digitalno aktivni','Digital share'),o=>o.dsh,v=>F.pct(v,0)],ctb:[T('Prispevek / stranko','Contribution / customer'),o=>o.cpc,v=>F.eur(v)],yoy:[T('Rast YoY','YoY growth'),o=>o.yoy,v=>F.dpct(v)]};
  const mv=R.map(MP[mm][1]);const mn=Math.min(...mv),mx=Math.max(...mv);
  const map=Ch.map({vals:mv.map(v=>mx>mn?(v-mn)/(mx-mn):.5),ramp:'grey',sel:S.f.r,txt:i=>MP[mm][2](mv[i]),
   tip:i=>`${R[i].name}\n|${T('stranke','customers')}|${F.nC(R[i].cnt)}\n|${T('penetracija (18+)','penetration (18+)')}|${F.pct(R[i].pen)}\n|${T('digitalno aktivni','digitally active')}|${F.pct(R[i].dsh)}\n|${T('prispevek / stranko','contribution / customer')}|${F.eur(R[i].cpc)}\n|${T('rast YoY','YoY growth')}|${F.dpct(R[i].yoy)}`});
  const regTbl=OTP.table('v6reg',[{k:'name',l:T('Regija','Region')},{k:'cnt',l:T('Stranke','Customers'),r:1,fmt:v=>F.nC(v)},{k:'pen',l:T('Penetr.','Penetr.'),r:1,fmt:v=>F.pct(v,0)},{k:'dsh',l:T('Digit.','Digital'),r:1,fmt:v=>F.pct(v,0)},{k:'cpc',l:T('Prispevek','Contrib.'),r:1,fmt:v=>F.eur(v)},{k:'yoy',l:'YoY',r:1,fmt:v=>`<span class="${v>=0?'up':'dn'}">${F.dpct(v)}</span>`}],R,{click:'reg',sort:'cnt'});
  const tk=[1,2,3,4,5,6,7,8].sort((a,b)=>tot[b]-tot[a]);const pMax=tk[0],pMin=tk[tk.length-1];
  const csS=csRows.slice().sort((a,b)=>b.co-a.co);const pkMax=pk.filter(o=>o.n).sort((a,b)=>b.cpc-a.cpc)[0];
  const rS=R.map((o,i)=>i).sort((a,b)=>mv[b]-mv[a]);
  // ---------- uvidi
  const savers=idx.filter(i=>OTP.owns(i,6)&&!OTP.owns(i,7)&&U.dep[i]>20000);
  const persCost=Array.from({length:7},(_,p)=>{const a=idx.filter(i=>U.cl[i]===p);return a.length?OTP.avg(a.map(i=>U.co[i])):0});
  const ins=[
   OTP.insight({tone:'bad',t:T(`${F.pct(low/n,0)} strank ima samo 1–2 produkta`,`${F.pct(low/n,0)} of customers hold only 1–2 products`),d:T(`Njihovo napovedano tveganje odliva je ${F.n(low&&hiN?(lowP/low)/(hiP/hiN):0,1)}-krat višje kot pri strankah s 3 ali več produkti.`,`Their predicted churn risk is ${F.n(low&&hiN?(lowP/low)/(hiP/hiN):0,1)}× that of customers with 3+ products.`),
    a:T('Vsaki stranki z nizko vezanostjo dodeliti eno naslednjo najboljšo ponudbo (kartica, limit, zavarovanje) v aplikaciji in poslovalnici.','Give every low-engagement customer one next best offer (card, overdraft, insurance) in the app and in branches.'),o:'CVM',kpi:T('produktov na stranko','products per customer')}),
   OTP.insight({tone:'opp',t:T(`${F.nC(savers.length*W)} varčevalcev z več kot 20.000 € nima skladov`,`${F.nC(savers.length*W)} savers with over €20,000 hold no funds`),d:T(`Ob nižjih obrestih depoziti odtekajo; potencial provizij pri 5 % prehodu: ${F.eurC(savers.length*W*.05*M.prodMargin[7])} letno.`,`With lower rates deposits are leaving; fee potential at 5% conversion: ${F.eurC(savers.length*W*.05*M.prodMargin[7])} a year.`),
    a:T('Ponudbo skladov usmeriti na varčevalce z zapadlimi vezavami; osebni bančnik za Premium.','Target fund offers at savers with maturing term deposits; personal banker for Premium.'),o:T('Produkti + Prodaja','Products + Sales'),kpi:T('AUM skladov, prehod iz depozitov','fund AUM, deposit-to-fund conversion')}),
   OTP.insight({tone:'opp',t:T(`Tradicionalni seniorji stanejo ${F.eur(persCost[4])} strežbe na leto`,`Traditional seniors cost ${F.eur(persCost[4])} a year to serve`),d:T(`Digitalni začetniki: ${F.eur(persCost[0])}. Razlika so predvsem obiski poslovalnic.`,`Digital starters: ${F.eur(persCost[0])}. The gap is mostly branch visits.`),
    a:T('V poslovalnicah ponuditi asistirano uvajanje v mobilno banko; storitve ohraniti tam, kjer stranke osebni stik cenijo.','Offer assisted mobile-banking onboarding in branches; keep personal service where customers value it.'),o:T('Mreža poslovalnic','Branch network'),kpi:T('digitalno aktivni 65+','digitally active 65+')}),
  ];
  return `${hero}
  <div class="grid mt">
   ${OTP.card(T(`Najbolj razširjen produkt: ${M.prod.sl[pMax].toLowerCase()} (${F.pct(tot[pMax],0)}), najmanj: ${M.prod.sl[pMin].toLowerCase()} (${F.pct(tot[pMin],0)})`,`Most held: ${M.prod.en[pMax].toLowerCase()} (${F.pct(tot[pMax],0)}); least: ${M.prod.en[pMin].toLowerCase()} (${F.pct(tot[pMin],0)})`),T('Penetracija produktov: delež aktivnih strank s produktom (%), po segmentih','Product penetration: share of active customers holding the product (%), by segment'),heat,{cls:'s12',right:OTP.segCtl('v6_pen',[['v',T('Vrednostni','Value')],['c',T('Vedenjski','Behavioural')]],pm)})}
   ${OTP.card(pipeRows[0]?T(`Največ vrednosti: ${pipeRows[0].l.toLowerCase()}, ${pipeRows[0].txt} letno`,`Most value: ${pipeRows[0].l.toLowerCase()}, ${pipeRows[0].txt} a year`):T('Naslednja najboljša ponudba','Next best offer'),T('Letna pričakovana vrednost ponudb nad pragom verjetnosti','Expected annual value of offers above the propensity threshold'),Ch.hbar(pipeRows,{lw:170})+`<div class="mt">${pipeTbl}</div>`,{cls:'s5',right:OTP.segCtl('v6_thr',[[.05,'5 %'],[.1,'10 %'],[.2,'20 %'],[.3,'30 %']],thr),note:T('Modeli nagnjenosti: gradient boosting, napoved sklenitve v 6 mesecih; AUC na testnem vzorcu.','Propensity models: gradient boosting, 6-month purchase prediction; AUC on a hold-out sample.')})}
   ${OTP.card(T('Najboljše priložnosti','Top leads'),T('Stranke z najvišjo pričakovano vrednostjo ponudbe · klik odpre Stranko 360','Customers with the highest expected offer value · click opens Customer 360'),`<div class="v6-lead">${leadTbl}</div>`,{cls:'s7'})}
   ${OTP.card(T(`${CH[chm][0]}: ${CH[chm][2](chAC[11])} v zadnjem mesecu, ${F.dpct(chPY[11]?chAC[11]/chPY[11]-1:0)} proti lani`,`${CH[chm][0]}: ${CH[chm][2](chAC[11])} in ${OTP.mLong(L)}, ${F.dpct(chPY[11]?chAC[11]/chPY[11]-1:0)} vs last year`),T('Uporaba kanalov · zadnjih 12 mesecev proti lani','Channel usage · last 12 months vs prior year'),chChart+OTP.legend([['AC','var(--ac)'],['PY','var(--py)']]),{cls:'s7',right:OTP.segCtl('v6_ch',Object.entries(CH).map(([k,v])=>[k,v[0]]),chm)})}
   ${OTP.card(csS.length>1?T(`${csS[0].l} stane ${F.eur(csS[0].co)} strežbe na leto, ${csS[csS.length-1].l.toLowerCase()} ${F.eur(csS[csS.length-1].co)}`,`${csS[0].l} cost ${F.eur(csS[0].co)} a year to serve, ${csS[csS.length-1].l.toLowerCase()} ${F.eur(csS[csS.length-1].co)}`):T('Strošek strežbe na stranko','Cost to serve per customer'),T('Letno, po načinu uporabe kanalov ali vedenjskem segmentu','Annual, by channel mix or behavioural segment'),csBars,{cls:'s5',right:OTP.segCtl('v6_cs',[['mix',T('Kanali','Channels')],['pers',T('Segmenti','Segments')]],csm)})}
   ${OTP.card(pkMax?T(`Največ prispevka na stranko prinaša paket ${pkMax.name} (${F.eur(pkMax.cpc)})`,`The ${pkMax.name} bundle brings the most contribution per customer (${F.eur(pkMax.cpc)})`):T('Paketi','Bundles'),T('Struktura, nadomestilo, vezanost in vrednost (nadomestila so izmišljena)','Mix, fee, engagement and value (fees are fictional)'),pkTbl,{cls:'s7'})}
   ${OTP.card(T('Uvidi in priporočila','Insights and recommendations'),'',`<div class="ins">${ins.join('')}</div>`,{cls:'s5'})}
   ${OTP.card(T(`${MP[mm][0]}: najvišja v regiji ${R[rS[0]].name} (${MP[mm][2](mv[rS[0]])}), najnižja v regiji ${R[rS[rS.length-1]].name} (${MP[mm][2](mv[rS[rS.length-1]])})`,`${MP[mm][0]}: highest in ${R[rS[0]].name} (${MP[mm][2](mv[rS[0]])}), lowest in ${R[rS[rS.length-1]].name} (${MP[mm][2](mv[rS[rS.length-1]])})`),T('Penetracija = stranke / prebivalci 18+ · klik na regijo jo izbere v vseh pogledih','Penetration = customers / residents 18+ · click a region to select it everywhere'),`<div class="v6-mapwrap"><div>${map}</div><div>${regTbl}</div></div>`,{cls:'s12',right:OTP.segCtl('v6_map',Object.entries(MP).map(([k,v])=>[k,v[0]]),mm)})}
  </div>`}
});
})();
