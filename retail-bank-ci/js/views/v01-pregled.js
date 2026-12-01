/* 1 · Pregled poslovanja — KPI, plan/realizacija (IBCS), most prispevka, odkloni po regijah, samodejni komentar */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,W=OTP.W,Ch=OTP.Ch;
const MEAS=['act','new','out','ctb','niid','niil','fee','cost','risk','dep','sal','dig','prod','loan','aum'];
const PLK=['act','new','out','ctb','niid','niil','fee','dig','prod','sal','dep'];
OTP.view({id:'pregled',n:1,group:'pos',period:true,
 sl:'Pregled poslovanja',en:'Performance overview',
 dsl:'Ključni kazalniki retail portfelja: realizacija (AC) proti planu (PL) in lanskemu letu (PY), z razlago, kaj je odklone povzročilo.',
 den:'Key retail portfolio indicators: actuals (AC) against plan (PL) and prior year (PY), with an explanation of what drove the deviations.',
 qsl:'Kako posluje retail portfelj glede na plan in lani — in zakaj?',qen:'How is the retail portfolio doing against plan and last year — and why?',
 render(){
  const m=S.m,ytd=OTP.ytd(m),pyM=ytd.map(x=>x-12).filter(x=>x>=0);const hasPL=m>=25;
  const mon=OTP.cube(MEAS.concat(PLK.map(k=>'pl_'+k)),{by:'m'});
  const sumM=(k,ms)=>ms.reduce((s,i)=>s+mon[k][i],0)*W;
  const A=k=>sumM(k,ytd),P=k=>hasPL?sumM('pl_'+k,ytd):null,Y=k=>sumM(k,pyM);
  const st=(k,i)=>mon[k][i]*W;
  const r=(a,b)=>b?a/b-1:null;
  const sp=k=>Ch.spark(Array.from({length:Math.min(24,m+1)},(_,j)=>mon[k][m-Math.min(23,m)+j]));
  const spR=(a,b)=>Ch.spark(Array.from({length:Math.min(24,m+1)},(_,j)=>{const i=m-Math.min(23,m)+j;return mon[a][i]/mon[b][i]}));
  const ratio=(a,b,i,pl)=>pl?(mon['pl_'+a][i]/mon['pl_'+b][i]):(mon[a][i]/mon[b][i]);
  const nii=A('niid')+A('niil'),niiP=hasPL?P('niid')+P('niil'):null,niiY=Y('niid')+Y('niil');
  const salR=ratio('sal','act',m),salP=hasPL?ratio('sal','act',m,1):null,salY=m>=12?ratio('sal','act',m-12):null;
  const digR=ratio('dig','act',m),digP=hasPL?ratio('dig','act',m,1):null,digY=m>=12?ratio('dig','act',m-12):null;
  const prR=ratio('prod','act',m),prP=hasPL?ratio('prod','act',m,1):null,prY=m>=12?ratio('prod','act',m-12):null;
  const ppf=v=>F.pp(v);const dnum=v=>F.sgn(v,x=>F.n(x,2));
  const kp=[
   OTP.kpi({k:T('Aktivne stranke','Active customers'),v:F.nC(st('act',m)),dpl:hasPL?r(st('act',m),st('pl_act',m)):null,dpy:m>=12?r(st('act',m),st('act',m-12)):null,spark:sp('act'),tip:T('Aktivne stranke\n|stanje konec meseca|','Active customers\n|end-of-month stock|')}),
   OTP.kpi({k:T('Nove stranke (YTD)','New customers (YTD)'),v:F.nC(A('new')),dpl:r(A('new'),P('new')),dpy:r(A('new'),Y('new')),spark:sp('new')}),
   OTP.kpi({k:T('Odšle stranke (YTD)','Lost customers (YTD)'),v:F.nC(A('out')),dpl:r(A('out'),P('out')),dpy:r(A('out'),Y('out')),good:'down',spark:sp('out')}),
   OTP.kpi({k:T('Primarna banka','Primary bank'),badge:`<span class="muted" title="${T('Delež strank s prilivom plače ali pokojnine','Share of customers with salary or pension inflow')}">ⓘ</span>`,v:F.pct(salR),dpl:salP!=null?salR-salP:null,dpy:salY!=null?salR-salY:null,dfmt:ppf,spark:spR('sal','act'),tip:T('Primarna banka\n|delež strank s prilivom plače ali pokojnine|','Primary bank\n|share with salary or pension inflow|')}),
   OTP.kpi({k:T('Digitalno aktivni','Digitally active'),v:F.pct(digR),dpl:digP!=null?digR-digP:null,dpy:digY!=null?digR-digY:null,dfmt:ppf,spark:spR('dig','act'),tip:T('Digitalno aktivni\n|vsaj ena prijava v mobilno ali spletno banko v mesecu|','Digitally active\n|at least one mobile or online login in the month|')}),
   OTP.kpi({k:T('Prispevek (YTD)','Contribution (YTD)'),v:F.eurC(A('ctb')),dpl:r(A('ctb'),P('ctb')),dpy:r(A('ctb'),Y('ctb')),spark:sp('ctb'),tip:T('Prispevek\n|NOP + provizije − stroški strežbe − strošek tveganja|','Contribution\n|NII + fees − cost to serve − risk cost|')}),
   OTP.kpi({k:T('Neto obrestni prihodki (YTD)','Net interest income (YTD)'),v:F.eurC(nii),dpl:niiP?nii/niiP-1:null,dpy:r(nii,niiY),spark:Ch.spark(Array.from({length:Math.min(24,m+1)},(_,j)=>{const i=m-Math.min(23,m)+j;return mon.niid[i]+mon.niil[i]}))}),
   OTP.kpi({k:T('Provizije (YTD)','Fees & commissions (YTD)'),v:F.eurC(A('fee')),dpl:r(A('fee'),P('fee')),dpy:r(A('fee'),Y('fee')),spark:sp('fee')}),
   OTP.kpi({k:T('Depoziti (stanje)','Deposits (balance)'),v:F.eurC(st('dep',m)),dpl:hasPL?r(st('dep',m),st('pl_dep',m)):null,dpy:m>=12?r(st('dep',m),st('dep',m-12)):null,spark:sp('dep')}),
   OTP.kpi({k:T('Produktov na stranko','Products per customer'),v:F.n(prR,2),dpl:prP!=null?prR-prP:null,dpy:prY!=null?prR-prY:null,dfmt:dnum,spark:spR('prod','act')}),
  ].join('');
  // --- mesečni graf
  const mk=S.ui.pr_m||'ctb';
  const MK={ctb:[T('Prispevek','Contribution'),F.eurC,'up'],nii:[T('Neto obrestni prihodki','Net interest income'),F.eurC,'up'],fee:[T('Provizije','Fees'),F.eurC,'up'],new:[T('Nove stranke','New customers'),F.nC,'up'],out:[T('Odšle stranke','Lost customers'),F.nC,'down']};
  const months=Array.from({length:12},(_,j)=>m-11+j).filter(i=>i>=0);
  const val=(k,i,pfx='')=>k==='nii'?(mon[pfx+'niid'][i]+mon[pfx+'niil'][i])*W:mon[pfx+k][i]*W;
  const ac=months.map(i=>val(mk,i)),py=months.map(i=>i>=12?val(mk,i-12):null),pl=months.map(i=>i>=25?val(mk,i,'pl_'):null);
  const colsChart=Ch.cols({labels:months.map(OTP.mLab),series:[{kind:'py',vals:py},{kind:'ac',vals:ac},{kind:'pl',vals:pl}],fmt:v=>MK[mk][1](v),h:210,
   tip:i=>`${OTP.mLong(months[i])}\nvar(--ac)|AC|${MK[mk][1](ac[i])}${pl[i]!=null?`\n|PL|${MK[mk][1](pl[i])}\n|ΔPL|${F.dpct(ac[i]/pl[i]-1)}`:''}${py[i]!=null?`\nvar(--py)|PY|${MK[mk][1](py[i])}\n|ΔPY|${F.dpct(ac[i]/py[i]-1)}`:''}`});
  // zgodba: kampanja, ki vpliva na izbrano meritev, kot pas na grafu
  const CK={fee:'fund',out:'ret'}[mk];const camp=CK&&OTP.D.camps.find(c=>c.id===CK);let colsOut=colsChart;
  if(camp){const n_=months.length,x0=46,x1=634,bw=(x1-x0)/n_,a=months.indexOf(camp.m0),b=months.indexOf(Math.min(camp.m1,months[n_-1]));
   if(a>=0&&b>=0){colsOut=colsChart.replace(/(<svg[^>]*>)/,`$1<rect x="${x0+bw*a}" y="10" width="${bw*(b-a+1)}" height="176" fill="var(--ac)" fill-opacity=".09"/>`).replace('</svg>',`<text x="${x0+bw*(a+b+1)/2}" y="21" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ac-d)">${OTP.esc(T('kampanja: ','campaign: ')+T(camp.sl,camp.en))}</text></svg>`)}}
  const sum12=a=>a.reduce((s,v)=>s+(v||0),0);const okPY=py.every(v=>v!=null);const d12=okPY?sum12(ac)/sum12(py)-1:null;
  // --- most prispevka PY → AC
  const d=k=>A(k)-Y(k);
  const brSteps=[{l:T('NOP depoziti','NII deposits'),v:d('niid')},{l:T('NOP krediti','NII loans'),v:d('niil')},{l:T('Provizije','Fees'),v:d('fee')},{l:T('Stroški strežbe','Cost to serve'),v:-d('cost')},{l:T('Strošek tveganja','Risk cost'),v:-d('risk')}];
  const wf=Ch.waterfall({steps:[{l:T('Prispevek PY','Contribution PY'),v:Y('ctb'),total:1},...brSteps,{l:T('Prispevek AC','Contribution AC'),v:A('ctb'),total:1}],h:240,fmt:v=>F.eurC(v)});
  const brBig=brSteps.slice().sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))[0];
  // --- odstopanja po regijah
  const rk=S.ui.pr_r||'ctb';
  let regTxt='',regRows=[];
  if(hasPL){const reg=OTP.cube(['ctb','fee','niid','niil','new','out','pl_ctb','pl_fee','pl_niid','pl_niil','pl_new','pl_out'],{by:'r',months:ytd,f:{...S.f,r:[]}});
   const g=(k,i,p='')=>k==='nii'?reg[p+'niid'][i]+reg[p+'niil'][i]:reg[p+k][i];
   const rows=M.regions.map((x,i)=>({l:x.name,id:i,v:g(rk,i)/g(rk,i,'pl_')-1,tip:`${x.name}\n|AC|${MK[rk][1](g(rk,i)*W)}\n|PL|${MK[rk][1](g(rk,i,'pl_')*W)}\n|Δ|${F.sgn((g(rk,i)-g(rk,i,'pl_'))*W,MK[rk][1])}`})).sort((a,b)=>(MK[rk][2]==='down'?-1:1)*(b.v-a.v));
   regRows=rows;regTxt=Ch.vbar(rows,{good:MK[rk][2],click:'reg',lw:150})}
  else regTxt=`<p class="empty">${T('Plan je na voljo za leto 2026.','Plan is available for 2026.')}</p>`;
  // --- samodejni komentar odklonov
  const com=hasPL?commentary(ytd):[];
  // --- tok strank
  const start=m>=1?st('act',ytd[0]-1>=0?ytd[0]-1:0):st('act',0);
  const flow=Ch.waterfall({steps:[{l:T('Stranke 31. 12.','Customers 31 Dec'),v:start,total:1},{l:T('Nove','New'),v:A('new')},{l:T('Odšle','Lost'),v:-A('out')},{l:T('Stranke zdaj','Customers now'),v:st('act',m),total:1}],h:220,fmt:v=>F.nC(v),wrap:12});
  const ins=insights(m,ytd,{nii,niiP,niiY,fee:A('fee'),feeP:P('fee'),feeY:Y('fee'),out:A('out'),outP:P('out'),newA:A('new'),newP:P('new')});
  const ctbA=A('ctb'),ctbP=P('ctb'),ctbY=Y('ctb');const dC=hasPL?r(ctbA,ctbP):r(ctbA,ctbY);const vsTxt=hasPL?T('planom','plan'):T('lanskim letom','last year');
  const dsub=(dv,down,lab)=>dv==null?'':`<span class="${(down?dv<=0:dv>=0)?'up':'dn'}">${F.dpct(dv)}</span> ${lab}`;
  const dFee=hasPL?r(A('fee'),P('fee')):r(A('fee'),Y('fee')),dNii=hasPL&&niiP?nii/niiP-1:r(nii,niiY),dOut=hasPL?r(A('out'),P('out')):r(A('out'),Y('out'));
  const lab=hasPL?T('proti planu','vs plan'):T('proti lani','vs last year');
  const netN=A('new')-A('out');
  const hero=OTP.hero({h:T(`Prispevek je ${F.pct(Math.abs(dC||0),1)} ${(dC||0)>=0?'nad':'pod'} ${vsTxt}: provizije ${F.dpct(dFee||0)}, obrestni prihodki ${F.dpct(dNii||0)}.`,`Contribution is ${F.pct(Math.abs(dC||0),1)} ${(dC||0)>=0?'above':'below'} ${vsTxt}: fees ${F.dpct(dFee||0)}, net interest income ${F.dpct(dNii||0)}.`),
   p:T(`Portfelj ima ${F.nC(st('act',m))} aktivnih strank; letos ${F.nC(A('new'))} novih in ${F.nC(A('out'))} odšlih, neto ${F.sgn(netN,F.nC)} strank. Primarna banka je za ${F.pct(salR,0)} strank.`,`The portfolio has ${F.nC(st('act',m))} active customers; this year ${F.nC(A('new'))} joined and ${F.nC(A('out'))} left, net ${F.sgn(netN,F.nC)} customers. ${F.pct(salR,0)} use us as their primary bank.`),
   items:[{k:T('Prispevek (YTD)','Contribution (YTD)'),v:F.eurC(ctbA),sub:dsub(dC,0,lab)},{k:T('Neto obrestni prihodki','Net interest income'),v:F.eurC(nii),sub:dsub(dNii,0,lab)},{k:T('Provizije','Fees & commissions'),v:F.eurC(A('fee')),sub:dsub(dFee,0,lab)},{k:T('Odšle stranke','Lost customers'),v:F.nC(A('out')),sub:dsub(dOut,1,lab)}],
   foot:[`${T('Obdobje','Period')}: <b>${OTP.mLong(ytd[0])} – ${OTP.mLong(m)}</b>`,`${T('Digitalno aktivni','Digitally active')}: <b>${F.pct(digR,0)}</b>`,`${T('Produktov na stranko','Products per customer')}: <b>${F.n(prR,2)}</b>`]});
  const t12=d12==null?T('Po mesecih: realizacija, plan in lani','By month: actual, plan and prior year'):T(`${MK[mk][0]}: ${F.dpct(d12)} glede na lani`,`${MK[mk][0]}: ${F.dpct(d12)} vs last year`);
  const tBr=T(`Prispevek ${F.sgn(ctbA-ctbY,F.eurC)} glede na lani; največji vpliv: ${brBig.l} (${F.sgn(brBig.v,F.eurC)})`,`Contribution ${F.sgn(ctbA-ctbY,F.eurC)} vs last year; biggest driver: ${brBig.l} (${F.sgn(brBig.v,F.eurC)})`);
  const tFl=T(`Portfelj je letos ${netN>=0?'zrasel':'upadel'} za ${F.nC(Math.abs(netN))} strank`,`The portfolio ${netN>=0?'grew':'shrank'} by ${F.nC(Math.abs(netN))} customers this year`);
  const gd=x=>MK[rk][2]==='down'?x.v<0:x.v>0;const nG=regRows.filter(gd).length,rF=regRows[0],rL=regRows[regRows.length-1];
  const tRg=!regRows.length?T('Odstopanje od plana po regijah','Deviation from plan by region'):nG===0?T(`Vse regije zaostajajo za planom: najmanj ${rF.l} (${F.dpct(rF.v)}), najbolj ${rL.l} (${F.dpct(rL.v)})`,`Every region is behind plan: least ${rF.l} (${F.dpct(rF.v)}), most ${rL.l} (${F.dpct(rL.v)})`)
   :nG===regRows.length?T(`Vse regije presegajo plan; najbolj ${rF.l} (${F.dpct(rF.v)})`,`Every region beats plan; most of all ${rF.l} (${F.dpct(rF.v)})`)
   :T(`${nG} od ${regRows.length} regij nad planom; najboljša ${rF.l} (${F.dpct(rF.v)}), najšibkejša ${rL.l} (${F.dpct(rL.v)})`,`${nG} of ${regRows.length} regions ahead of plan; best ${rF.l} (${F.dpct(rF.v)}), weakest ${rL.l} (${F.dpct(rL.v)})`);
  return `${hero}<div class="kpis mt">${kp}</div>
  <div class="grid mt">
   ${OTP.card(t12,T('Zadnjih 12 mesecev · AC polno, PY sivo, PL obroba','Last 12 months · AC solid, PY grey, PL outline'),`<div style="margin:0 0 10px">${OTP.segCtl('pr_m',Object.entries(MK).map(([k,v])=>[k,v[0]]),mk)}</div>`+colsOut+OTP.legend([['AC','var(--ac)'],['PY','var(--py)'],['PL','#fff','o']]),{cls:'s8'})}
   ${OTP.card(T('Samodejni komentar odklonov','Automatic variance commentary'),T('Največji odkloni od plana YTD po regijah in segmentih','Largest YTD deviations from plan by region and segment'),com.length?`<ul style="margin:0;padding-left:18px;display:grid;gap:8px;font-size:13px">${com.map(c=>`<li>${c}</li>`).join('')}</ul>`:`<p class="empty">${T('Plan je na voljo za leto 2026.','Plan is available for 2026.')}</p>`,{cls:'s4'})}
   ${OTP.card(tBr,T('YTD, kaj je prispevalo k spremembi','YTD, what drove the change'),wf,{cls:'s7',note:T('Padec obrestnih mer ECB (4,0 % → 2,0 %) zmanjšuje marže na depozitih; rast provizij del izpada nadomesti.','Falling ECB rates (4.0% → 2.0%) compress deposit margins; fee growth offsets part of the gap.')})}
   ${OTP.card(tFl,T('Začetno stanje + nove − odšle','Opening + new − lost'),flow,{cls:'s5'})}
   ${OTP.card(tRg,T('YTD, relativno · klik na regijo jo izbere v vseh pogledih','YTD, relative · click a region to select it everywhere'),`<div style="margin:0 0 10px">${OTP.segCtl('pr_r',Object.entries(MK).map(([k,v])=>[k,v[0]]),rk)}</div>`+regTxt,{cls:'s6'})}
   ${OTP.card(T('Uvidi in priporočila','Insights and recommendations'),T('Kaj iz tega sledi za upravo','What this means for management'),`<div class="ins">${ins.join('')}</div>`,{cls:'s6'})}
  </div>`}
});
function commentary(ytd){
 const W=OTP.W;const out=[];const ms=['ctb','fee','new','out','nii'];
 const NM={ctb:T('Prispevek','Contribution'),fee:T('Provizije','Fees'),new:T('Število novih strank','New customers'),out:T('Število odšlih strank','Lost customers'),nii:T('Neto obrestni prihodki','Net interest income')};
 const cands=[];
 for(const by of ['r','v']){const c=OTP.cube(['ctb','fee','niid','niil','new','out','pl_ctb','pl_fee','pl_niid','pl_niil','pl_new','pl_out'],{by,months:ytd});
  const n=by==='r'?12:4;for(let i=0;i<n;i++)for(const k of ms){const a=k==='nii'?c.niid[i]+c.niil[i]:c[k][i],p=k==='nii'?c.pl_niid[i]+c.pl_niil[i]:c['pl_'+k][i];if(!p)continue;const rel=a/p-1;const money=k==='new'||k==='out'?0:1;
   const good=k==='out'?rel<0:rel>0;const score=Math.abs(rel)*Math.sqrt(Math.abs(p));cands.push({by,i,k,rel,abs:(a-p)*W,good,money,score})}}
 cands.sort((a,b)=>b.score-a.score);const used=new Set();
 for(const c of cands){const key=c.k+c.by;if(used.has(key))continue;used.add(key);
  const where=c.by==='r'?T('v regiji ','in ')+OTP.M.regions[c.i].name+(S.lang==='en'?' region':''):T('v segmentu ','in the ')+OTP.lbl('vseg',c.i)+(S.lang==='en'?' segment':'');
  const dir=c.rel>0?T('nad planom','above plan'):T('pod planom','below plan');
  out.push(`<b>${NM[c.k]}</b> ${where}: <b class="${c.good?'up':'dn'}">${F.dpct(c.rel)}</b> ${dir} (${F.sgn(c.abs,c.money?F.eurC:F.nC)}).`);
  if(out.length>=5)break}
 return out}
function insights(m,ytd,v){
 const out=[];
 if(v.niiP)out.push(OTP.insight({tone:'bad',t:T(`Neto obrestni prihodki so ${F.dpct(v.nii/v.niiP-1)} pod planom`,`Net interest income is ${F.dpct(v.nii/v.niiP-1)} versus plan`),
  d:T('Obrestne mere so padle hitreje, kot je predvideval plan, zato se manjša marža na vpogledne in vezane depozite.','Rates fell faster than the plan assumed, which compresses margins on sight and term deposits.'),
  a:T('Nadaljevati premik k provizijam: skladi za varčevalce in kartice; marže na vezane depozite spremljati tedensko.','Keep shifting towards fee income: funds for savers and cards; monitor term-deposit margins weekly.'),o:T('Finance + Produkti','Finance + Products'),kpi:T('delež provizij v prihodkih','fee share of income')}));
 if(v.feeP)out.push(OTP.insight({tone:'good',t:T(`Provizije so ${F.dpct(v.fee/v.feeP-1)} nad planom`,`Fees are ${F.dpct(v.fee/v.feeP-1)} versus plan`),
  d:T(`Rast glede na lani: ${F.dpct(v.fee/v.feeY-1)}. Največ prispevajo skladi, kartice in paketi.`,`Growth versus last year: ${F.dpct(v.fee/v.feeY-1)}. Funds, cards and bundles contribute most.`),
  a:T('Kampanjo »Skladi za varčevalce« razširiti na podobne stranke (glej Pobude in učinek).','Scale the "Funds for savers" campaign to look-alike customers (see Initiatives & impact).'),o:T('Prodaja + CVM','Sales + CVM'),kpi:T('dodatni prihodek proti kontrolni skupini','incremental income vs control group')}));
 if(v.outP)out.push(OTP.insight({tone:v.out>v.outP?'bad':'good',t:T(`Odliv strank je ${F.dpct(v.out/v.outP-1)} glede na plan`,`Customer attrition is ${F.dpct(v.out/v.outP-1)} versus plan`),
  d:T('Najmočnejši zgodnji signal je izguba priliva plače — običajno 2 do 5 mesecev pred zaprtjem računa.','The strongest early signal is a lost salary inflow — usually 2 to 5 months before the account is closed.'),
  a:T('Vsak teden poslati seznam ogroženih strank z največjo vrednostjo v tveganju v poslovalnice in kontaktni center.','Send a weekly list of the at-risk customers with the highest value at risk to branches and the contact centre.'),o:T('Mreža poslovalnic','Branch network'),kpi:T('preprečeni odhodi proti kontroli','prevented churn vs control')}));
 if(v.newP)out.push(OTP.insight({tone:'opp',t:T(`Novih strank je ${F.dpct(v.newA/v.newP-1)} glede na plan, a aktivacija zaostaja`,`New customers are ${F.dpct(v.newA/v.newP-1)} versus plan, but activation lags`),
  d:T('Stranke, pridobljene prek mobilne aplikacije, redkeje prenesejo plačo v prvih 90 dneh.','Customers acquired via the mobile app are less likely to move their salary in the first 90 days.'),
  a:T('Program aktivacije v 90 dneh postaviti kot standard za vse digitalne stranke.','Make the 90-day activation journey the default for all digital customers.'),o:T('Digitalna prodaja','Digital sales'),kpi:T('priliv plače v 90 dneh','salary inflow within 90 days')}));
 return out}
})();
