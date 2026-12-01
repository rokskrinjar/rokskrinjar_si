/* 7 · Odliv in zadrževanje — napoved, zgodnji signali, seznam ogroženih, model, donosnost zadrževanja
   Paleta: skrilasta modra za podatke (body[data-view=odliv]), siva za primerjavo, zelena/rdeča samo za dobro/slabo. */
(function(){
const OTP=window.OTP,S=OTP.S,T=OTP.T,F=OTP.F,M=OTP.M,W=OTP.W,Ch=OTP.Ch,D=OTP.D,L=OTP.L,esc=OTP.esc;
const CM=D.models.churn;const FEE_M=16; // podražitev paketa apr 2025
function css(){if(document.getElementById('v7css'))return;const s=document.createElement('style');s.id='v7css';s.textContent=`
.v7-rs{display:flex;flex-wrap:wrap;gap:3px}
.v7-rs .tag{font-size:11px;margin:0}
.v7-act{font-size:12px;color:var(--ink2)}
.v7-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
table[data-tbl=v7list]{min-width:900px}table[data-tbl=v7list] td.r{white-space:nowrap}
.v7-act{min-width:170px;max-width:220px}.v7-rs{max-width:170px}
.v7-opt{background:#eef2f6;border-radius:10px;padding:10px 12px;font-size:13px;margin-top:10px}
.v7-lg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--ink2);margin-top:8px}
.v7-lg span{display:inline-flex;align-items:center;gap:6px}.v7-lg i{display:inline-block;width:16px;height:10px;border-radius:2px}
.v7-sig{display:grid;gap:11px}
.v7-sr{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr) 46px;gap:12px;align-items:center}
.v7-sr .l b{display:block;font-size:13px;font-weight:600;line-height:1.3}.v7-sr .l span{font-size:11.5px;color:var(--ink3)}
.v7-st{position:relative;height:12px;background:var(--line2);border-radius:6px}
.v7-st i{position:absolute;left:0;top:0;bottom:0;border-radius:6px}
.v7-st em{position:absolute;top:-4px;bottom:-4px;border-left:2px solid var(--ink2)}
.v7-sr .v{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
@media (max-width:520px){.v7-sr{grid-template-columns:minmax(0,1fr) 46px}.v7-st{grid-column:1/-1;order:3}}
.v7-ins{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}`;document.head.appendChild(s)}
const feat=k=>(CM.reas||CM.feats)[S.lang][k];
// barve tveganja: nizko = nevtralno sivo-modro, visoko = vedno temnejša rdeča
const RISK_C=['#d5dae0','#b9c4cf','#f1c7bf','#e38c7f','#cc3a2f','#93231b'];
const liftC=l=>l<1.2?'#b9c4cf':l<2?'#eaa497':l<4?'#d8604f':'#a8291f';
function action(i){const U=OTP.U,rs=OTP.reasons(i),r=rs[0];
 if(U.vs[i]>=2)return T('Osebni bančnik: klic v 5 dneh, pregled ponudbe','Personal banker: call within 5 days, review the offer');
 if(r===1||r===0)return T('Klic: ponudba za vrnitev priliva plače (paket brez nadomestila 6 mes.)','Call: offer to bring the salary back (bundle fee waived for 6 mo.)');
 if(r===2)return T('Ponudba varčevanja ali skladov; preveriti, kam gredo sredstva','Savings or fund offer; check where the money is going');
 if(r===3||r===4||r===5)return T('Digitalni opomnik + pomoč v aplikaciji; ponudba kartice','Digital nudge + in-app help; card offer');
 if(r===6)return T('Navzkrižna ponudba: ','Cross-sell: ')+(U.nb[i]>=0?OTP.lbl('prod',U.nb[i]):T('kartica','card'));
 return T('Kontakt iz kontaktnega centra, anketa zadovoljstva','Contact-centre call, satisfaction check')}
// oznake za mesece napovedi (po L): isti mesec lani + 1 leto
const fLab=m=>{const o=M.months[m-12];let s=OTP.mLab(m-12);if(o.mo===0)s=s.replace(/'\d\d/,"'"+String(o.y+1).slice(2));return s};
const fLong=m=>OTP.mLong(m-12).replace(/\d{4}$/,y=>String(+y+1));
/* graf z zgodbo: AC (črta) proti PY (črtkano), ploskev razlike (zeleno manj odhodov / rdeče več), opombe, napoved s intervalom */
function story(o){const{ms,ac,py,fc,lo,hi,ret,out}=o;const nA=ms.length,n=nA+fc.length;
 const Wd=640,h=246,x0=48,x1=Wd-56,y0=24,y1=h-24;
 const sc=Ch.nice(Math.max(...ac,...py,...hi));
 const xs=i=>x0+(x1-x0)*i/(n-1),ys=v=>y1-(v-sc.min)/(sc.max-sc.min)*(y1-y0),st=(x1-x0)/(n-1);
 const P=(v,i)=>xs(i).toFixed(1)+','+ys(v).toFixed(1);
 let g=`<defs><pattern id="v7h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--ac)" stroke-width="1.6" stroke-opacity=".6"/></pattern></defs>`;
 for(let v=sc.min;v<=sc.max+1e-9;v+=sc.step){const y=ys(v);g+=`<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${x0-6}" y="${y+4}" text-anchor="end" font-size="10.5" fill="var(--ink3)">${F.pct(v,2)}</text>`}
 if(ret){const a=ms.indexOf(ret.m0),b=ms.indexOf(Math.min(ret.m1,ms[nA-1]));if(a>=0&&b>=0)g+=`<rect x="${xs(a)-st/2}" y="${y0}" width="${xs(b)-xs(a)+st}" height="${y1-y0}" fill="var(--ac)" fill-opacity=".09"/><text x="${(xs(a)+xs(b))/2}" y="${y0-8}" text-anchor="middle" font-size="10.5" fill="var(--ac-d)" font-weight="600">${esc(T('zadrževalna akcija','retention campaign'))}</text>`}
 const sx=xs(nA-1)+st/2;g+=`<line x1="${sx}" x2="${sx}" y1="${y0}" y2="${y1}" stroke="var(--ink3)" stroke-dasharray="2 3"/><text x="${(xs(nA)+xs(n-1))/2}" y="${y0-8}" text-anchor="middle" font-size="10.5" fill="var(--ac-d)" font-weight="600">${esc(T('napoved','forecast'))}</text>`;
 for(let i=0;i<nA-1;i++){const gd=ac[i]+ac[i+1]<=py[i]+py[i+1];g+=`<polygon points="${P(py[i],i)} ${P(py[i+1],i+1)} ${P(ac[i+1],i+1)} ${P(ac[i],i)}" fill="var(--${gd?'good':'bad'})" fill-opacity=".17"/>`}
 const up=[[ac[nA-1],nA-1]].concat(hi.map((v,k)=>[v,nA+k])),dn=[[ac[nA-1],nA-1]].concat(lo.map((v,k)=>[v,nA+k])).reverse();
 g+=`<polygon points="${up.concat(dn).map(([v,i])=>P(v,i)).join(' ')}" fill="url(#v7h)"/>`;
 g+=`<polyline points="${py.map(P).join(' ')}" fill="none" stroke="var(--py-l)" stroke-width="1.6" stroke-dasharray="4 3" stroke-linejoin="round"/>`;
 g+=`<polyline points="${ac.map(P).join(' ')}" fill="none" stroke="var(--ac)" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>`;
 g+=`<polyline points="${P(ac[nA-1],nA-1)} ${fc.map((v,k)=>P(v,nA+k)).join(' ')}" fill="none" stroke="var(--ac)" stroke-width="2" stroke-dasharray="5 4"/>`;
 ac.forEach((v,i)=>{const last=i===nA-1;g+=`<circle cx="${xs(i)}" cy="${ys(v)}" r="${last?4.5:2.6}" fill="var(--ac)" ${last?'stroke="#fff" stroke-width="2"':''}/>`});
 g+=`<text x="${xs(nA-1)}" y="${ys(ac[nA-1])+(ac[nA-1]<py[nA-1]?18:-10)}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ac-d)">${F.pct(ac[nA-1],2)}</text>`;
 g+=`<text x="${xs(n-1)+7}" y="${ys(fc[fc.length-1])+4}" font-size="10.5" font-weight="600" fill="var(--ac-d)">${F.pct(fc[fc.length-1],2)}</text>`;
 const fj=ms.indexOf(FEE_M+12);if(fj>=0){const x=xs(fj),y=ys(py[fj]),r=fj<nA-5;g+=`<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="var(--py-l)" stroke-width="1.6"/><text x="${x+(r?9:-9)}" y="${y-7}" text-anchor="${r?'start':'end'}" font-size="10.5" fill="var(--ink2)">${esc(T('lani: podražitev paketa +1 €','last year: bundle fee +€1'))}</text>`}
 for(let i=0;i<n;i++){const f=i>=nA,m=f?L+(i-nA+1):ms[i];g+=`<text x="${xs(i)}" y="${h-7}" text-anchor="middle" font-size="10.5" fill="${f?'var(--ac-d)':'var(--ink3)'}" ${f?'font-weight="600"':''}>${esc(f?fLab(m):OTP.mLab(m))}</text>`;
  const tip=f?`${fLong(m)}\nvar(--ac)|${T('napoved','forecast')}|${F.pct(fc[i-nA],2)}\n|${T('interval','range')}|${F.pct(lo[i-nA],2)} – ${F.pct(hi[i-nA],2)}`
   :`${OTP.mLong(m)}\nvar(--ac)|${T('letos','this year')}|${F.pct(ac[i],2)}\nvar(--py-l)|${T('lani','last year')}|${F.pct(py[i],2)}\n|${T('razlika','difference')}|${F.pp(ac[i]-py[i],2)}\n|${T('odšle stranke','customers lost')}|${F.nC(out[i])}`;
  g+=`<rect x="${xs(i)-st/2}" y="${y0}" width="${st}" height="${y1-y0}" fill="transparent" data-tip="${esc(tip)}"/>`}
 const lg=`<div class="v7-lg"><span><i style="height:3px;background:var(--ac)"></i>${T('letos (AC)','this year (AC)')}</span><span><i style="height:0;border-top:2px dashed var(--py-l);background:none"></i>${T('lani (PY)','last year (PY)')}</span><span><i style="background:var(--good);opacity:.3"></i>${T('manj odhodov kot lani','fewer leavers than last year')}</span><span><i style="background:var(--bad);opacity:.3"></i>${T('več odhodov','more leavers')}</span><span><i style="background:repeating-linear-gradient(45deg,var(--ac) 0 1.5px,transparent 1.5px 5px);border:1px solid var(--ac)"></i>${T('napoved z intervalom','forecast with range')}</span></div>`;
 return `<div class="chart"><svg viewBox="0 0 ${Wd} ${h}" role="img" aria-label="${esc(T('Mesečna stopnja odliva, letos proti lani, z napovedjo za 3 mesece','Monthly churn rate, this year vs last year, with a 3-month forecast'))}">${g}</svg></div>${lg}`}
OTP.view({id:'odliv',n:7,group:'ukr',
 sl:'Odliv in zadrževanje',en:'Churn & retention',
 dsl:'Napoved odhoda v naslednjih 3 mesecih, zgodnji signali, razlogi po stranki in prioritetni seznam za zadrževanje.',
 den:'Prediction of leaving within the next 3 months, early signals, reasons per customer and a prioritised retention list.',
 qsl:'Kdo bo odšel, zakaj in koga rešiti najprej?',qen:'Who will leave, why, and whom should we save first?',
 render(){css();
  const U=OTP.U,idx=OTP.custIdx(),n=idx.length||1;
  const P=i=>U.pc[i]/1000,VR=i=>P(i)*Math.max(0,U.clv[i]);
  let exp=0,var_=0,hi=0,lost=0;for(const i of idx){exp+=P(i);var_+=VR(i);if(P(i)>=.1)hi++;if(U.ss[i]>=0)lost++}
  // mesečna stopnja odliva (cube)
  const mon=OTP.cube(['act','out'],{by:'m'});
  const rate=i=>mon.act[i]?mon.out[i]/mon.act[i]:0;
  const r12=a=>{let o=0,c=0;for(let j=0;j<12;j++){o+=mon.out[a-j];c+=mon.act[a-j]}return o/(c/12)};
  const ann=r12(L),annPY=r12(L-12),dAnn=annPY?ann/annPY-1:0;
  // trend + napoved (verjetnosti modela, sezonski profil lanskih mesecev)
  const ms=Array.from({length:12},(_,j)=>L-11+j);const ac=ms.map(rate),py=ms.map(i=>rate(i-12));
  const base=exp/n/3,sea=[1,2,3].map(k=>rate(L-12+k)||base),ssum=sea.reduce((a,b)=>a+b,0)||1;
  const fc=sea.map(x=>base*3*x/ssum),fLo=fc.map(v=>v*.85),fHi=fc.map(v=>v*1.15);
  const below=ac.filter((v,i)=>v<py[i]).length;
  const retC=D.camps.find(c=>c.id==='ret');
  const trend=story({ms,ac,py,fc,lo:fLo,hi:fHi,ret:retC,out:ms.map(m=>mon.out[m]*W)});
  // porazdelitev tveganja
  const B=[[0,.01],[.01,.02],[.02,.05],[.05,.1],[.1,.2],[.2,1.01]];const bl=['< 1 %','1–2 %','2–5 %','5–10 %','10–20 %','≥ 20 %'];
  const bc=B.map(()=>0),bv=B.map(()=>0);for(const i of idx){const p=P(i);const b=B.findIndex(([a,c])=>p>=a&&p<c);bc[b]++;bv[b]+=VR(i)}
  const n5=bc[3]+bc[4]+bc[5];
  const dist=Ch.cols({labels:bl,series:[{kind:'ac',vals:bc.map(x=>x*W),color:i=>RISK_C[i]}],fmt:F.nC,h:200,labelsOn:1,tip:i=>`${bl[i]}\n${RISK_C[i]}|${T('stranke','customers')}|${F.nC(bc[i]*W)}\n|${T('vrednost v tveganju','value at risk')}|${F.eurC(bv[i]*W)}`});
  // dejavniki
  const imp=CM.imp.slice().sort((a,b)=>b.v-a.v);const mxI=imp[0].v||1;
  const impBars=Ch.hbar(imp.filter(x=>x.v>0).map(x=>({l:S.lang==='en'?x.en:x.sl,v:x.v/mxI,txt:F.n(x.v/mxI*100,0)})),{lw:230,max:1});
  const top=idx.slice().sort((a,b)=>P(b)-P(a)).slice(0,Math.max(1,Math.round(n*.1)));const rc=new Array(CM.feats.sl.length).fill(0);for(const i of top)for(const r of OTP.reasons(i))rc[r]++;
  const rcBars=Ch.hbar(rc.map((c,k)=>({l:feat(k),v:c/top.length,txt:F.pct(c/top.length,0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v),{lw:230,max:1});
  // zgodnji signali
  const all=OTP.custIdx({all:true});const avgP=exp/n;
  const sigObs=(()=>{let s=0,c=0;for(const i of all){const ss=U.ss[i];if(ss>=0&&ss<=L-6){s++;if(U.cm[i]>=0&&U.cm[i]<=ss+6)c++}}return s?c/s:0})();
  const baseObs=(()=>{let s=0,c=0;const m0=L-18;for(const i of all){if(U.am[i]>m0)continue;if(U.cm[i]>=0&&U.cm[i]<=m0)continue;if(U.ss[i]>=0&&U.ss[i]<=m0+6)continue;s++;if(U.cm[i]>=0&&U.cm[i]<=m0+6)c++}return s?c/s:0})();
  const SIG=[
   [T('Izgubljen priliv plače','Lost salary inflow'),i=>U.ss[i]>=0],
   [T('Padec stanja na računu','Falling account balance'),i=>OTP.reasons(i).includes(2)],
   [T('Manj prijav v aplikacijo','Fewer app logins'),i=>OTP.reasons(i).some(r=>r===3||r===4)],
   [T('Manj kartičnih transakcij','Fewer card transactions'),i=>OTP.reasons(i).includes(5)],
   [T('Nova stranka brez priliva plače','New customer without salary inflow'),i=>U.am[i]>=L-11&&(U.fs[i]<0||U.fs[i]>U.am[i]+3)],
   [T('Samo 1–2 produkta, brez plače','Only 1–2 products, no salary'),i=>OTP.nprod(i)<=2&&!U.sal[i]],
  ];
  const sigRows=SIG.map(([l,f])=>{const a=idx.filter(f);const p=a.length?OTP.avg(a.map(P)):0;return {l,cnt:a.length*W,p,lift:avgP?p/avgP:0,var:OTP.sum(a.map(VR))*W}}).sort((a,b)=>b.lift-a.lift);
  const mxL=Math.max(1.5,...sigRows.map(r=>r.lift))*1.04;
  const sigHtml=`<div class="v7-sig">${sigRows.map(r=>`<div class="v7-sr" data-tip="${esc(`${r.l}\n${liftC(r.lift)}|${T('tveganje odhoda','churn risk')}|${F.pct(r.p,1)}\n|${T('povprečje','average')}|${F.pct(avgP,1)}\n|${T('stranke','customers')}|${F.nC(r.cnt)}\n|${T('vrednost v tveganju','value at risk')}|${F.eurC(r.var)}`)}"><div class="l"><b>${esc(r.l)}</b><span>${F.nC(r.cnt)} ${T('strank','customers')} · ${F.eurC(r.var)} ${T('v tveganju','at risk')}</span></div><div class="v7-st"><i style="width:${Math.min(100,r.lift/mxL*100)}%;background:${liftC(r.lift)}"></i><em style="left:${100/mxL}%"></em></div><div class="v">${F.n(r.lift,1)}×</div></div>`).join('')}</div><p class="sub" style="margin:10px 0 0">${T('Navpična črta = povprečno tveganje (1×). Barva se stopnjuje z višino tveganja.','Vertical line = average risk (1×). Colour deepens as the risk rises.')}</p>`;
  // seznam ogroženih
  const tn=S.ui.v7_top??100;
  const list=idx.filter(i=>P(i)>0).sort((a,b)=>VR(b)-VR(a));const wl=list.filter(i=>P(i)>=.05);const sel=tn==='all'?wl:wl.slice(0,tn);
  OTP._v7list=sel;
  const rows=sel.map(i=>({_i:i,nm:OTP.name(i),id:OTP.cid(i),seg:OTP.lbl('vseg',U.vs[i]),per:OTP.lbl('persona',U.cl[i]),p:P(i),clv:U.clv[i],vr:VR(i),rs:OTP.reasons(i),nb:U.nb[i],act:action(i)}));
  const listTbl=OTP.table('v7list',[
   {k:'nm',l:T('Stranka','Customer'),fmt:(v,r)=>`<b>${esc(v)}</b><div class="muted" style="font-size:11.5px">${r.id} · ${esc(r.per)}</div>`},
   {k:'seg',l:T('Segment','Segment')},
   {k:'p',l:T('Tveganje','Risk'),r:1,fmt:v=>OTP.risk(v)},
   {k:'clv',l:'CLV',r:1,fmt:v=>F.eur(v)},
   {k:'vr',l:T('V tveganju','At risk'),r:1,fmt:v=>`<b>${F.eur(v)}</b>`},
   {k:'rs',l:T('Razlogi','Reasons'),nos:1,fmt:v=>`<div class="v7-rs">${v.slice(0,2).map(r=>`<span class="tag">${esc(feat(r))}</span>`).join('')||'—'}</div>`},
   {k:'nb',l:T('Ponudba','Offer'),nos:1,fmt:v=>v>=0?esc(OTP.lbl('prod',v)):'—'},
   {k:'act',l:T('Ukrep','Action'),nos:1,fmt:v=>`<div class="v7-act">${esc(v)}</div>`}],rows,{click:'cust',sort:'vr',limit:tn==='all'?300:tn,h:520});
  // koga rešiti: verjetnost × CLV
  // os y = letni prispevek (trenutna vrednost); CLV že vsebuje tveganje odhoda, zato tu ni primeren
  const ctS=idx.map(i=>U.ct[i]).sort((a,b)=>a-b);const qv=p=>ctS[Math.min(ctS.length-1,Math.floor(p*ctS.length))]||0;
  const hq=qv(.5),yTop=qv(.99),yBot=qv(.005),RT=.05;const PX=Math.min(.8,Math.ceil(Math.max(.1,...idx.map(P))*10)/10);
  const inQ=i=>P(i)>=RT&&U.ct[i]>=hq;let nQ=0,vQ=0;for(const i of idx)if(inQ(i)){nQ++;vQ+=U.ct[i]}
  const thin=(a,k)=>{const s=Math.max(1,Math.floor(a.length/k));return a.filter((_,j)=>j%s===0)};
  const sp=thin(idx.filter(i=>P(i)<RT),260).concat(thin(idx.filter(i=>P(i)>=RT&&!inQ(i)),240),idx.filter(inQ));
  const pts=sp.map(i=>{const q=inQ(i);return {x:Math.min(P(i),PX),y:Math.max(Math.min(U.ct[i],yTop),yBot),c:q?'var(--ac-d)':'var(--py-l)',op:q?.9:.5,r:q?4.6:3,id:i,
   tip:`${OTP.name(i)}\n|${T('tveganje odhoda','churn risk')}|${F.pct(P(i),1)}\n|${T('letni prispevek','annual contribution')}|${F.eur(U.ct[i])}\n|CLV|${F.eur(U.clv[i])}`}});
  const scat=Ch.scatter({pts,h:300,click:'cust',xMin:0,xMax:PX,yMin:yBot,fx:v=>F.pct(v,0),fy:v=>F.eurC(v),xl:T('Verjetnost odhoda v 3 mesecih','Probability of leaving within 3 months'),yl:T('Letni prispevek','Annual contribution'),vline:RT,hline:hq,
   quad:[{x:'r',y:'t',t:T('Reši najprej','Save first')},{x:'l',y:'t',t:T('Negovati','Nurture')},{x:'r',y:'b',t:T('Digitalni kontakt','Digital contact')},{x:'l',y:'b',t:T('Brez ukrepa','No action')}],
   aria:T('Stranke po verjetnosti odhoda in CLV','Customers by churn probability and CLV')});
  // lift / gain + kalibracija
  const lift=CM.lift;let cum=0;const gain=lift.map(x=>(cum+=x.share));
  const gainChart=Ch.line({labels:lift.map(x=>(x.d*10)+' %'),series:[{vals:gain,color:'var(--ac)',w:2.6,area:1,name:T('Model','Model')},{vals:lift.map(x=>x.d/10),color:'var(--py-l)',dash:1,name:T('Naključno','Random')}],fmt:v=>F.pct(v,0),yMin:0,yMax:1,h:200,
   tip:i=>`${T('Najbolj tvegani','Riskiest')} ${(i+1)*10} %\nvar(--ac)|${T('zajetih odhodov','leavers captured')}|${F.pct(gain[i],0)}\nvar(--py-l)|${T('naključno','random')}|${F.pct((i+1)/10,0)}\n|${T('stopnja odhoda v decilu','churn rate in decile')}|${F.pct(lift[i].rate,1)}`});
  const cal=CM.cal;const calChart=Ch.cols({labels:cal.map((_,i)=>'D'+(i+1)),series:[{kind:'ac',vals:cal.map(c=>c.act)},{kind:'line',vals:cal.map(c=>c.pred),color:'var(--hl)',dots:1}],fmt:v=>F.pct(v,0),h:200,tip:i=>`${T('Decil','Decile')} ${i+1}\nvar(--ac)|${T('dejansko','actual')}|${F.pct(cal[i].act,1)}\nvar(--hl)|${T('napovedano','predicted')}|${F.pct(cal[i].pred,1)}`});
  // ROI zadrževanja
  const save=retC?Math.max(0,1-retC.r_test/retC.r_ctl):.4;const cpc=retC?retC.unit_cost:11;
  const steps=[];for(let s=5;s<=100;s+=5){const k=Math.round(list.length*s/100);let sv=0;for(let j=0;j<k;j++)sv+=VR(list[j])*save;steps.push({s,k,saved:sv*W,cost:k*W*cpc,net:sv*W-k*W*cpc})}
  const best=steps.reduce((a,b)=>b.net>a.net?b:a,steps[0]);
  const roi=Ch.line({labels:steps.map(x=>x.s+' %'),series:[{vals:steps.map(x=>x.saved),color:'var(--good)',name:T('Ohranjena vrednost','Value saved')},{vals:steps.map(x=>x.cost),color:'var(--bad)',dash:1,name:T('Strošek kontaktov','Contact cost')},{vals:steps.map(x=>x.net),color:'var(--ac-d)',w:2.6,area:1,name:T('Neto','Net')}],fmt:v=>F.eurC(v),h:220,every:2,marks:[{i:steps.indexOf(best),label:T('optimum','optimum')}],
   tip:i=>`${T('Kontakt najbolj ogroženih','Contact top')} ${steps[i].s} % (${F.nC(steps[i].k*W)})\nvar(--good)|${T('ohranjena vrednost','value saved')}|${F.eurC(steps[i].saved)}\nvar(--bad)|${T('strošek','cost')}|${F.eurC(steps[i].cost)}\nvar(--ac-d)|${T('neto','net')}|${F.eurC(steps[i].net)}`});
  // hero
  const dCls=dAnn<=0?'up':'dn';
  const hero=OTP.hero({h:T(`Odliv je ${F.pct(Math.abs(dAnn),0)} ${dAnn<=0?'nižji':'višji'} kot lani, a ${F.nC(exp*W)} strank lahko odide v naslednjih 3 mesecih.`,`Churn is ${F.pct(Math.abs(dAnn),0)} ${dAnn<=0?'lower':'higher'} than last year, but ${F.nC(exp*W)} customers may leave in the next 3 months.`),
   p:T(`Z njimi bi izgubili ${F.eurC(var_*W)} življenjske vrednosti. Ciljan kontakt ${best.s} % najbolj ogroženih po vrednosti ohrani neto ${F.eurC(best.net)}.`,`That would cost ${F.eurC(var_*W)} of lifetime value. Contacting the top ${best.s}% by value at risk keeps a net ${F.eurC(best.net)}.`),
   items:[
    {k:T('Vrednost v tveganju','Value at risk'),v:F.eurC(var_*W),sub:T('CLV × verjetnost','CLV × probability'),tip:T('Vrednost v tveganju\n|Σ verjetnost odhoda × CLV|','Value at risk\n|Σ churn probability × CLV|')},
    {k:T('Pričakovani odhodi · 3 mes.','Expected leavers · 3 mo.'),v:F.nC(exp*W),sub:`${F.pct(exp/n)} ${T('aktivnih','of active')}`,tip:T('Pričakovani odhodi\n|vsota napovedanih verjetnosti odhoda v 3 mesecih|','Expected leavers\n|sum of predicted 3-month churn probabilities|')},
    {k:T('Letni odliv','Annual churn'),v:F.pct(ann),sub:`<span class="${dCls}">${F.dpct(dAnn,0)}</span> ${T('proti lani','vs last year')}`,tip:T('Letna stopnja odliva\n|odšle stranke v 12 mes. / povprečno število aktivnih|','Annual churn rate\n|customers lost in 12 mo. / average active|')},
    {k:T('Neto učinek zadrževanja','Net retention effect'),v:F.eurC(best.net),sub:`${T('pri kontaktu','contacting')} ${best.s} %`,tip:T('Neto učinek zadrževanja\n|ohranjena vrednost − strošek kontaktov pri optimalnem obsegu|','Net retention effect\n|value saved − contact cost at the optimal volume|')}],
   foot:[`${T('Visoko tveganje (≥ 10 %)','High risk (≥ 10%)')}: <b>${F.nC(hi*W)}</b> (${F.pct(hi/n)})`,`${T('Izgubljen priliv plače, še aktivni','Lost salary inflow, still active')}: <b>${F.nC(lost*W)}</b>`,`${T('Model odliva','Churn model')}: <b>AUC ${F.n(CM.auc,2)}</b> · PSI ${F.n(CM.psi,3)}`]});
  // uvidi
  const ins=[
   OTP.insight({tone:'bad',t:T(`Po izgubi plače odide ${F.pct(sigObs,0)} strank v 6 mesecih`,`${F.pct(sigObs,0)} of customers leave within 6 months of losing their salary inflow`),d:T(`Pri ostalih strankah je ta delež ${F.pct(baseObs,1)}. Signal se pojavi 2–5 mesecev pred zaprtjem računa, zato je čas za odziv.`,`For other customers it is ${F.pct(baseObs,1)}. The signal shows 2–5 months before the account closes, so there is time to act.`),
    a:T('Dnevni sprožilec ob izostanku plače: klic v 10 dneh s ponudbo za vrnitev priliva.','Daily trigger when the salary does not arrive: call within 10 days with an offer to bring it back.'),o:T('Kontaktni center + poslovalnice','Contact centre + branches'),kpi:T('vrnjeni prilivi, preprečeni odhodi','recovered inflows, prevented churn')}),
   OTP.insight({tone:'good',t:T(`Najbolj tveganih 10 % strank zajame ${F.pct(lift[0].share,0)} odhodov`,`The riskiest 10% of customers capture ${F.pct(lift[0].share,0)} of leavers`),d:T(`Model (AUC ${F.n(CM.auc,2)}) je preverjen na mesecih, ki jih pri učenju ni videl; ocene so dobro umerjene.`,`The model (AUC ${F.n(CM.auc,2)}) is validated on months it did not see in training; scores are well calibrated.`),
    a:T('Zadrževanje usmeriti po vrednosti v tveganju, ne samo po verjetnosti — tako ostane manj vrednih strank izven seznama.','Prioritise by value at risk, not probability alone — this keeps low-value customers off the list.'),o:'CVM',kpi:T('ohranjena vrednost na kontakt','value saved per contact')}),
   OTP.insight({tone:'opp',t:T(`Optimalno je kontaktirati ${best.s} % najbolj ogroženih po vrednosti`,`The optimum is to contact the top ${best.s}% by value at risk`),d:T(`Pri ${F.pct(save,0)} manjšem odlivu (izmerjeno v kampanji z kontrolno skupino) in ${F.eur(cpc)} na kontakt je neto učinek ${F.eurC(best.net)}.`,`With ${F.pct(save,0)} lower churn (measured in a controlled campaign) and ${F.eur(cpc)} per contact, the net effect is ${F.eurC(best.net)}.`),
    a:T('Kapacitete kontaktnega centra načrtovati na ta obseg; 10 % kontrolne skupine ohraniti za stalno merjenje.','Plan contact-centre capacity for this volume; keep a 10% control group for ongoing measurement.'),o:T('CVM + Kontaktni center','CVM + Contact centre'),kpi:T('neto ohranjena vrednost','net value saved')}),
  ];
  const s0=sigRows[0];
  return `${hero}
  <div class="grid mt">
   ${OTP.card(T(`Odliv je bil nižji kot lani v ${below} od 12 mesecev`,`Churn was below last year in ${below} of 12 months`),T('Mesečna stopnja odliva (odšle / aktivne) · zadnjih 12 mesecev proti lani in napoved za 3 mesece','Monthly churn rate (lost / active) · last 12 months vs prior year, plus a 3-month forecast'),trend,{cls:'s7',note:T('Napoved = vsota verjetnosti odhoda iz modela za naslednje 3 mesece, razporejena po lanskem sezonskem vzorcu; interval ±15 %.','Forecast = sum of model churn probabilities for the next 3 months, spread by last year\'s seasonal pattern; range ±15%.')})}
   ${OTP.card(T(`${F.pct(n5/n,0)} strank (${F.nC(n5*W)}) ima tveganje odhoda ≥ 5 %`,`${F.pct(n5/n,0)} of customers (${F.nC(n5*W)}) have a churn risk of 5% or more`),T('Aktivne stranke po napovedani verjetnosti odhoda v 3 mesecih','Active customers by predicted 3-month churn probability'),dist,{cls:'s5'})}
   ${OTP.card(s0?T(`Najmočnejši signal: ${s0.l.toLowerCase()} (${F.n(s0.lift,1)}× tveganje)`,`Strongest signal: ${s0.l.toLowerCase()} (${F.n(s0.lift,1)}× risk)`):T('Zgodnji opozorilni signali','Early warning signals'),T('Tveganje odhoda strank s signalom glede na povprečje','Churn risk of customers showing the signal, versus average'),sigHtml,{cls:'s6',note:T(`Opaženo v podatkih: po izgubi plače odide ${F.pct(sigObs,0)} strank v 6 mesecih, pri ostalih ${F.pct(baseObs,1)}.`,`Observed: ${F.pct(sigObs,0)} leave within 6 months after losing the salary inflow, versus ${F.pct(baseObs,1)} of others.`)})}
   ${OTP.card(T('Zakaj stranke odhajajo','Why customers leave'),'',`<p class="sub" style="margin:0 0 8px">${T('Pomembnost dejavnikov v modelu (permutacija, indeks)','Driver importance in the model (permutation, index)')}</p>${impBars}<p class="sub" style="margin:16px 0 8px">${T('Najpogostejši razlogi pri 10 % najbolj ogroženih','Most frequent reasons among the riskiest 10%')}</p>${rcBars}`,{cls:'s6'})}
   ${OTP.card(T(`»Reši najprej«: ${F.nC(nQ*W)} ogroženih strank z ${F.eurC(vQ*W)} letnega prispevka`,`"Save first": ${F.nC(nQ*W)} at-risk customers with ${F.eurC(vQ*W)} annual contribution`),T(`Tveganje ≥ 5 % in prispevek nad mediano (${F.eur(hq)}) · večina ogroženih je manj donosnih, zato je ta skupina majhna in dragocena · klik na piko odpre Stranko 360`,`Risk ≥ 5% and contribution above the median (${F.eur(hq)}) · most at-risk customers are less profitable, so this group is small and valuable · click a dot to open Customer 360`),scat+OTP.legend([[T('reši najprej','save first'),'var(--ac-d)'],[T('ostale stranke (vzorec)','other customers (sample)'),'var(--py-l)']]),{cls:'s7'})}
   ${OTP.card(T(`Optimum: kontakt ${best.s} % najbolj ogroženih, neto ${F.eurC(best.net)}`,`Optimum: contact the top ${best.s}%, net ${F.eurC(best.net)}`),T('Kontakt N % najbolj ogroženih po vrednosti v tveganju','Contacting the top N% by value at risk'),roi+OTP.legend([[T('Ohranjena vrednost','Value saved'),'var(--good)','l'],[T('Strošek kontaktov','Contact cost'),'var(--bad)','l'],[T('Neto','Net'),'var(--ac-d)','l']])+`<div class="v7-opt">${T('Optimum','Optimum')}: <b>${best.s} %</b> (${F.nC(best.k*W)} ${T('strank','customers')}) · ${T('neto','net')} <b>${F.eurC(best.net)}</b> · ${T('učinek kontakta','contact effect')} ${F.pct(save,0)} · ${F.eur(cpc)} / ${T('kontakt','contact')}</div>`,{cls:'s5',note:T('Učinek kontakta je izmerjen v kampanji »Zadrževanje ogroženih strank« proti kontrolni skupini.','The contact effect is measured in the "Retention of at-risk customers" campaign against a control group.')})}
   ${OTP.card(T('Seznam za zadrževanje','Retention work list'),T('Stranke s tveganjem ≥ 5 %, razvrščene po vrednosti v tveganju (verjetnost × CLV) · klik odpre Stranko 360','Customers with risk ≥ 5%, sorted by value at risk (probability × CLV) · click opens Customer 360'),listTbl,{cls:'s12',right:`<div class="v7-bar">${OTP.segCtl('v7_top',[[100,'Top 100'],[500,'Top 500'],['all',T('Vse','All')]],tn)}<button type="button" class="btn" data-v7csv>⇩ CSV</button></div>`,note:T('Seznam v vzorcu; vsaka vrstica predstavlja '+W+' podobnih strank. CSV izvozi celoten izbrani seznam.','Sample list; each row stands for '+W+' similar customers. CSV exports the whole selected list.')})}
   ${OTP.card(T(`Najbolj tveganih 10 % zajame ${F.pct(lift[0].share,0)} odhodov`,`The riskiest 10% capture ${F.pct(lift[0].share,0)} of leavers`),T('Kumulativni delež odhodov po decilih tveganja (testni meseci)','Cumulative share of leavers by risk decile (test months)'),gainChart+OTP.legend([[T('Model','Model'),'var(--ac)','l'],[T('Naključno','Random'),'var(--py-l)','l']]),{cls:'s6'})}
   ${OTP.card(T('Umerjenost modela','Model calibration'),T('Napovedana in dejanska stopnja odhoda po decilih','Predicted vs actual churn rate by decile'),calChart+OTP.legend([[T('Dejansko','Actual'),'var(--ac)'],[T('Napovedano','Predicted'),'var(--hl)','l']]),{cls:'s6'})}
   ${OTP.card(T('Uvidi in priporočila','Insights and recommendations'),'',`<div class="v7-ins">${ins.join('')}</div>`,{cls:'s12'})}
  </div>`},
 after(el){const b=el.querySelector('[data-v7csv]');if(!b)return;b.onclick=()=>{const U=OTP.U;const list=OTP._v7list||[];
  const hd=[T('ID','ID'),T('Stranka','Customer'),T('Segment','Segment'),T('Vedenjski segment','Behavioural segment'),T('Regija','Region'),T('Verjetnost odhoda 3m','Churn probability 3m'),'CLV',T('Vrednost v tveganju','Value at risk'),T('Razlogi','Reasons'),T('Naslednja ponudba','Next offer'),T('Ukrep','Action')];
  const q=s=>'"'+String(s).replace(/"/g,'""')+'"';const num=v=>S.lang==='en'?String(v):String(v).replace('.',',');
  const lines=[hd.map(q).join(';')].concat(list.map(i=>{const p=U.pc[i]/1000;return [OTP.cid(i),OTP.name(i),OTP.lbl('vseg',U.vs[i]),OTP.lbl('persona',U.cl[i]),M.regions[U.r[i]].name,num(p.toFixed(3)),U.clv[i],Math.round(p*Math.max(0,U.clv[i])),OTP.reasons(i).map(feat).join(', '),U.nb[i]>=0?OTP.lbl('prod',U.nb[i]):'',action(i)].map((v,k)=>k===5||k===6||k===7?v:q(v)).join(';')}));
  const blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=T('seznam-za-zadrzevanje','retention-list')+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}}
});
})();
