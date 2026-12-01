/* CI demo — jedro: podatki, i18n, izbire, formatiranje, gradniki.
   Vsi pogledi berejo samo iz OTP (window.OTP). */
(function(){
const D=window.OTP_DATA, M=D.meta, W=M.W, L=M.last;
const OTP=window.OTP=window.OTP||{};
OTP.D=D;OTP.M=M;OTP.W=W;OTP.L=L;
// ---------------------------------------------------------------- stanje
const S=OTP.S={lang:'sl',view:'pregled',f:{r:[],v:[],l:[]},m:L,cust:null,ui:{}};
try{const s=JSON.parse(localStorage.getItem('otp-ci')||'{}');if(s.lang)S.lang=s.lang;}catch(e){}
OTP.save=()=>{try{localStorage.setItem('otp-ci',JSON.stringify({lang:S.lang}))}catch(e){}};
const T=OTP.T=(sl,en)=>S.lang==='en'?en:sl;
OTP.lbl=(k,i)=>{const o=M[k];return o?(o[S.lang]||o.sl)[i]:i};
// ---------------------------------------------------------------- formati
const nf=(d)=>new Intl.NumberFormat(S.lang==='en'?'en-GB':'sl-SI',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'});
const F=OTP.F={
 n:(v,d=0)=>nf(d).format(v),
 int:v=>nf(0).format(Math.round(v)),
 pct:(v,d=1)=>nf(d).format(v*100)+' %',
 pp:(v,d=1)=>(v>0?'+':v<0?'−':'±')+nf(d).format(Math.abs(v*100))+(S.lang==='en'?' pp':' o. t.'),
 dpct:(v,d=1)=>(v>0?'+':v<0?'−':'±')+nf(d).format(Math.abs(v*100))+' %',
 eur:v=>(v<0?'−':'')+nf(0).format(Math.abs(Math.round(v)))+' €',
 eur2:v=>(v<0?'−':'')+nf(2).format(Math.abs(v))+' €',
 // kompaktno: 12,3 mio €
 eurC:(v,d)=>{const a=Math.abs(v),s=v<0?'−':'';if(a>=1e9)return s+nf(d??2).format(a/1e9)+(S.lang==='en'?' bn €':' mrd €');if(a>=1e6)return s+nf(d??1).format(a/1e6)+(S.lang==='en'?' m €':' mio €');if(a>=1e4)return s+nf(0).format(a/1e3)+(S.lang==='en'?'k €':' tis. €');return s+nf(0).format(a)+' €'},
 nC:(v,d)=>{const a=Math.abs(v),s=v<0?'−':'';if(a>=1e6)return s+nf(d??2).format(a/1e6)+(S.lang==='en'?' m':' mio');if(a>=1e4)return s+nf(d??1).format(a/1e3)+(S.lang==='en'?'k':' tis.');return s+nf(0).format(a)},
 sgn:(v,f)=>(v>0?'+':v<0?'−':'±')+f(Math.abs(v)),
};
const MS=['jan','feb','mar','apr','maj','jun','jul','avg','sep','okt','nov','dec'],ME=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MSL=['januar','februar','marec','april','maj','junij','julij','avgust','september','oktober','november','december'],MEL=['January','February','March','April','May','June','July','August','September','October','November','December'];
OTP.mLab=m=>{const o=M.months[m];return (S.lang==='en'?ME:MS)[o.mo]+(o.mo===0||m===0?" '"+String(o.y).slice(2):'')};
OTP.mShort=m=>{const o=M.months[m];return (S.lang==='en'?ME:MS)[o.mo]+" '"+String(o.y).slice(2)};
OTP.mLong=m=>{const o=M.months[m];return (S.lang==='en'?MEL:MSL)[o.mo]+' '+o.y};
OTP.mYear=m=>M.months[m].y;OTP.mMo=m=>M.months[m].mo;
OTP.ytd=m=>{const y=M.months[m].y;const a=[];for(let i=0;i<=m;i++)if(M.months[i].y===y)a.push(i);return a};
// ---------------------------------------------------------------- kocka
const C=D.cube,NC=C.m.length;OTP.C=C;
const inSel=(a,v)=>!a.length||a.includes(v);
OTP.cubeOk=(i,f)=>{f=f||S.f;return inSel(f.r,C.r[i])&&inSel(f.v,C.v[i])&&inSel(f.l,C.l[i])};
/* OTP.cube(['ctb','fee'],{by:'m'|'r'|'v'|'l', months:[..], f}) -> {ctb:Float64Array(n)|number,...} */
OTP.cube=(meas,o={})=>{const by=o.by,f=o.f||S.f;const n=by==='m'?M.T:by==='r'?12:by==='v'?4:by==='l'?5:1;
 const ms=o.months?new Set(o.months):null;const out={};meas.forEach(k=>out[k]=new Float64Array(n));
 for(let i=0;i<NC;i++){if(ms&&!ms.has(C.m[i]))continue;if(!OTP.cubeOk(i,f))continue;const g=by?C[by][i]:0;for(const k of meas)out[k][g]+=C[k][i]}
 if(!by)for(const k of meas)out[k]=out[k][0];return out};
// mesečni stoki: act je stanje, ostalo tok
// ---------------------------------------------------------------- stranke
const U=D.cust,N=U.fn.length;OTP.U=U;OTP.N=N;
const AB='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';const ABI={};for(let i=0;i<AB.length;i++)ABI[AB[i]]=i;
const OP=new Int16Array(N*9),PP=new Float32Array(N*9),RS=new Int8Array(N*3),FL=new Int8Array(N*6);
for(let i=0;i<N;i++){const o=U.op[i],p=U.pp[i],r=U.rs[i],fl=U.fl[i];
 for(let k=0;k<9;k++){const c=o[k];OP[i*9+k]=c==='_'?-99:c==='-'?-1:ABI[c];const x=ABI[p[k]]/61;PP[i*9+k]=x*x}
 for(let k=0;k<3;k++)RS[i*3+k]=r[k]==='_'?-1:ABI[r[k]];for(let k=0;k<6;k++)FL[i*6+k]=+fl[k]}
OTP.op=(i,k)=>OP[i*9+k];OTP.prop=(i,k)=>PP[i*9+k];OTP.reasons=i=>[RS[i*3],RS[i*3+1],RS[i*3+2]].filter(x=>x>=0);OTP.flag=(i,k)=>FL[i*6+k];
OTP.owns=(i,k)=>(U.own[i]>>k)&1;OTP.nprod=i=>{let x=U.own[i],c=0;while(x){c+=x&1;x>>=1}return c};
OTP.active=i=>U.cm[i]<0;
OTP.name=i=>(U.g[i]?M.first.f:M.first.m)[U.fn[i]]+' '+M.surn[U.ln[i]];
OTP.cid=i=>'K-'+(2400000+i*37);
OTP.tenureY=i=>U.am[i]>=0?(L-U.am[i])/12:(2026-U.ay[i])+(10/12);
OTP.custOk=(i,f)=>{f=f||S.f;return inSel(f.r,U.r[i])&&inSel(f.v,U.vs[i])&&inSel(f.l,U.lf[i])};
/* indeksi strank: {all:false} = samo aktivne; filter po globalnih izbirah */
OTP.custIdx=(o={})=>{const out=[];for(let i=0;i<N;i++){if(!o.all&&U.cm[i]>=0)continue;if(o.nof||OTP.custOk(i,o.f))out.push(i)}return out};
// ---------------------------------------------------------------- pomožne
OTP.sum=a=>{let s=0;for(const x of a)s+=x;return s};
OTP.avg=a=>a.length?OTP.sum(a)/a.length:0;
OTP.q=(a,p)=>{if(!a.length)return 0;const s=Float64Array.from(a).sort();const ix=(s.length-1)*p,lo=Math.floor(ix),hi=Math.ceil(ix);return s[lo]+(s[hi]-s[lo])*(ix-lo)};
OTP.esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
OTP.$=(s,r=document)=>r.querySelector(s);OTP.$$=(s,r=document)=>[...r.querySelectorAll(s)];
OTP.persColor=p=>`var(--c${p+1})`;
OTP.vsegColor=v=>['var(--q2)','var(--q3)','var(--q4)','var(--q6)'][v];
// ---------------------------------------------------------------- gradniki (HTML nizi)
const esc=OTP.esc;
OTP.card=(title,sub,body,o={})=>`<section class="card ${o.cls||''}" ${o.id?`id="${o.id}"`:''}><div class="card-h"><div><h3>${title}</h3>${sub?`<p class="sub">${sub}</p>`:''}</div>${o.right||''}</div>${body}${o.note?`<p class="note">${o.note}</p>`:''}</section>`;
OTP.segCtl=(key,opts,cur)=>`<div class="seg" data-seg="${key}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${l}</button>`).join('')}</div>`;
/* KPI ploščica: good = 'up' | 'down' (kaj je dobro) */
OTP.kpi=o=>{const dd=(v,lab)=>{if(v==null||!isFinite(v))return '';const good=o.good==='down'?v<0:v>0;const cls=Math.abs(v)<1e-9?'neu':good?'up':'dn';return `<span>${lab} <b class="${cls}">${o.dfmt?o.dfmt(v):F.dpct(v)}</b></span>`};
 return `<div class="kpi"${o.tip?` data-tip="${esc(o.tip)}"`:''}><div class="k"><span>${o.k}</span>${o.badge||''}</div><div class="v num">${o.v}</div><div class="d">${dd(o.dpl,'PL')}${dd(o.dpy,'PY')}${o.extra||''}</div>${o.spark?`<div class="sp">${o.spark}</div>`:''}</div>`};
OTP.insight=o=>`<div class="insight ${o.tone||''}"><div class="t">${o.t}</div><div class="muted" style="font-size:12.8px">${o.d||''}</div><div class="r"><span>${T('Ukrep','Action')}</span><div>${o.a}</div><span>${T('Lastnik','Owner')}</span><div><span class="o">${o.o}</span>${o.kpi?` <span class="muted" style="font-size:12px">· ${T('merimo','measured by')}: ${o.kpi}</span>`:''}</div></div></div>`;
OTP.legend=items=>`<div class="legend">${items.map(([l,c,t])=>`<span><i class="${t||''}" style="background:${c}"></i>${l}</span>`).join('')}</div>`;
/* temen pas s sklepom: {h, p, items:[{k, v, sub, tip}], foot:[html]} — sub lahko vsebuje <span class="up|dn"> za dobro/slabo */
OTP.hero=o=>`<section class="hero"><div><h2>${o.h}</h2>${o.p?`<p>${o.p}</p>`:''}</div><div class="hero-n" style="--hn:${Math.min(4,o.items.length)}">${o.items.map(x=>`<div ${x.tip?`data-tip="${esc(x.tip)}"`:''}>${x.k}<b>${x.v}</b>${x.sub||''}</div>`).join('')}</div>${o.foot&&o.foot.length?`<div class="hero-f">${o.foot.map(f=>`<span>${f}</span>`).join('')}</div>`:''}</section>`;
OTP.risk=p=>`<span class="risk"><span class="risk-bar"><i style="width:${Math.min(100,p*400)}%"></i></span><span class="num">${F.pct(p,1)}</span></span>`;
/* sortna tabela: cols=[{k,l,r,fmt,sort}] rows=[{...,_i}] */
OTP.table=(id,cols,rows,o={})=>{const st=S.ui['tbl_'+id]||(S.ui['tbl_'+id]={k:o.sort||null,d:-1});
 if(st.k){const c=cols.find(c=>c.k===st.k);if(c){const sv=c.sv||(r=>r[c.k]);rows=rows.slice().sort((a,b)=>{const x=sv(a),y=sv(b);return (typeof x==='string'?x.localeCompare(y):x-y)*st.d})}}
 const lim=o.limit||rows.length;
 return `<div class="tbl-wrap" ${o.h?`style="max-height:${o.h}px"`:''}><table class="t" data-tbl="${id}"><thead><tr>${cols.map(c=>`<th class="${c.r?'r':''}" ${c.nos?'':`data-sort="${c.k}"`}>${c.l}${st.k===c.k?(st.d<0?' ↓':' ↑'):''}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,lim).map(r=>`<tr ${o.click?`class="click" data-${o.click}="${r._i}"`:''}>${cols.map(c=>`<td class="${c.r?'r':''}">${c.fmt?c.fmt(r[c.k],r):esc(r[c.k])}</td>`).join('')}</tr>`).join('')}${o.tot?o.tot:''}</tbody></table></div>${rows.length>lim?`<p class="note">${T('Prikazanih','Showing')} ${lim} ${T('od','of')} ${F.int(rows.length)}</p>`:''}`};
document.addEventListener('click',e=>{const th=e.target.closest('th[data-sort]');if(!th)return;const id=th.closest('table').dataset.tbl;const st=S.ui['tbl_'+id];const k=th.dataset.sort;if(st.k===k)st.d=-st.d;else{st.k=k;st.d=-1}OTP.render()});
// ---------------------------------------------------------------- tooltip
const tip=document.createElement('div');tip.id='tip';document.addEventListener('DOMContentLoaded',()=>document.body.appendChild(tip));
/* data-tip format: "Naslov\nbarva|oznaka|vrednost\n..." */
OTP.tipHtml=s=>{const L=s.split('\n');return `<b>${esc(L[0])}</b>`+L.slice(1).map(l=>{const p=l.split('|');if(p.length<3)return `<div>${esc(l)}</div>`;return `<div class="tr"><span>${p[0]?`<i style="background:${p[0]}"></i>`:''}${esc(p[1])}</span><span>${esc(p[2])}</span></div>`}).join('')};
document.addEventListener('mousemove',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tip.classList.remove('on');return}
 tip.innerHTML=OTP.tipHtml(t.dataset.tip);tip.classList.add('on');const w=tip.offsetWidth,h=tip.offsetHeight;let x=e.clientX+14,y=e.clientY+14;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y+h>innerHeight-8)y=e.clientY-h-14;tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px'});
document.addEventListener('scroll',()=>tip.classList.remove('on'),true);
// ---------------------------------------------------------------- pogledi
OTP.views=[];OTP.view=v=>OTP.views.push(v);
})();
